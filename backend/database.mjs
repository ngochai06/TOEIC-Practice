import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { seedCatalog } from "./catalog.mjs";

export function openDatabase(filename = process.env.DATABASE_PATH || "./data/toeic.sqlite") {
  if (filename !== ":memory:") mkdirSync(dirname(resolve(filename)), { recursive: true });
  const db = new DatabaseSync(filename);
  db.exec(`
    PRAGMA foreign_keys = ON;
    PRAGMA journal_mode = WAL;
    PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS catalog (
      kind TEXT NOT NULL, id TEXT NOT NULL, position INTEGER NOT NULL, payload TEXT NOT NULL,
      PRIMARY KEY (kind, id)
    );
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, salt TEXT NOT NULL, password_hash TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS learning_records (
      revision INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      kind TEXT NOT NULL, item_key TEXT NOT NULL, payload TEXT,
      UNIQUE (user_id, kind, item_key)
    );
    CREATE INDEX IF NOT EXISTS learning_changes ON learning_records(user_id, revision);
    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS sessions_expiry ON sessions(expires);
    CREATE TABLE IF NOT EXISTS profiles (
      user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      level TEXT NOT NULL, exam_date TEXT NOT NULL, start_date TEXT NOT NULL,
      zone TEXT NOT NULL, target INTEGER, focus TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS placements (
      user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, level TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS study_days (
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, day TEXT NOT NULL,
      theme TEXT NOT NULL, writing TEXT NOT NULL, speaking TEXT NOT NULL,
      PRIMARY KEY (user_id, day)
    );
    CREATE TABLE IF NOT EXISTS study_words (
      user_id TEXT NOT NULL, day TEXT NOT NULL, term TEXT NOT NULL, position INTEGER NOT NULL,
      review INTEGER NOT NULL CHECK (review IN (0, 1)), done INTEGER NOT NULL DEFAULT 0 CHECK (done IN (0, 1)), reason TEXT,
      PRIMARY KEY (user_id, day, term),
      FOREIGN KEY (user_id, day) REFERENCES study_days(user_id, day) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS learned_words (
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, term TEXT NOT NULL,
      stage INTEGER NOT NULL, next_review TEXT NOT NULL, PRIMARY KEY (user_id, term)
    );
    CREATE TABLE IF NOT EXISTS recall_reviews (
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      term TEXT NOT NULL, due_on TEXT NOT NULL, PRIMARY KEY (user_id, term)
    );
  `);
  db.exec("BEGIN IMMEDIATE");
  try {
    if (!db.prepare("PRAGMA table_info(users)").all().some(column => column.name === "learning_generation")) {
      db.exec("ALTER TABLE users ADD COLUMN learning_generation INTEGER NOT NULL DEFAULT 0 CHECK (learning_generation >= 0)");
    }
    if (!db.prepare("PRAGMA table_info(study_words)").all().some(column => column.name === "reason")) {
      db.exec("ALTER TABLE study_words ADD COLUMN reason TEXT");
    }
    const columns = new Set(db.prepare("PRAGMA table_info(profiles)").all().map(column => column.name));
    for (const [name, constraint] of Object.entries({
      speaking_target: "BETWEEN 0 AND 200", writing_target: "BETWEEN 0 AND 200", daily_minutes: "IN (5, 15, 30)"
    })) {
      if (!columns.has(name)) db.exec(`ALTER TABLE profiles ADD COLUMN ${name} INTEGER CHECK (${name} ${constraint})`);
    }
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    db.close();
    throw error;
  }
  seedCatalog(db);
  return db;
}
