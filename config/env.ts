import { z } from "zod";

const cookieName = z.string().regex(/^[a-zA-Z0-9_-]+$/).default("muzhi_session");
const sessionSchema = z.object({
  MONGODB_URI: z.string().min(1),
  AUTH_SECRET: z.string().min(32),
});

export function getAppUrl(): string {
  return z.string().url().default("http://localhost:3013").parse(process.env.APP_URL);
}

// 匿名访问只需要知道应检查哪个 Cookie，无需配置会话库。
export function getSessionCookieName(): string | null {
  const result = cookieName.safeParse(process.env.SESSION_COOKIE_NAME);
  return result.success ? result.data : null;
}

export function getSessionConfig() {
  const result = sessionSchema.safeParse(process.env);
  return result.success ? result.data : null;
}

export function getSessionCookieOptions() {
  const mode = z.enum(["development", "test", "production"]).default("development").parse(process.env.NODE_ENV);
  const domain = z.string().trim().min(1).optional().parse(process.env.SESSION_COOKIE_DOMAIN);
  return { secure: mode === "production", domain };
}
