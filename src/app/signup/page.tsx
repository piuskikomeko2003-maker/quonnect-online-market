import { redirect } from "next/navigation";

/**
 * /signup is kept as a permanent alias for the unified auth flow. The old
 * standalone signup page has been replaced by /register (same component as
 * /login), so existing links and bookmarks keep working.
 */
export default async function SignupAlias({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const next = params.next;
  const target = typeof next === "string" && next.startsWith("/") && !next.startsWith("//")
    ? `/register?next=${encodeURIComponent(next)}`
    : "/register";
  redirect(target);
}
