import { resolve } from "node:path";
import { slugify } from "../domain/util";

/**
 * Resolve where a project's repository export is written. An explicit
 * repositoryPath wins; otherwise fall back to ARC_LAYER_EXPORT_ROOT/<slug>.
 */
export function exportRootFor(projectName: string, repositoryPath: string): string {
  if (repositoryPath) return resolve(repositoryPath);
  const base = process.env.ARC_LAYER_EXPORT_ROOT || "./data/exports";
  return resolve(base, slugify(projectName));
}
