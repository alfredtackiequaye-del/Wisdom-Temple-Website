import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";

const dataDirectory = path.resolve(process.env.DATA_DIR || path.join(process.cwd(), ".data"));
fs.mkdirSync(dataDirectory, { recursive: true });

const db = new Database(path.join(dataDirectory, "wisdom-temple.sqlite"));
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");
db.exec(`
  CREATE TABLE IF NOT EXISTS app_state (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS audit_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    timestamp TEXT NOT NULL,
    actor TEXT NOT NULL,
    action TEXT NOT NULL,
    collection TEXT NOT NULL,
    record_id TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS admin_sessions (
    token_hash TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS admin_sessions_user ON admin_sessions (user_id);
`);

/* Staff sessions live in the database, so a server restart or redeploy
   doesn't sign everyone out. Only a SHA-256 hash of each token is stored:
   a copy of the database can't be used to sign in. */
export function saveSession(tokenHash: string, userId: string, expiresAt: number) {
  db.prepare("DELETE FROM admin_sessions WHERE expires_at <= ?").run(Date.now());
  db.prepare("INSERT INTO admin_sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)")
    .run(tokenHash, userId, Date.now(), expiresAt);
}

export function findSession(tokenHash: string) {
  return db.prepare("SELECT user_id AS userId, expires_at AS expiresAt FROM admin_sessions WHERE token_hash = ?")
    .get(tokenHash) as { userId: string; expiresAt: number } | undefined;
}

export function deleteSession(tokenHash: string) {
  db.prepare("DELETE FROM admin_sessions WHERE token_hash = ?").run(tokenHash);
}

/** Signs a staff member out everywhere, optionally keeping one session. */
export function deleteUserSessions(userId: string, keepTokenHash?: string) {
  db.prepare("DELETE FROM admin_sessions WHERE user_id = ? AND token_hash != ?")
    .run(userId, keepTokenHash ?? "");
}

export function readState<T>(key: string, fallback: T): T {
  const row = db.prepare("SELECT value FROM app_state WHERE key = ?").get(key) as { value?: string } | undefined;
  if (!row?.value) return fallback;
  try {
    return JSON.parse(row.value) as T;
  } catch {
    return fallback;
  }
}

export function writeState(key: string, value: unknown) {
  db.prepare(`
    INSERT INTO app_state (key, value, updated_at) VALUES (?, ?, ?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at
  `).run(key, JSON.stringify(value), new Date().toISOString());
}

export function appendAudit(actor: string, action: string, collection: string, recordId: string) {
  db.prepare("INSERT INTO audit_log (timestamp, actor, action, collection, record_id) VALUES (?, ?, ?, ?, ?)")
    .run(new Date().toISOString(), actor, action, collection, recordId);
}

export function closeDatabase() {
  db.close();
}
