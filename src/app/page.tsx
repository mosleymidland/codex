import Link from "next/link";
import { listProjects, buildGateContext } from "@/lib/db/repositories";
import { summarizeProject } from "@/lib/domain/projectSummary";
import { getStage, getRole } from "@/lib/domain/workflow";
import { Badge, Progress, EmptyState } from "@/components/ui";
import { pct, relTime } from "@/lib/ui/format";
import { seedDemoAction } from "./actions";

export const dynamic = "force-dynamic";

export default function IndexPage() {
  const projects = listProjects();

  return (
    <div className="main" style={{ margin: "0 auto" }}>
      <div className="brand" style={{ padding: "0 0 6px" }}>
        <span className="mark">Arc Layer</span>
        <span className="sub">Website Delivery OS</span>
      </div>
      <div className="page-head">
        <div>
          <h1>Projects</h1>
          <p className="lede">
            Each project moves a local business from scattered evidence to a launch-ready
            website — capturing decisions, passing gates, and generating agent-ready
            repository artifacts along the way.
          </p>
        </div>
        <Link className="btn primary" href="/projects/new">
          + New project
        </Link>
      </div>

      {projects.length === 0 ? (
        <EmptyState title="No projects yet">
          <p>Create a website project, or load the demonstration contractor to see the full workflow.</p>
          <div className="row" style={{ justifyContent: "center", marginTop: 14 }}>
            <Link className="btn primary" href="/projects/new">
              Create a project
            </Link>
            <form action={seedDemoAction}>
              <button className="btn" type="submit">
                Load demonstration project
              </button>
            </form>
          </div>
        </EmptyState>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Project</th>
                <th>Stage / Role</th>
                <th>Progress</th>
                <th>Launch</th>
                <th>Next action</th>
                <th>Updated</th>
              </tr>
            </thead>
            <tbody>
              {projects.map((p) => {
                const ctx = buildGateContext(p.id);
                const s = summarizeProject(ctx);
                const stage = getStage(p.currentStageKey);
                const role = getRole(p.currentRoleKey);
                return (
                  <tr key={p.id}>
                    <td>
                      <Link href={`/projects/${p.id}`} style={{ fontWeight: 600 }}>
                        {p.name}
                      </Link>
                      <div className="faint" style={{ fontSize: "0.8rem" }}>
                        {p.businessName}
                      </div>
                    </td>
                    <td>
                      <div>{stage?.name ?? p.currentStageKey}</div>
                      <div className="faint" style={{ fontSize: "0.8rem" }}>
                        {role?.name ?? p.currentRoleKey}
                      </div>
                    </td>
                    <td style={{ minWidth: 130 }}>
                      <Progress value={s.workflowProgress} />
                      <div className="faint" style={{ fontSize: "0.76rem", marginTop: 4 }}>
                        {s.passedStages}/{s.totalStages} gates · {pct(s.workflowProgress)}
                      </div>
                    </td>
                    <td>
                      {s.launchReady ? (
                        <Badge tone="ok" dot>
                          Ready
                        </Badge>
                      ) : (
                        <Badge tone="warn" dot>
                          Blocked
                        </Badge>
                      )}
                    </td>
                    <td style={{ maxWidth: 280 }}>
                      <span className="faint" style={{ fontSize: "0.82rem" }}>
                        {s.nextAction}
                      </span>
                    </td>
                    <td className="faint" style={{ fontSize: "0.8rem", whiteSpace: "nowrap" }}>
                      {relTime(p.updatedAt)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
