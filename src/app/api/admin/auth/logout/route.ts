import { NextResponse } from "next/server";
import {
  ADMIN_SESSION_COOKIE,
  destroyCurrentAdminSession,
  isSameOrigin,
  sessionCookieOptions,
} from "@/lib/server/admin-auth";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  await destroyCurrentAdminSession();
  const response = NextResponse.json({ ok: true });
  response.cookies.set(ADMIN_SESSION_COOKIE, "", { ...sessionCookieOptions, maxAge: 0 });
  return response;
}
