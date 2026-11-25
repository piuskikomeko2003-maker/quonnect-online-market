import { NextResponse } from "next/server";
import { isSameOrigin, getAdminSession, unauthorized } from "@/lib/server/admin-auth";
import { publishDraftContent } from "@/lib/server/db";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) return unauthorized();
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  const result = publishDraftContent();
  return NextResponse.json({ ok: true, published: result.content, publishedAt: result.publishedAt });
}
