import { existsSync, rmSync } from "node:fs";
import { resolveDbPath, openDb } from "../src/lib/db/index";

/** Delete the SQLite file (and WAL sidecars) and recreate an empty schema. */
function main() {
  const path = resolveDbPath();
  for (const p of [path, `${path}-wal`, `${path}-shm`]) {
    if (existsSync(p)) rmSync(p);
  }
  const db = openDb(path);
  db.close();
  console.log(`Reset database at ${path}`);
}

main();
