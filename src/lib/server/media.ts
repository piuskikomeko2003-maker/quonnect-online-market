import { randomUUID } from "node:crypto";
import { createClient } from "@/lib/supabase/server";
import type { MediaRecord } from "@/types/content";

const BUCKET = "market-media";

const MIME_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
};

export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;

export async function saveMedia(file: File): Promise<MediaRecord> {
  const ext = MIME_EXT[file.type];
  if (!ext) throw new Error("Unsupported image type. Use JPG, PNG, WebP, GIF or AVIF.");
  if (file.size <= 0) throw new Error("The uploaded file is empty.");
  if (file.size > MAX_UPLOAD_BYTES) throw new Error("Image is larger than 8 MB.");

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const id = randomUUID();
  const storagePath = `${user?.id ?? "system"}/${id}.${ext}`;
  const buffer = await file.arrayBuffer();

  const { error: uploadError } = await supabase.storage
    .from(BUCKET)
    .upload(storagePath, buffer, { contentType: file.type, upsert: false });

  if (uploadError) throw new Error(`Upload failed: ${uploadError.message}`);

  const {
    data: { publicUrl },
  } = supabase.storage.from(BUCKET).getPublicUrl(storagePath);

  const now = Date.now();
  const filename = (file.name || `banner.${ext}`).slice(0, 180);

  const { error: insertError } = await supabase.from("market_media").insert({
    id,
    storage_path: storagePath,
    url: publicUrl,
    filename,
    mime: file.type,
    size: file.size,
    uploaded_by: user?.id ?? null,
  });

  if (insertError) {
    // Do not leave an orphaned object behind if the catalogue write fails.
    await supabase.storage.from(BUCKET).remove([storagePath]);
    throw new Error(`Could not record upload: ${insertError.message}`);
  }

  return { id, url: publicUrl, filename, mime: file.type, size: file.size, createdAt: now };
}

/** Legacy `/api/media/:id` links resolve to the current public object URL. */
export async function readMedia(id: string): Promise<{ url: string } | null> {
  if (!/^[a-f0-9-]{20,64}$/i.test(id)) return null;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("market_media")
    .select("url")
    .eq("id", id)
    .maybeSingle();

  if (error || !data?.url) return null;
  return { url: data.url };
}
