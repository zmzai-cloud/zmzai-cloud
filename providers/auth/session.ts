import { cache } from "react";
import { cookies } from "next/headers";
import { hashToken, SessionModel, UserModel } from "@zmzai/db";

import { getSessionConfig, getSessionCookieName, getSessionCookieOptions } from "@/config/env";
import { connectMongo, isSessionStoreUnavailable } from "@/providers/database/mongodb/connection";

type Session =
  | { status: "anonymous" }
  | { status: "unavailable" }
  | { status: "authenticated"; user: { id: string; name: string } };

export type SessionStatus = Session["status"];

const SESSION_TIMEOUT_MS = 750;

async function lookupSession(uri: string, tokenHash: string, signal: AbortSignal): Promise<Session> {
  await connectMongo(uri);
  signal.throwIfAborted();
  const session = await SessionModel.findOne(
    { tokenHash, expiresAt: { $gt: new Date() } },
    "userId",
    { signal, lean: true },
  );
  if (!session) return { status: "anonymous" };

  signal.throwIfAborted();
  const user = await UserModel.findById(session.userId, "name status role emailVerified", {
    signal, lean: true,
  });
  if (!user || user.status !== "active" || (user.emailVerified !== true && user.role !== "admin")) {
    return { status: "anonymous" };
  }
  return { status: "authenticated", user: { id: user._id.toString(), name: user.name } };
}

// React 只在本次请求内复用结果。故障时不沿用上次的身份，恢复后重新验证。
export const getSession = cache(async (): Promise<Session> => {
  const name = getSessionCookieName();
  if (!name) return { status: "unavailable" };
  const token = (await cookies()).get(name)?.value;
  if (!token) return { status: "anonymous" };
  const config = getSessionConfig();
  if (!config) return { status: "unavailable" };

  // 连接和两次查询共用一个等待上限。共享连接仍由驱动管理，只取消本请求的查询。
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const deadline = new Promise<Session>((resolve) => {
    timer = setTimeout(() => {
      resolve({ status: "unavailable" });
      controller.abort();
    }, SESSION_TIMEOUT_MS);
  });
  try {
    return await Promise.race([
      lookupSession(config.MONGODB_URI, hashToken(config.AUTH_SECRET, token), controller.signal),
      deadline,
    ]);
  } catch (error) {
    if (!isSessionStoreUnavailable(error)) throw error;
    return { status: "unavailable" };
  } finally {
    clearTimeout(timer);
  }
});

export async function destroySession(): Promise<boolean> {
  const name = getSessionCookieName();
  if (!name) return false;
  const options = getSessionCookieOptions();
  const cookieStore = await cookies();
  const token = cookieStore.get(name)?.value;
  if (token) {
    const config = getSessionConfig();
    if (!config) return false;
    try {
      await connectMongo(config.MONGODB_URI);
      await SessionModel.deleteOne({ tokenHash: hashToken(config.AUTH_SECRET, token) });
    } catch (error) {
      if (!isSessionStoreUnavailable(error)) throw error;
      return false;
    }
  }
  cookieStore.set(name, "", {
    httpOnly: true,
    ...options,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return true;
}
