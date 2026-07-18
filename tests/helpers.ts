import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openDb, type Db } from "@/lib/db/index";

export interface TempDb {
  db: Db;
  path: string;
  dir: string;
  cleanup: () => void;
}

/** Create an isolated on-disk SQLite database in a temp dir. */
export function makeTempDb(): TempDb {
  const dir = mkdtempSync(join(tmpdir(), "arclayer-test-"));
  const path = join(dir, "test.db");
  const db = openDb(path);
  return {
    db,
    path,
    dir,
    cleanup: () => {
      try {
        db.close();
      } catch {
        /* already closed */
      }
      rmSync(dir, { recursive: true, force: true });
    },
  };
}
