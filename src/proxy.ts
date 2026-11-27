import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import type { Database } from "@/types/database.types";

type Role = "customer" | "vendor" | "admin" | "";

/**
 * Refreshes the Supabase session cookie and guards authenticated routes.
 * RLS is the real boundary; this is the first, cheap gate so users never see
 * a protected shell before being redirected.
 */
const AUTH_ROUTES = ["/account", "/checkout", "/orders", "/vendor", "/sell"];
const ADMIN_ROUTES = ["/admin"];

export async function proxy(request: NextRequest) {
  const response = NextResponse.next({ request });
  const path = request.nextUrl.pathname;

  const needsAuth = AUTH_ROUTES.some((route) => path === route || path.startsWith(`${route}/`));
  const needsAdmin = ADMIN_ROUTES.some((route) => path === route || path.startsWith(`${route}/`));

  if (!needsAuth && !needsAdmin) return response;

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", path);
    return NextResponse.redirect(url);
  }

  if (needsAdmin) {
    const role = (user.app_metadata?.role ?? "") as Role;
    if (role !== "admin") {
      const url = request.nextUrl.clone();
      url.pathname = "/account";
      url.search = "";
      return NextResponse.redirect(url);
    }
  }

  return response;
}

export const config = {
  matcher: ["/account/:path*", "/checkout/:path*", "/orders/:path*", "/vendor/:path*", "/sell/:path*", "/admin/:path*"],
};
