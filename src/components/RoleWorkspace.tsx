import Link from "next/link";
import {
  buildGateContext,
  getProject,
  listDeliverables,
} from "@/lib/db/repositories";
import { evaluateGate } from "@/lib/domain/gates";
import { getRole, getStage, WEBSITE_WORKFLOW, STAGE_ORDER } from "@/lib/domain/workflow";
import { generateHandoffDraft, handoffToYaml } from "@/lib/domain/handoff";
import { slugify } from "@/lib/domain/util";
import { GateChecklist, StatusBadge } from "@/components/ui";
import { setFieldAction, generateHandoffAction } from "@/app/actions";

export async function RoleWorkspace({ projectId, stageKey }: { projectId: string; stageKey: string }) {
  const project = getProject(projectId)!;
  const stage = getStage(stageKey)!;
  const role = getRole(stage.roleKey)!;
  const ctx = buildGateContext(projectId);
  const gate = evaluateGate(stageKey, ctx);
  const deliverables = listDeliverables(projectId);

  const byType = new Map(deliverables.map((d) => [d.type, d]));

  let handoffYaml: string | null = null;
  if (stage.nextRoles.length) {
    try {
      handoffYaml = handoffToYaml(slugify(project.name), generateHandoffDraft(stageKey, ctx));
    } catch {
      handoffYaml = null;
    }
  }

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">Role Workspace</div>
          <h1>{role.name}</h1>
          <p className="lede">{role.purpose}</p>
        </div>
        <StatusBadge status={gate.passed ? "approved" : "pending"} />
      </div>

      {/* Stage rail */}
      <div className="row" style={{ marginBottom: 18, gap: 6 }}>
        {STAGE_ORDER.map((k) => {
          const g = evaluateGate(k, ctx);
          const active = k === stageKey;
          return (
            <Link
              key={k}
              href={`/projects/${projectId}/roles/${k}`}
              className={`badge ${active ? "info" : g.passed ? "ok" : ""}`}
              style={active ? { outline: "2px solid var(--accent)" } : undefined}
            >
              {getStage(k)?.name}
            </Link>
          );
        })}
      </div>

      <div className="grid cols-2">
        <div className="stack">
          <div className="card">
            <h3>Reasoning lens</h3>
            <p className="muted">{role.reasoningLens}</p>
            <h3 style={{ marginTop: 12 }}>Responsibilities</h3>
            <ul className="muted" style={{ margin: "6px 0 0", paddingLeft: 18 }}>
              {role.responsibilities.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
            <h3 style={{ marginTop: 12 }}>Owned decisions</h3>
            <ul className="muted" style={{ margin: "6px 0 0", paddingLeft: 18 }}>
              {role.ownedDecisions.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
            <h3 style={{ marginTop: 12 }}>Required inputs</h3>
            <div className="row" style={{ marginTop: 6 }}>
              {stage.requiredInputs.map((i) => (
                <span className="badge mono" key={i}>
                  {i}
                </span>
              ))}
            </div>
          </div>

          {stage.structuredFields.length > 0 ? (
            <div className="card">
              <h3>Structured inputs</h3>
              <p className="faint" style={{ fontSize: "0.82rem" }}>
                These feed the completion gate and downstream handoff.
              </p>
              {stage.structuredFields.map((f) => {
                const key = `${stageKey}.${f.key}`;
                const value = project.fields[key] ?? "";
                return (
                  <form action={setFieldAction} key={f.key} style={{ marginTop: 10 }}>
                    <input type="hidden" name="projectId" value={projectId} />
                    <input type="hidden" name="key" value={key} />
                    <label htmlFor={key}>{f.label}</label>
                    {f.help ? (
                      <div className="faint" style={{ fontSize: "0.76rem", marginBottom: 4 }}>
                        {f.help}
                      </div>
                    ) : null}
                    {f.kind === "longtext" ? (
                      <textarea id={key} name="value" defaultValue={value} />
                    ) : (
                      <input id={key} name="value" defaultValue={value} />
                    )}
                    <button className="btn small" type="submit" style={{ marginTop: 6 }}>
                      Save
                    </button>
                  </form>
                );
              })}
            </div>
          ) : null}
        </div>

        <div className="stack">
          <div className="card">
            <div className="row spread">
              <h3>{gate.name}</h3>
              {stage.nextRoles.length ? (
                <form action={generateHandoffAction}>
                  <input type="hidden" name="projectId" value={projectId} />
                  <input type="hidden" name="stageKey" value={stageKey} />
                  <button className="btn small" type="submit">
                    Generate handoff
                  </button>
                </form>
              ) : null}
            </div>
            <GateChecklist checks={gate.checks} />
          </div>

          <div className="card">
            <h3>Deliverables</h3>
            <div className="stack" style={{ marginTop: 6 }}>
              {stage.deliverables.map((spec) => {
                const existing = byType.get(spec.type);
                return (
                  <div className="row spread" key={spec.type} style={{ borderBottom: "1px solid var(--border)", paddingBottom: 8 }}>
                    <div>
                      <div style={{ fontSize: "0.88rem" }}>{spec.title}</div>
                      <div className="mono faint" style={{ fontSize: "0.76rem" }}>
                        {spec.destination}
                        {spec.requiredForGate ? " · required" : ""}
                      </div>
                    </div>
                    <div className="row">
                      <StatusBadge status={existing?.approvalState ?? "not_started"} />
                      <Link
                        className="btn small"
                        href={`/projects/${projectId}/deliverables/${spec.type}`}
                      >
                        {existing ? "Edit" : "Draft"}
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {handoffYaml ? (
            <div className="card">
              <h3>Handoff preview → {getRole(stage.nextRoles[0]!)?.name}</h3>
              <pre className="doc">{handoffYaml}</pre>
            </div>
          ) : null}
        </div>
      </div>

      <p className="faint" style={{ fontSize: "0.78rem", marginTop: 16 }}>
        Workflow: {WEBSITE_WORKFLOW.name} · Stage {STAGE_ORDER.indexOf(stageKey) + 1} of {STAGE_ORDER.length}
      </p>
    </>
  );
}
