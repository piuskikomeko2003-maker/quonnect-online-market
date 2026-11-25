import { cookies } from "next/headers";
import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { getDb } from "@/lib/server/db";

export const ADMIN_SESSION_COOKIE = "qm_admin_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 8;

export interface AdminSession {
  id: number;
  email: string;
}

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const derived = scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, "hex");
  return expected.length === derived.length && timingSafeEqual(expected, derived);
}

function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

let seeded = false;

export function ensureAdminSeeded(): void {
  if (seeded) return;
  const db = getDb();
  const row = db.prepare("SELECT COUNT(*) AS count FROM admin_users").get();
  if (Number(row?.count ?? 0) === 0) {
    const email = (process.env.QUONNECT_ADMIN_EMAIL || "admin@quonnect.ug").toLowerCase();
    const password = process.env.QUONNECT_ADMIN_PASSWORD || "quonnect-admin";
    db.prepare("INSERT INTO admin_users (email, password_hash, created_at) VALUES (?, ?, ?)").run(
      email,
      hashPassword(password),
      Date.now()
    );
    if (!process.env.QUONNECT_ADMIN_PASSWORD) {
      console.warn(
        "[quonnect] Seeded the default super admin (admin@quonnect.ug / quonnect-admin). Set QUONNECT_ADMIN_EMAIL and QUONNECT_ADMIN_PASSWORD before production use."
      );
    }
  }
  seeded = true;
}

export function authenticateAdmin(email: string, password: string): AdminSession | null {
  ensureAdminSeeded();
  const normalised = email.trim().toLowerCase();
  if (!normalised || !password) return null;
  const row = getDb()
    .prepare("SELECT id, email, password_hash FROM admin_users WHERE email = ?")
    .get(normalised);
  if (!row || typeof row.password_hash !== "string") return null;
  if (!verifyPassword(password, row.password_hash)) return null;
  return { id: Number(row.id), email: String(row.email) };
}

export function createAdminSession(adminId: number): string {
  const token = randomBytes(32).toString("base64url");
  const now = Date.now();
  getDb()
    .prepare("INSERT INTO admin_sessions (token_hash, admin_id, created_at, expires_at) VALUES (?, ?, ?, ?)")
    .run(sha256(token), adminId, now, now + SESSION_TTL_MS);
  getDb().prepare("DELETE FROM admin_sessions WHERE expires_at < ?").run(now);
  return token;
}

export async function destroyCurrentAdminSession(): Promise<void> {
  const store = await cookies();
  const token = store.get(ADMIN_SESSION_COOKIE)?.value;
  if (token) {
    getDb().prepare("DELETE FROM admin_sessions WHERE token_hash = ?").run(sha256(token));
  }
}

export async function getAdminSession(): Promise<AdminSession | null> {
  ensureAdminSeeded();
  const store = await cookies();
  const token = store.get(ADMIN_SESSION_COOKIE)?.value;
  if (!token) return null;
  const row = getDb()
    .prepare(
      `SELECT a.id, a.email, s.expires_at
       FROM admin_sessions s
       JOIN admin_users a ON a.id = s.admin_id
       WHERE s.token_hash = ?`
    )
    .get(sha256(token));
  if (!row || Number(row.expires_at) < Date.now()) return null;
  return { id: Number(row.id), email: String(row.email) };
}

export const sessionCookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: SESSION_TTL_MS / 1000,
};

/** Reject cross-site state-changing requests when an Origin header is present. */
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  const host = request.headers.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export function unauthorized() {
  return Response.json({ error: "Super admin authentication required." }, { status: 401 });
}
