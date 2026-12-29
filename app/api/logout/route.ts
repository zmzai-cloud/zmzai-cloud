import { NextResponse } from "next/server";

import { destroySession } from "@/providers/auth/session";

export const dynamic = "force-dynamic";

export async function POST() {
  if (!(await destroySession())) {
    return NextResponse.json({ ok: false }, { status: 503 });
  }
  return NextResponse.json({ ok: true });
}
