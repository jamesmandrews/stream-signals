import Database from "better-sqlite3";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { AlertConfig, EventType, TwitchTokens } from "../types/index.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = path.resolve(__dirname, "../../data/streams.db");

let db: Database.Database;

export function initDb(): void {
  db = new Database(DB_PATH);
  db.pragma("journal_mode = WAL");

  db.exec(`
    CREATE TABLE IF NOT EXISTS alerts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      event_type TEXT NOT NULL UNIQUE,
      image_path TEXT NOT NULL DEFAULT '',
      sound_path TEXT NOT NULL DEFAULT '',
      duration_ms INTEGER NOT NULL DEFAULT 5000,
      volume REAL NOT NULL DEFAULT 0.8,
      enabled INTEGER NOT NULL DEFAULT 1
    )
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS twitch_tokens (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      access_token TEXT NOT NULL,
      refresh_token TEXT NOT NULL,
      expires_at INTEGER NOT NULL,
      user_id TEXT NOT NULL,
      username TEXT NOT NULL
    )
  `);

  // Seed defaults if empty
  const count = db.prepare("SELECT COUNT(*) as c FROM alerts").get() as { c: number };
  if (count.c === 0) {
    const insert = db.prepare(
      "INSERT INTO alerts (event_type, image_path, sound_path, duration_ms, volume, enabled) VALUES (?, '', '', 5000, 0.8, 1)"
    );
    const types: EventType[] = ["follow", "subscribe", "gift_sub", "raid", "cheer"];
    for (const t of types) {
      insert.run(t);
    }
  }
}

export function getAlerts(): AlertConfig[] {
  return db
    .prepare("SELECT * FROM alerts")
    .all()
    .map(rowToAlert);
}

export function getAlert(eventType: EventType): AlertConfig | undefined {
  const row = db.prepare("SELECT * FROM alerts WHERE event_type = ?").get(eventType);
  return row ? rowToAlert(row) : undefined;
}

export function updateAlert(
  eventType: EventType,
  updates: Partial<Pick<AlertConfig, "imagePath" | "soundPath" | "durationMs" | "volume" | "enabled">>
): void {
  const fields: string[] = [];
  const values: unknown[] = [];

  if (updates.imagePath !== undefined) { fields.push("image_path = ?"); values.push(updates.imagePath); }
  if (updates.soundPath !== undefined) { fields.push("sound_path = ?"); values.push(updates.soundPath); }
  if (updates.durationMs !== undefined) { fields.push("duration_ms = ?"); values.push(updates.durationMs); }
  if (updates.volume !== undefined) { fields.push("volume = ?"); values.push(updates.volume); }
  if (updates.enabled !== undefined) { fields.push("enabled = ?"); values.push(updates.enabled ? 1 : 0); }

  if (fields.length === 0) return;

  values.push(eventType);
  db.prepare(`UPDATE alerts SET ${fields.join(", ")} WHERE event_type = ?`).run(...values);
}

export function getTokens(): TwitchTokens | null {
  const row = db.prepare("SELECT * FROM twitch_tokens WHERE id = 1").get() as Record<string, unknown> | undefined;
  if (!row) return null;
  return {
    accessToken: row.access_token as string,
    refreshToken: row.refresh_token as string,
    expiresAt: row.expires_at as number,
    userId: row.user_id as string,
    username: row.username as string,
  };
}

export function saveTokens(tokens: TwitchTokens): void {
  db.prepare(`
    INSERT INTO twitch_tokens (id, access_token, refresh_token, expires_at, user_id, username)
    VALUES (1, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      access_token = excluded.access_token,
      refresh_token = excluded.refresh_token,
      expires_at = excluded.expires_at,
      user_id = excluded.user_id,
      username = excluded.username
  `).run(tokens.accessToken, tokens.refreshToken, tokens.expiresAt, tokens.userId, tokens.username);
}

export function deleteTokens(): void {
  db.prepare("DELETE FROM twitch_tokens WHERE id = 1").run();
}

function rowToAlert(row: unknown): AlertConfig {
  const r = row as Record<string, unknown>;
  return {
    id: r.id as number,
    eventType: r.event_type as EventType,
    imagePath: r.image_path as string,
    soundPath: r.sound_path as string,
    durationMs: r.duration_ms as number,
    volume: r.volume as number,
    enabled: (r.enabled as number) === 1,
  };
}
