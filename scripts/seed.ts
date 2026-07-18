import { existsSync, rmSync } from "node:fs";
import { openDb, resolveDbPath } from "../src/lib/db/index";
import { seedContractorProject } from "../src/lib/seed/contractor";

/** Reset the DB and seed the demonstration contractor project. */
function main() {
  const path = resolveDbPath();
  for (const p of [path, `${path}-wal`, `${path}-shm`]) {
    if (existsSync(p)) rmSync(p);
  }
  const db = openDb(path);
  const projectId = seedContractorProject(db);
  db.close();
  console.log(`Seeded demonstration project ${projectId} into ${path}`);
}

main();
