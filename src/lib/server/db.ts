import { mkdirSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { buildDefaultSiteContent } from "@/data/site-defaults";
import { normalizeSiteContent } from "@/lib/content-schema";
import type { SiteContent } from "@/types/content";

type SqlValue = string | number | bigint | null | Uint8Array;
interface Statement {
  get(...params: SqlValue[]): Record<string, unknown> | undefined;
  all(...params: SqlValue[]): Record<string, unknown>[];
  run(...params: SqlValue[]): { changes: number | bigint };
}
interface Database {
  exec(sql: string): void;
  prepare(sql: string): Statement;
}

const globalForDb = globalThis as unknown as { __quonnectDb?: Database };

export function dataDir(): string {
  return process.env.QUONNECT_DATA_DIR || path.join(process.cwd(), ".data");
}

export function uploadsDir(): string {
  return path.join(dataDir(), "uploads");
}

export function getDb(): Database {
  if (globalForDb.__quonnectDb) return globalForDb.__quonnectDb;

  mkdirSync(dataDir(), { recursive: true });
  mkdirSync(uploadsDir(), { recursive: true });

  const db = new DatabaseSync(process.env.QUONNECT_DB_PATH || path.join(dataDir(), "quonnect.db"));
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");
  db.exec(`
    CREATE TABLE IF NOT EXISTS site_content (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      draft_json TEXT NOT NULL,
      published_json TEXT NOT NULL,
      updated_at INTEGER NOT NULL,
      published_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS admin_users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS admin_sessions (
      token_hash TEXT PRIMARY KEY,
      admin_id INTEGER NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
      created_at INTEGER NOT NULL,
      expires_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS media (
      id TEXT PRIMARY KEY,
      storage_path TEXT NOT NULL,
      url TEXT NOT NULL,
      filename TEXT NOT NULL,
      mime TEXT NOT NULL,
      size INTEGER NOT NULL,
      created_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_admin_sessions_expires ON admin_sessions(expires_at);
  `);

  const existing = db.prepare("SELECT id FROM site_content WHERE id = 1").get();
  if (!existing) {
    const now = Date.now();
    const seed = normalizeSiteContent(buildDefaultSiteContent());
    const json = JSON.stringify(seed);
    db.prepare(
      "INSERT INTO site_content (id, draft_json, published_json, updated_at, published_at) VALUES (1, ?, ?, ?, ?)"
    ).run(json, json, now, now);
  }

  globalForDb.__quonnectDb = db;
  return db;
}

function parseContent(json: unknown): SiteContent {
  if (typeof json !== "string") return normalizeSiteContent(buildDefaultSiteContent());
  try {
    return normalizeSiteContent(JSON.parse(json));
  } catch {
    return normalizeSiteContent(buildDefaultSiteContent());
  }
}

export function readDraftContent(): SiteContent {
  const row = getDb().prepare("SELECT draft_json, updated_at, published_at FROM site_content WHERE id = 1").get();
  return {
    ...parseContent(row?.draft_json),
    updatedAt: Number(row?.updated_at ?? Date.now()),
    publishedAt: Number(row?.published_at ?? Date.now()),
  };
}

export function readPublishedContent(): SiteContent {
  const row = getDb().prepare("SELECT published_json, published_at FROM site_content WHERE id = 1").get();
  return {
    ...parseContent(row?.published_json),
    publishedAt: Number(row?.published_at ?? Date.now()),
  };
}

export function writeDraftContent(content: SiteContent): SiteContent {
  const normalized = normalizeSiteContent(content);
  const now = Date.now();
  getDb()
    .prepare("UPDATE site_content SET draft_json = ?, updated_at = ? WHERE id = 1")
    .run(JSON.stringify(normalized), now);
  return { ...normalized, updatedAt: now };
}

export function publishDraftContent(): { content: SiteContent; publishedAt: number } {
  const draft = readDraftContent();
  const now = Date.now();
  getDb()
    .prepare("UPDATE site_content SET published_json = ?, published_at = ? WHERE id = 1")
    .run(JSON.stringify(draft), now);
  return { content: { ...draft, publishedAt: now }, publishedAt: now };
}
