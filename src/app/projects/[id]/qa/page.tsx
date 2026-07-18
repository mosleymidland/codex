import { notFound } from "next/navigation";
import { buildGateContext, getProject, listQaChecks } from "@/lib/db/repositories";
import { evaluateGate } from "@/lib/domain/gates";
import { QA_RESULTS, QA_SEVERITIES } from "@/lib/domain/enums";
import { StatusBadge, GateChecklist, EmptyState } from "@/components/ui";
import { titleize } from "@/lib/ui/format";
import { createQaCheckAction, updateQaResultAction } from "@/app/actions";

export const dynamic = "force-dynamic";

export default async function QaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!getProject(id)) notFound();
  const checks = listQaChecks(id);
  const ctx = buildGateContext(id);
  const gate = evaluateGate("qa", ctx);

  const byCategory = new Map<string, typeof checks>();
  for (const c of checks) {
    const list = byCategory.get(c.category) ?? [];
    list.push(c);
    byCategory.set(c.category, list);
  }

  const openCritical = checks.filter((c) => (c.severity === "blocker" || c.severity === "critical") && c.result === "fail").length;

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">QA Workspace</div>
          <h1>Quality assurance</h1>
          <p className="lede">
            Pass/fail checks across content, responsive, functional, SEO, tracking, and claim
            compliance. The launch gate depends on these.
          </p>
        </div>
        {openCritical > 0 ? <StatusBadge status="fail" /> : <StatusBadge status={gate.passed ? "pass" : "pending"} />}
      </div>

      <div className="grid cols-2">
        <div className="stack">
          {checks.length === 0 ? (
            <EmptyState title="No QA checks yet">
              <p>Add checks on the right, or seed them from the demonstration project.</p>
            </EmptyState>
          ) : (
            [...byCategory.entries()].map(([cat, list]) => (
              <div className="card" key={cat}>
                <h3>{titleize(cat)}</h3>
                <div className="stack" style={{ marginTop: 6 }}>
                  {list.map((c) => (
                    <div key={c.id} style={{ borderBottom: "1px solid var(--border)", paddingBottom: 8 }}>
                      <div className="row spread">
                        <span style={{ fontSize: "0.88rem" }}>{c.description}</span>
                        <div className="row">
                          <StatusBadge status={c.severity} dot={false} />
                          <StatusBadge status={c.result} />
                        </div>
                      </div>
                      {c.evidence ? <div className="faint" style={{ fontSize: "0.78rem" }}>{c.evidence}</div> : null}
                      <form action={updateQaResultAction} className="row" style={{ marginTop: 6 }}>
                        <input type="hidden" name="projectId" value={id} />
                        <input type="hidden" name="id" value={c.id} />
                        <select name="result" defaultValue={c.result} style={{ width: 130 }}>
                          {QA_RESULTS.map((r) => (
                            <option key={r} value={r}>
                              {titleize(r)}
                            </option>
                          ))}
                        </select>
                        <input name="resolution" placeholder="Resolution note" defaultValue={c.resolution} style={{ maxWidth: 220 }} />
                        <button className="btn small" type="submit">
                          Update
                        </button>
                      </form>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>

        <div className="stack">
          <div className="card">
            <h3>{gate.name}</h3>
            <GateChecklist checks={gate.checks} />
          </div>
          <div className="card">
            <h3>Add QA check</h3>
            <form action={createQaCheckAction}>
              <input type="hidden" name="projectId" value={id} />
              <label htmlFor="category">Category</label>
              <select id="category" name="category" defaultValue="functional">
                {["content", "design", "responsive", "functional", "functional-forms", "seo", "tracking", "claim-compliance", "accessibility"].map((c) => (
                  <option key={c} value={c}>
                    {titleize(c)}
                  </option>
                ))}
              </select>
              <label htmlFor="description">Description</label>
              <input id="description" name="description" required />
              <div className="field-row">
                <div>
                  <label htmlFor="severity">Severity</label>
                  <select id="severity" name="severity" defaultValue="major">
                    {QA_SEVERITIES.map((s) => (
                      <option key={s} value={s}>
                        {titleize(s)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="result">Result</label>
                  <select id="result" name="result" defaultValue="not_run">
                    {QA_RESULTS.map((r) => (
                      <option key={r} value={r}>
                        {titleize(r)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <label htmlFor="evidence">Evidence</label>
              <input id="evidence" name="evidence" />
              <button className="btn primary" type="submit" style={{ marginTop: 12 }}>
                Add check
              </button>
            </form>
          </div>
        </div>
      </div>
    </>
  );
}
