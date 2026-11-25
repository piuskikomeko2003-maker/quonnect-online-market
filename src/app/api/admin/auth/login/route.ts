import { NextResponse } from "next/server";
import {
  authenticateAdmin,
  createAdminSession,
  isSameOrigin,
  sessionCookieOptions,
  ADMIN_SESSION_COOKIE,
} from "@/lib/server/admin-auth";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  let body: { email?: unknown; password?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const email = typeof body.email === "string" ? body.email : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (!email || !password) {
    return NextResponse.json({ error: "Email and password are required." }, { status: 400 });
  }

  const admin = authenticateAdmin(email, password);
  if (!admin) {
    return NextResponse.json({ error: "Invalid administrator credentials." }, { status: 401 });
  }

  const token = createAdminSession(admin.id);
  const response = NextResponse.json({ ok: true, email: admin.email });
  response.cookies.set(ADMIN_SESSION_COOKIE, token, sessionCookieOptions);
  return response;
}
