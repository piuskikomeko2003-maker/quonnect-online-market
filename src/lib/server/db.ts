import { buildDefaultSiteContent } from "@/data/site-defaults";
import { normalizeSiteContent } from "@/lib/content-schema";
import { createClient } from "@/lib/supabase/server";
import type { Json } from "@/types/database.types";
import type { SiteContent } from "@/types/content";

const CONTENT_ID = 1;

function defaultContent(): SiteContent {
  return normalizeSiteContent(buildDefaultSiteContent());
}

function toMillis(value: unknown, fallback = Date.now()): number {
  if (typeof value !== "string") return fallback;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function parseContent(json: unknown): SiteContent {
  if (json === null || json === undefined) return defaultContent();
  try {
    return normalizeSiteContent(json);
  } catch {
    return defaultContent();
  }
}

/**
 * Public read path: only `published_json` is granted to the anon role, so a
 * draft can never leak through this query.
 */
export async function readPublishedContent(): Promise<SiteContent> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("market_site_content")
    .select("published_json, published_at")
    .eq("id", CONTENT_ID)
    .maybeSingle();

  if (error) {
    console.error("[cms] readPublishedContent failed:", error.message);
    return defaultContent();
  }
  if (!data) return defaultContent();

  return {
    ...parseContent(data.published_json),
    publishedAt: toMillis(data.published_at),
  };
}

/** Admin-only read path (RLS: `public.is_admin()`). */
export async function readDraftContent(): Promise<SiteContent> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("market_site_content")
    .select("draft_json, updated_at, published_at")
    .eq("id", CONTENT_ID)
    .maybeSingle();

  if (error) throw new Error(`Could not load draft content: ${error.message}`);
  if (!data) return defaultContent();

  return {
    ...parseContent(data.draft_json),
    updatedAt: toMillis(data.updated_at),
    publishedAt: toMillis(data.published_at),
  };
}

export async function writeDraftContent(content: SiteContent): Promise<SiteContent> {
  const normalized = normalizeSiteContent(content);
  const now = new Date();
  const supabase = await createClient();

  const { data: userData } = await supabase.auth.getUser();

  const { error } = await supabase.from("market_site_content").upsert(
    {
      id: CONTENT_ID,
      draft_json: normalized as unknown as Json,
      updated_at: now.toISOString(),
      updated_by: userData.user?.id ?? null,
    },
    { onConflict: "id" }
  );

  if (error) throw new Error(`Could not save draft content: ${error.message}`);

  return { ...normalized, updatedAt: now.getTime() };
}

export async function publishDraftContent(): Promise<{
  content: SiteContent;
  publishedAt: number;
}> {
  const draft = await readDraftContent();
  const now = new Date();
  const supabase = await createClient();

  const { data: userData } = await supabase.auth.getUser();

  const { error } = await supabase
    .from("market_site_content")
    .update({
      published_json: draft as unknown as Json,
      published_at: now.toISOString(),
      updated_by: userData.user?.id ?? null,
    })
    .eq("id", CONTENT_ID);

  if (error) throw new Error(`Could not publish content: ${error.message}`);

  return { content: { ...draft, publishedAt: now.getTime() }, publishedAt: now.getTime() };
}
