import { NextResponse } from "next/server";
import { isSameOrigin, getAdminSession, unauthorized } from "@/lib/server/admin-auth";
import { readDraftContent, readPublishedContent, writeDraftContent } from "@/lib/server/db";
import { normalizeSiteContent } from "@/lib/content-schema";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getAdminSession();
  if (!session) return unauthorized();
  try {
    const [draft, published] = await Promise.all([readDraftContent(), readPublishedContent()]);
    return NextResponse.json(
      { draft, published, admin: session },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not load content." },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  const session = await getAdminSession();
  if (!session) return unauthorized();
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  let body: { content?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
  if (!body.content || typeof body.content !== "object") {
    return NextResponse.json({ error: "Missing content payload." }, { status: 400 });
  }

  try {
    const saved = await writeDraftContent(normalizeSiteContent(body.content));
    return NextResponse.json({ ok: true, draft: saved });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not save the draft." },
      { status: 500 }
    );
  }
}
