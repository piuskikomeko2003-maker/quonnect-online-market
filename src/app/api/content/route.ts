import { contentForPublic } from "@/lib/content-schema";
import { getAdminSession } from "@/lib/server/admin-auth";
import { readDraftContent, readPublishedContent } from "@/lib/server/db";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const wantsPreview = url.searchParams.get("preview") === "1";

  const session = wantsPreview ? await getAdminSession() : null;
  const content = session ? await readDraftContent() : await readPublishedContent();

  return Response.json(contentForPublic(content), {
    headers: { "Cache-Control": "no-store" },
  });
}
