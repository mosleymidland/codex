import { notFound } from "next/navigation";
import { buildGateContext, getProject, listHandoffs } from "@/lib/db/repositories";
import { getRole, getStage, STAGE_ORDER } from "@/lib/domain/workflow";
import { generateHandoffDraft, handoffToYaml } from "@/lib/domain/handoff";
import { slugify } from "@/lib/domain/util";
import { StatusBadge, EmptyState } from "@/components/ui";
import { shortDate } from "@/lib/ui/format";
import { acknowledgeHandoffAction, generateHandoffAction } from "@/app/actions";

export const dynamic = "force-dynamic";

export default async function HandoffsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const project = getProject(id);
  if (!project) notFound();
  const handoffs = listHandoffs(id);
  const ctx = buildGateContext(id);

  // Preview for the current stage (if it has a downstream role).
  let currentPreview: string | null = null;
  const currentStage = getStage(project.currentStageKey);
  if (currentStage?.nextRoles.length) {
    try {
      currentPreview = handoffToYaml(slugify(project.name), generateHandoffDraft(project.currentStageKey, ctx));
    } catch {
      currentPreview = null;
    }
  }

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">Handoffs</div>
          <h1>Role handoffs</h1>
          <p className="lede">
            A handoff is a clean contract between roles: decisions already made, open
            questions, required inputs, and completion criteria — hard to complete carelessly.
          </p>
        </div>
        {currentStage?.nextRoles.length ? (
          <form action={generateHandoffAction}>
            <input type="hidden" name="projectId" value={id} />
            <input type="hidden" name="stageKey" value={project.currentStageKey} />
            <button className="btn primary" type="submit">
              Generate {currentStage.name} → {getRole(currentStage.nextRoles[0]!)?.name}
            </button>
          </form>
        ) : null}
      </div>

      {handoffs.length === 0 ? (
        <EmptyState title="No handoffs generated yet">
          {currentPreview ? <p>Below is a live preview of the handoff you can generate from the current stage.</p> : <p>Advance a stage to generate a handoff.</p>}
        </EmptyState>
      ) : (
        <div className="stack" style={{ marginBottom: 16 }}>
          {handoffs.map((h) => (
            <div className="card" key={h.id}>
              <div className="row spread">
                <h3>
                  {getRole(h.fromRoleKey)?.name} → {getRole(h.toRoleKey)?.name}
                </h3>
                <div className="row">
                  <StatusBadge status={h.status} />
                  <span className="faint" style={{ fontSize: "0.78rem" }}>
                    {shortDate(h.createdAt)}
                  </span>
                </div>
              </div>
              <p className="muted" style={{ fontSize: "0.9rem" }}>{h.objective}</p>
              <div className="grid cols-3" style={{ marginTop: 8 }}>
                <div>
                  <div className="nav-group-label" style={{ padding: 0 }}>Decisions made</div>
                  <ul className="muted" style={{ paddingLeft: 16, fontSize: "0.82rem" }}>
                    {h.decisionsAlreadyMade.slice(0, 4).map((d, i) => (
                      <li key={i}>{d}</li>
                    ))}
                    {h.decisionsAlreadyMade.length === 0 ? <li className="faint">none</li> : null}
                  </ul>
                </div>
                <div>
                  <div className="nav-group-label" style={{ padding: 0 }}>Open questions</div>
                  <ul className="muted" style={{ paddingLeft: 16, fontSize: "0.82rem" }}>
                    {h.openQuestions.slice(0, 4).map((d, i) => (
                      <li key={i}>{d}</li>
                    ))}
                    {h.openQuestions.length === 0 ? <li className="faint">none</li> : null}
                  </ul>
                </div>
                <div>
                  <div className="nav-group-label" style={{ padding: 0 }}>Expected outputs</div>
                  <ul className="muted mono" style={{ paddingLeft: 16, fontSize: "0.78rem" }}>
                    {h.expectedOutputs.slice(0, 5).map((d, i) => (
                      <li key={i}>{d}</li>
                    ))}
                  </ul>
                </div>
              </div>
              {h.status !== "acknowledged" ? (
                <form action={acknowledgeHandoffAction} style={{ marginTop: 10 }}>
                  <input type="hidden" name="projectId" value={id} />
                  <input type="hidden" name="id" value={h.id} />
                  <button className="btn small" type="submit">
                    Acknowledge as {getRole(h.toRoleKey)?.name}
                  </button>
                </form>
              ) : (
                <p className="faint" style={{ fontSize: "0.8rem", marginTop: 8 }}>
                  Acknowledged {h.acknowledgedAt ? shortDate(h.acknowledgedAt) : ""}.
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      {currentPreview ? (
        <div className="card">
          <h3>Live preview — {currentStage?.name} handoff (stage {STAGE_ORDER.indexOf(project.currentStageKey) + 1})</h3>
          <pre className="doc">{currentPreview}</pre>
        </div>
      ) : null}
    </>
  );
}
