import { afterEach, describe, expect, it } from "vitest";
import { rmSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openDb } from "@/lib/db/index";
import { seedContractorProject } from "@/lib/seed/contractor";
import {
  buildGateContext,
  listProjects,
  listPages,
  listClaims,
  listDeliverables,
} from "@/lib/db/repositories";

let dir: string;
afterEach(() => {
  if (dir) rmSync(dir, { recursive: true, force: true });
});

describe("persistence across reopen", () => {
  it("retains all seeded data after closing and reopening the database", () => {
    dir = mkdtempSync(join(tmpdir(), "arclayer-persist-"));
    const path = join(dir, "persist.db");

    // First session: seed and record counts.
    const db1 = openDb(path);
    const pid = seedContractorProject(db1);
    const claims1 = listClaims(pid, db1).length;
    const pages1 = listPages(pid, db1).length;
    const deliverables1 = listDeliverables(pid, db1).length;
    expect(pages1).toBeGreaterThan(0);
    db1.close();

    // Second session: reopen the same file and verify everything survived.
    const db2 = openDb(path);
    const projects = listProjects(db2);
    expect(projects).toHaveLength(1);
    expect(projects[0]!.id).toBe(pid);
    expect(listClaims(pid, db2)).toHaveLength(claims1);
    expect(listPages(pid, db2)).toHaveLength(pages1);
    expect(listDeliverables(pid, db2)).toHaveLength(deliverables1);

    // Fields (e.g. launch URL) persisted too.
    const ctx = buildGateContext(pid, db2);
    expect(ctx.project.fields["launch.production_url"]).toContain("rivertownheatingair");
    db2.close();
  });
});
