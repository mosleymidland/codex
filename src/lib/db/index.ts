import Database from "better-sqlite3";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { MIGRATIONS } from "./schema";

export type Db = Database.Database;

/** Resolve the DB path from env, defaulting to ./data/arc-layer.db. */
export function resolveDbPath(): string {
  const p = process.env.ARC_LAYER_DB_PATH || "./data/arc-layer.db";
  return resolve(process.cwd(), p);
}

function applyMigrations(db: Db): void {
  db.exec(
    `CREATE TABLE IF NOT EXISTS _migrations (id TEXT PRIMARY KEY, appliedAt TEXT NOT NULL);`,
  );
  const applied = new Set(
    db.prepare(`SELECT id FROM _migrations`).all().map((r) => (r as { id: string }).id),
  );
  const insert = db.prepare(`INSERT INTO _migrations (id, appliedAt) VALUES (?, ?)`);
  const tx = db.transaction(() => {
    for (const migration of MIGRATIONS) {
      if (applied.has(migration.id)) continue;
      db.exec(migration.up);
      insert.run(migration.id, new Date().toISOString());
    }
  });
  tx();
}

/** Open a database at an explicit path, run migrations, return the handle. */
export function openDb(path: string): Db {
  mkdirSync(dirname(path), { recursive: true });
  const db = new Database(path);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  applyMigrations(db);
  return db;
}

// Cache a single connection across Next.js hot reloads in development.
const globalForDb = globalThis as unknown as { __arcLayerDb?: Db };

export function getDb(): Db {
  if (!globalForDb.__arcLayerDb) {
    globalForDb.__arcLayerDb = openDb(resolveDbPath());
  }
  return globalForDb.__arcLayerDb;
}

/** Testing/reset helper: close and forget the cached connection. */
export function closeDb(): void {
  globalForDb.__arcLayerDb?.close();
  globalForDb.__arcLayerDb = undefined;
}
