import { notFound } from "next/navigation";
import { buildGateContext, getProject } from "@/lib/db/repositories";
import { buildExportTree, previewExportTree } from "@/lib/export/export";
import { exportRootFor } from "@/lib/export/paths";
import { exportRepositoryAction } from "@/app/actions";

export const dynamic = "force-dynamic";

const STATUS_TONE: Record<string, string> = {
  created: "ok",
  updated: "info",
  unchanged: "",
  skipped_exists: "warn",
};

export default async function ExportPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const project = getProject(id);
  if (!project) notFound();

  const ctx = buildGateContext(id);
  const files = buildExportTree(ctx);
  const root = exportRootFor(project.name, project.repositoryPath);
  const preview = previewExportTree(root, files);

  const counts = preview.reduce<Record<string, number>>((acc, r) => {
    acc[r.status] = (acc[r.status] ?? 0) + 1;
    return acc;
  }, {});

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">Export &amp; Repository</div>
          <h1>Project repository</h1>
          <p className="lede">
            The exported repository is portable project memory — readable without Arc Layer,
            Git-friendly, and safe around existing files. {files.length} files will be written to:
          </p>
          <p className="mono" style={{ fontSize: "0.82rem" }}>{root}</p>
        </div>
        <div className="stack" style={{ alignItems: "flex-end" }}>
          <form action={exportRepositoryAction}>
            <input type="hidden" name="projectId" value={id} />
            <input type="hidden" name="overwrite" value="false" />
            <button className="btn primary" type="submit">
              Write new files (safe)
            </button>
          </form>
          <form action={exportRepositoryAction}>
            <input type="hidden" name="projectId" value={id} />
            <input type="hidden" name="overwrite" value="true" />
            <button className="btn danger" type="submit">
              Write &amp; overwrite changed
            </button>
          </form>
        </div>
      </div>

      <div className="row" style={{ marginBottom: 14 }}>
        {Object.entries(counts).map(([status, n]) => (
          <span className={`badge ${STATUS_TONE[status] ?? ""}`} key={status}>
            {n} {status.replace("_", " ")}
          </span>
        ))}
        <span className="faint" style={{ fontSize: "0.8rem" }}>
          Safe write skips files that already exist with different content.
        </span>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>File</th>
              <th>Planned action</th>
            </tr>
          </thead>
          <tbody>
            {preview.map((r) => (
              <tr key={r.path}>
                <td className="mono" style={{ fontSize: "0.82rem" }}>
                  {r.path}
                </td>
                <td>
                  <span className={`badge ${STATUS_TONE[r.status] ?? ""}`}>{r.status.replace("_", " ")}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
