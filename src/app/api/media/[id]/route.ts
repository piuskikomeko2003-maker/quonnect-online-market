import { readMedia } from "@/lib/server/media";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const media = await readMedia(id);
  if (!media) {
    return new Response("Not found", { status: 404 });
  }

  // Media now lives in Supabase Storage; keep old /api/media links working.
  return new Response(null, {
    status: 308,
    headers: {
      Location: media.url,
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
