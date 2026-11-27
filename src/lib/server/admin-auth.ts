import { createClient } from "@/lib/supabase/server";

export const ADMIN_SESSION_COOKIE = "qm_admin_session";

export interface AdminSession {
  id: string;
  email: string;
}

/**
 * Phase 1: the platform admin is a Supabase identity with
 * profiles.role = 'admin'. The legacy SQLite admin tables are left in place
 * for non-destructive rollout but are no longer used for authentication.
 */
export async function getAdminSession(): Promise<AdminSession | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (profile?.role !== "admin") return null;
  return { id: user.id, email: user.email ?? "admin" };
}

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
  return Response.json({ error: "Platform admin authentication required." }, { status: 401 });
}
