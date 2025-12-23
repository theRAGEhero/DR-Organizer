import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const DB_FILENAME = 'organizer.sqlite';
const DB_DIR = path.join(process.cwd(), 'data');
const DB_PATH = path.join(DB_DIR, DB_FILENAME);

let cachedDb: DatabaseSync | null = null;

function columnExists(db: DatabaseSync, table: string, column: string) {
  try {
    const rows = db.prepare(`PRAGMA table_info(${table})`).all() as Array<{ name: string }>;
    return rows.some((row) => row.name === column);
  } catch {
    return false;
  }
}

function ensureSchema(db: DatabaseSync) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      created_at TEXT NOT NULL,
      extra_privacy INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS rounds (
      id TEXT PRIMARY KEY,
      session_id TEXT NOT NULL,
      name TEXT NOT NULL,
      language TEXT,
      created_at TEXT NOT NULL,
      status TEXT NOT NULL,
      source TEXT NOT NULL DEFAULT 'deepgram',
      FOREIGN KEY (session_id) REFERENCES sessions(id)
    );
  `);

  if (!columnExists(db, 'sessions', 'extra_privacy')) {
    db.exec(`ALTER TABLE sessions ADD COLUMN extra_privacy INTEGER NOT NULL DEFAULT 0;`);
  }

  if (!columnExists(db, 'rounds', 'source')) {
    db.exec(`ALTER TABLE rounds ADD COLUMN source TEXT NOT NULL DEFAULT 'deepgram';`);
  }
}

export function getDb() {
  if (cachedDb) {
    return cachedDb;
  }

  fs.mkdirSync(DB_DIR, { recursive: true });
  const db = new DatabaseSync(DB_PATH);
  ensureSchema(db);
  cachedDb = db;
  return db;
}
