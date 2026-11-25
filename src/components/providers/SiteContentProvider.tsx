"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { usePathname } from "next/navigation";
import { DEFAULT_SITE_CONTENT } from "@/data/site-defaults";
import type { SiteContent } from "@/types/content";

interface SiteContentValue {
  content: SiteContent;
  loading: boolean;
  refresh: () => Promise<void>;
}

const SiteContentContext = createContext<SiteContentValue>({
  content: DEFAULT_SITE_CONTENT,
  loading: true,
  refresh: async () => {},
});

export function SiteContentProvider({ children }: { children: React.ReactNode }) {
  const [content, setContent] = useState<SiteContent>(DEFAULT_SITE_CONTENT);
  const [loading, setLoading] = useState(true);
  const requestRef = useRef(0);
  const pathname = usePathname();

  const refresh = useCallback(async () => {
    const requestId = ++requestRef.current;
    try {
      const preview =
        typeof window !== "undefined" && new URLSearchParams(window.location.search).get("preview") === "1";
      const response = await fetch(`/api/content${preview ? "?preview=1" : ""}`, {
        cache: "no-store",
      });
      if (!response.ok) return;
      const next = (await response.json()) as SiteContent;
      if (requestId === requestRef.current) setContent(next);
    } catch {
      // Keep the bundled defaults when the content service is unreachable.
    } finally {
      if (requestId === requestRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => void refresh(), 0);
    const interval = setInterval(() => void refresh(), 60_000);
    const onRefresh = () => void refresh();
    window.addEventListener("focus", onRefresh);
    window.addEventListener("quonnect:content-updated", onRefresh);
    return () => {
      clearTimeout(timer);
      clearInterval(interval);
      window.removeEventListener("focus", onRefresh);
      window.removeEventListener("quonnect:content-updated", onRefresh);
    };
  }, [refresh, pathname]);

  const value = useMemo(() => ({ content, loading, refresh }), [content, loading, refresh]);

  return <SiteContentContext.Provider value={value}>{children}</SiteContentContext.Provider>;
}

export function useSiteContent() {
  return useContext(SiteContentContext);
}
