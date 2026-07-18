import Link from "next/link";
import { notFound } from "next/navigation";
import {
  buildGateContext,
  getProject,
  listActivity,
  listDecisions,
  listPages,
} from "@/lib/db/repositories";
import { evaluateGate } from "@/lib/domain/gates";
import { summarizeProject } from "@/lib/domain/projectSummary";
import { getRole, getStage, nextStageKey } from "@/lib/domain/workflow";
import { pageStateProgress } from "@/lib/domain/pageState";
import { Badge, GateChecklist, Progress, StatusBadge, Stat } from "@/components/ui";
import { pct, relTime, titleize } from "@/lib/ui/format";
import { advanceStageAction, generateHandoffAction } from "@/app/actions";

export const dynamic = "force-dynamic";

export default async function CommandCenter({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const project = getProject(id);
  if (!project) notFound();

  const ctx = buildGateContext(id);
  const s = summarizeProject(ctx);
  const stage = getStage(project.currentStageKey);
  const role = getRole(project.currentRoleKey);
  const gate = evaluateGate(project.currentStageKey, ctx);
  const decisions = listDecisions(id).filter((d) => d.approvalState === "approved");
  const pages = listPages(id);
  const activity = listActivity(id, 8);
  const next = nextStageKey(project.currentStageKey);
  const nextRole = next ? getStage(next)?.roleKey : null;

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">Command Center</div>
          <h1>{project.name}</h1>
          <p className="lede">{project.engagementObjective || project.businessProblem}</p>
        </div>
        <div className="stack" style={{ alignItems: "flex-end" }}>
          <StatusBadge status={project.workflowStatus} />
          <div className="faint" style={{ fontSize: "0.8rem" }}>
            {role?.name} · {stage?.name}
          </div>
        </div>
      </div>

      <div className="next-action" style={{ marginBottom: 18 }}>
        <div className="k">What is keeping this website from shipping?</div>
        <div style={{ marginTop: 4 }}>{s.nextAction}</div>
      </div>

      <div className="grid cols-3" style={{ marginBottom: 16 }}>
        <div className="card">
          <Stat value={`${s.passedStages}/${s.totalStages}`} label="Gates passed" />
          <div style={{ marginTop: 10 }}>
            <Progress value={s.workflowProgress} />
          </div>
        </div>
        <div className="card">
          <Stat value={pct(s.pageReadiness)} label="Page readiness" />
          <div style={{ marginTop: 10 }}>
            <Progress value={s.pageReadiness} />
          </div>
        </div>
        <div className="card">
          <Stat value={s.launchReady ? "Ready" : "Blocked"} label="Launch readiness" />
          <div className="row" style={{ marginTop: 10 }}>
            {s.unresolvedClaims > 0 ? <Badge tone="warn">{s.unresolvedClaims} unresolved claims</Badge> : null}
            {s.openCriticalQa > 0 ? <Badge tone="bad">{s.openCriticalQa} critical QA</Badge> : null}
            {s.missingEvidence ? <Badge tone="warn">thin evidence</Badge> : null}
            {s.unresolvedClaims === 0 && s.openCriticalQa === 0 && !s.missingEvidence ? (
              <Badge tone="ok">no standing risks</Badge>
            ) : null}
          </div>
        </div>
      </div>

      <div className="grid cols-2">
        <div className="card">
          <div className="row spread">
            <h2>
              {gate.name} <StatusBadge status={gate.passed ? "approved" : "pending"} dot={false} />
            </h2>
            <Link className="btn small" href={`/projects/${id}/roles/${project.currentStageKey}`}>
              Open workspace
            </Link>
          </div>
          <GateChecklist checks={gate.checks} />

          <div className="row" style={{ marginTop: 14 }}>
            {stage?.nextRoles?.length ? (
              <form action={generateHandoffAction}>
                <input type="hidden" name="projectId" value={id} />
                <input type="hidden" name="stageKey" value={project.currentStageKey} />
                <button className="btn" type="submit">
                  Generate handoff → {getRole(stage.nextRoles[0]!)?.name}
                </button>
              </form>
            ) : null}
            {next ? (
              <form action={advanceStageAction}>
                <input type="hidden" name="projectId" value={id} />
                <input type="hidden" name="current" value={project.currentStageKey} />
                <button className="btn primary" type="submit" disabled={!gate.passed} title={gate.passed ? "" : "Gate must pass first"}>
                  Advance to {getStage(next)?.name} →
                </button>
              </form>
            ) : (
              <Link className="btn primary" href={`/projects/${id}/launch`}>
                Go to Launch
              </Link>
            )}
          </div>
          {nextRole && !gate.passed ? (
            <p className="faint" style={{ fontSize: "0.8rem", marginTop: 8 }}>
              The advance button unlocks when every check above passes — gates prevent careless progression.
            </p>
          ) : null}
        </div>

        <div className="card">
          <h2>Key decisions</h2>
          {decisions.length === 0 ? (
            <p className="faint">No approved decisions yet.</p>
          ) : (
            <div className="stack">
              {decisions.slice(0, 5).map((d) => (
                <div key={d.id} style={{ borderBottom: "1px solid var(--border)", paddingBottom: 8 }}>
                  <div style={{ fontSize: "0.88rem" }}>{d.question}</div>
                  <div className="faint" style={{ fontSize: "0.82rem" }}>
                    {d.decision} · <span className="mono">{getRole(d.decidingRoleKey)?.name ?? d.decidingRoleKey}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
          <Link className="btn small" href={`/projects/${id}/decisions`} style={{ marginTop: 12 }}>
            Decision log →
          </Link>
        </div>
      </div>

      <div className="grid cols-2">
        <div className="card">
          <div className="row spread">
            <h2>Page readiness</h2>
            <Link className="btn small" href={`/projects/${id}/pages`}>
              Sitemap →
            </Link>
          </div>
          {pages.length === 0 ? (
            <p className="faint">No pages yet — the Information Architect defines the sitemap.</p>
          ) : (
            <div className="stack" style={{ marginTop: 6 }}>
              {pages.map((p) => (
                <div className="row spread" key={p.id}>
                  <div>
                    <Link href={`/projects/${id}/pages/${p.id}`} style={{ fontSize: "0.88rem" }}>
                      {p.name}
                    </Link>
                    <span className="mono faint" style={{ marginLeft: 8, fontSize: "0.78rem" }}>
                      {p.route}
                    </span>
                  </div>
                  <div className="row">
                    <div style={{ width: 90 }}>
                      <Progress value={pageStateProgress(p.state)} />
                    </div>
                    <StatusBadge status={p.state} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <h2>Recent activity</h2>
          {activity.length === 0 ? (
            <p className="faint">Nothing yet.</p>
          ) : (
            <div className="stack" style={{ marginTop: 4 }}>
              {activity.map((a) => (
                <div className="row spread" key={a.id}>
                  <span style={{ fontSize: "0.85rem" }}>
                    <span className="badge" style={{ marginRight: 8 }}>
                      {titleize(a.kind)}
                    </span>
                    {a.summary}
                  </span>
                  <span className="faint" style={{ fontSize: "0.76rem", whiteSpace: "nowrap" }}>
                    {relTime(a.at)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
