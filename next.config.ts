import type { NextConfig } from "next";

/**
 * Supabase Storage is the only remote image source in production. Derive the
 * host from the public env var so every environment (local, staging, prod)
 * works without editing this file, and keep a wildcard fallback for preview
 * projects that use a different project ref.
 */
function supabaseImagePatterns(): NonNullable<NextConfig["images"]>["remotePatterns"] {
  const patterns: NonNullable<NextConfig["images"]>["remotePatterns"] = [
    {
      protocol: "https",
      hostname: "*.supabase.co",
      pathname: "/storage/v1/object/public/**",
    },
  ];

  const raw = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (raw) {
    try {
      const hostname = new URL(raw).hostname;
      if (!patterns.some((pattern) => pattern.hostname === hostname)) {
        patterns.push({
          protocol: "https",
          hostname,
          pathname: "/storage/v1/object/public/**",
        });
      }
    } catch {
      // Ignore malformed env values; the wildcard pattern still applies.
    }
  }

  return patterns;
}

const nextConfig: NextConfig = {
  images: {
    remotePatterns: supabaseImagePatterns(),
    formats: ["image/avif", "image/webp"],
  },
};

export default nextConfig;
