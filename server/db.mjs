// SQLite storage (node:sqlite, no native dependency).
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { CONFIG } from './config.mjs';

fs.mkdirSync(path.dirname(CONFIG.dbFile), { recursive: true });
export const db = new DatabaseSync(CONFIG.dbFile);
db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');

// Schema migrations, applied in order; PRAGMA user_version tracks the current one.
const MIGRATIONS = [
  `CREATE TABLE users (
     id INTEGER PRIMARY KEY,
     login TEXT NOT NULL UNIQUE COLLATE NOCASE,
     pass TEXT NOT NULL,
     role TEXT NOT NULL CHECK (role IN ('owner', 'editor', 'user')),
     created INTEGER NOT NULL,
     last_login INTEGER
   );
   CREATE TABLE sessions (
     id TEXT PRIMARY KEY,
     user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     created INTEGER NOT NULL,
     expires INTEGER NOT NULL
   );
   CREATE INDEX sessions_user ON sessions(user_id);
   CREATE TABLE guides (
     id TEXT PRIMARY KEY,
     title TEXT NOT NULL,
     blocks TEXT NOT NULL,
     mons TEXT NOT NULL,
     author_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
     published INTEGER NOT NULL DEFAULT 0,
     created INTEGER NOT NULL,
     updated INTEGER NOT NULL
   );
   CREATE INDEX guides_pub ON guides(published, updated);`,
];

const version = db.prepare('PRAGMA user_version').get().user_version;
for (let v = version; v < MIGRATIONS.length; v++) {
  db.exec('BEGIN');
  try {
    db.exec(MIGRATIONS[v]);
    db.exec(`PRAGMA user_version = ${v + 1}`);
    db.exec('COMMIT');
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
}

export const now = () => Date.now();
