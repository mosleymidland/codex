import { existsSync, rmSync } from "node:fs";
import { resolve } from "node:path";
import { openDb, resolveDbPath } from "../src/lib/db/index";
import { listProjects, buildGateContext } from "../src/lib/db/repositories";
import { seedContractorProject } from "../src/lib/seed/contractor";
import { buildExportTree, writeExportTree } from "../src/lib/export/export";
import { slugify } from "../src/lib/domain/util";

/**
 * Seed (if empty) and export the demonstration project's repository to
 * data/exports/<slug>/ so the generated files can be inspected outside the app.
 */
function main() {
  const db = openDb(resolveDbPath());
  let projects = listProjects(db);
  if (projects.length === 0) {
    seedContractorProject(db);
    projects = listProjects(db);
  }
  const project = projects[0]!;
  const ctx = buildGateContext(project.id, db);
  const files = buildExportTree(ctx);

  const root = resolve(
    process.env.ARC_LAYER_EXPORT_ROOT || "./data/exports",
    slugify(project.name),
  );
  if (existsSync(root)) rmSync(root, { recursive: true, force: true });
  const results = writeExportTree(root, files, { overwrite: true });
  db.close();

  console.log(`Exported ${results.length} files to ${root}`);
  for (const r of results) console.log(`  ${r.status.padEnd(14)} ${r.path}`);
}

main();
