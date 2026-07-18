import { notFound } from "next/navigation";
import { getProject, listDecisions } from "@/lib/db/repositories";
import { CORE_ROLES, getRole } from "@/lib/domain/workflow";
import { StatusBadge, EmptyState } from "@/components/ui";
import { shortDate } from "@/lib/ui/format";
import { createDecisionAction, setDecisionApprovalAction } from "@/app/actions";

export const dynamic = "force-dynamic";

export default async function DecisionsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!getProject(id)) notFound();
  const decisions = listDecisions(id);

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">Decision Log</div>
          <h1>Decisions</h1>
          <p className="lede">
            Decisions are first-class: what was decided, by which role, why, and its
            downstream impact. Earlier roles&apos; decisions are preserved for the coding agent.
          </p>
        </div>
      </div>

      {decisions.length === 0 ? (
        <EmptyState title="No decisions recorded">
          <p>Record a decision below.</p>
        </EmptyState>
      ) : (
        <div className="stack" style={{ marginBottom: 16 }}>
          {decisions.map((d) => (
            <div className="card" key={d.id}>
              <div className="row spread">
                <h3>{d.question}</h3>
                <StatusBadge status={d.approvalState} />
              </div>
              <p style={{ margin: "6px 0" }}>{d.decision || <span className="faint">— undecided —</span>}</p>
              {d.rationale ? <p className="muted" style={{ fontSize: "0.88rem" }}>{d.rationale}</p> : null}
              <div className="row faint" style={{ fontSize: "0.8rem", marginTop: 4 }}>
                <span>{getRole(d.decidingRoleKey)?.name ?? d.decidingRoleKey}</span>
                <span>· {shortDate(d.createdAt)}</span>
                {d.downstreamImpact ? <span>· impact: {d.downstreamImpact}</span> : null}
              </div>
              {d.assumptions.length ? (
                <div className="row" style={{ marginTop: 6 }}>
                  {d.assumptions.map((a) => (
                    <span className="badge warn" key={a}>
                      assumes: {a}
                    </span>
                  ))}
                </div>
              ) : null}
              <div className="row" style={{ marginTop: 10 }}>
                {(["approved", "rejected", "pending"] as const).map((state) => (
                  <form action={setDecisionApprovalAction} key={state}>
                    <input type="hidden" name="projectId" value={id} />
                    <input type="hidden" name="id" value={d.id} />
                    <input type="hidden" name="approvalState" value={state} />
                    <button
                      className={`btn small ${state === "approved" ? "primary" : state === "rejected" ? "danger" : ""}`}
                      type="submit"
                    >
                      {state === "approved" ? "Approve" : state === "rejected" ? "Reject" : "Reset"}
                    </button>
                  </form>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="card" style={{ maxWidth: 720 }}>
        <h3>Record a decision</h3>
        <form action={createDecisionAction}>
          <input type="hidden" name="projectId" value={id} />
          <label htmlFor="question">Question</label>
          <input id="question" name="question" required />
          <label htmlFor="decision">Decision</label>
          <input id="decision" name="decision" />
          <label htmlFor="rationale">Rationale</label>
          <textarea id="rationale" name="rationale" />
          <div className="field-row">
            <div>
              <label htmlFor="decidingRoleKey">Deciding role</label>
              <select id="decidingRoleKey" name="decidingRoleKey" defaultValue="engagement_lead">
                {CORE_ROLES.map((r) => (
                  <option key={r.key} value={r.key}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="downstreamImpact">Downstream impact</label>
              <input id="downstreamImpact" name="downstreamImpact" />
            </div>
          </div>
          <label htmlFor="assumptions">Assumptions (comma separated)</label>
          <input id="assumptions" name="assumptions" />
          <button className="btn primary" type="submit" style={{ marginTop: 12 }}>
            Add decision
          </button>
        </form>
      </div>
    </>
  );
}
