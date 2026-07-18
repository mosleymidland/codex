import { notFound } from "next/navigation";
import { buildGateContext, getProject, listDeliverables } from "@/lib/db/repositories";
import { evaluateGate } from "@/lib/domain/gates";
import { summarizeProject } from "@/lib/domain/projectSummary";
import { getStage } from "@/lib/domain/workflow";
import { GateChecklist, StatusBadge, Stat } from "@/components/ui";
import { setFieldAction } from "@/app/actions";

export const dynamic = "force-dynamic";

export default async function LaunchPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const project = getProject(id);
  if (!project) notFound();
  const ctx = buildGateContext(id);
  const gate = evaluateGate("launch", ctx);
  const s = summarizeProject(ctx);
  const stage = getStage("launch")!;
  const deliverables = new Map(listDeliverables(id).map((d) => [d.type, d]));

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">Launch Workspace</div>
          <h1>Launch readiness</h1>
          <p className="lede">
            Configure production, confirm the deployment target, and record explicit
            operator approval. Nothing ships until the launch gate is green.
          </p>
        </div>
        <StatusBadge status={s.launchReady ? "approved" : "pending"} />
      </div>

      <div className="grid cols-3" style={{ marginBottom: 16 }}>
        <div className="card">
          <Stat value={s.launchReady ? "Ready" : "Blocked"} label="Launch gate" />
        </div>
        <div className="card">
          <Stat value={s.openCriticalQa} label="Open critical QA" />
        </div>
        <div className="card">
          <Stat value={s.unresolvedClaims} label="Unresolved claims" />
        </div>
      </div>

      <div className="grid cols-2">
        <div className="card">
          <h3>{gate.name}</h3>
          <GateChecklist checks={gate.checks} />
        </div>

        <div className="stack">
          <div className="card">
            <h3>Production configuration</h3>
            {stage.structuredFields.map((f) => {
              const key = `launch.${f.key}`;
              return (
                <form action={setFieldAction} key={f.key} style={{ marginTop: 8 }}>
                  <input type="hidden" name="projectId" value={id} />
                  <input type="hidden" name="key" value={key} />
                  <label htmlFor={key}>{f.label}</label>
                  {f.kind === "longtext" ? (
                    <textarea id={key} name="value" defaultValue={project.fields[key] ?? ""} />
                  ) : (
                    <input id={key} name="value" defaultValue={project.fields[key] ?? ""} />
                  )}
                  <button className="btn small" type="submit" style={{ marginTop: 6 }}>
                    Save
                  </button>
                </form>
              );
            })}
          </div>

          <div className="card">
            <h3>Launch deliverables</h3>
            <div className="stack" style={{ marginTop: 6 }}>
              {stage.deliverables.map((spec) => {
                const d = deliverables.get(spec.type);
                return (
                  <div className="row spread" key={spec.type}>
                    <a href={`/projects/${id}/deliverables/${spec.type}`} style={{ fontSize: "0.88rem" }}>
                      {spec.title}
                    </a>
                    <StatusBadge status={d?.approvalState ?? "not_started"} />
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
