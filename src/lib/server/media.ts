import { randomUUID } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { getDb, uploadsDir } from "@/lib/server/db";
import type { MediaRecord } from "@/types/content";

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

  const id = randomUUID();
  const storageName = `${id}.${ext}`;
  const storagePath = path.join(/* turbopackIgnore: true */ uploadsDir(), storageName);
  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(storagePath, buffer);

  const now = Date.now();
  const url = `/api/media/${id}`;
  const filename = (file.name || `banner.${ext}`).slice(0, 180);
  getDb()
    .prepare(
      "INSERT INTO media (id, storage_path, url, filename, mime, size, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)"
    )
    .run(id, storageName, url, filename, file.type, file.size, now);

  return { id, url, filename, mime: file.type, size: file.size, createdAt: now };
}

export async function readMedia(id: string): Promise<{ buffer: Buffer; mime: string } | null> {
  if (!/^[a-f0-9-]{20,64}$/i.test(id)) return null;
  const row = getDb()
    .prepare("SELECT storage_path, mime FROM media WHERE id = ?")
    .get(id);
  if (!row || typeof row.storage_path !== "string") return null;
  try {
    const buffer = await readFile(path.join(uploadsDir(), path.basename(row.storage_path)));
    return { buffer, mime: String(row.mime) };
  } catch {
    return null;
  }
}
