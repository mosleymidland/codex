import { notFound } from "next/navigation";
import { getProject, listClaims } from "@/lib/db/repositories";
import { CLAIM_STATUSES, UNSAFE_CLAIM_STATUSES } from "@/lib/domain/enums";
import { StatusBadge, EmptyState } from "@/components/ui";
import { titleize } from "@/lib/ui/format";
import { createClaimAction, updateClaimStatusAction } from "@/app/actions";
import { getRole } from "@/lib/domain/workflow";

export const dynamic = "force-dynamic";

export default async function ClaimsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!getProject(id)) notFound();
  const claims = listClaims(id);

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">Claims Register</div>
          <h1>Claims</h1>
          <p className="lede">
            Every factual assertion is classified. Unsupported claims are visually distinct
            so they are never mistaken for verified facts on the site.
          </p>
        </div>
      </div>

      {claims.length === 0 ? (
        <EmptyState title="No claims recorded">
          <p>Record claims below as you extract them from evidence.</p>
        </EmptyState>
      ) : (
        <div className="table-wrap" style={{ marginBottom: 16 }}>
          <table>
            <thead>
              <tr>
                <th>Claim</th>
                <th>Status</th>
                <th>Permitted usage</th>
                <th>Risk</th>
                <th>Owner</th>
                <th>Reclassify</th>
              </tr>
            </thead>
            <tbody>
              {claims.map((c) => {
                const unsafe = UNSAFE_CLAIM_STATUSES.has(c.status);
                return (
                  <tr key={c.id} style={unsafe ? { background: "var(--danger-soft)" } : undefined}>
                    <td style={{ maxWidth: 320 }}>
                      {unsafe ? "⚠ " : ""}
                      {c.text}
                      {c.notes ? <div className="faint" style={{ fontSize: "0.78rem" }}>{c.notes}</div> : null}
                    </td>
                    <td>
                      <StatusBadge status={c.status} />
                    </td>
                    <td style={{ maxWidth: 240, fontSize: "0.82rem" }} className="muted">
                      {c.permittedUsage || "—"}
                    </td>
                    <td>
                      <StatusBadge status={c.risk} dot={false} />
                    </td>
                    <td className="faint" style={{ fontSize: "0.8rem" }}>
                      {getRole(c.owner)?.name ?? c.owner ?? "—"}
                    </td>
                    <td>
                      <form action={updateClaimStatusAction} className="row">
                        <input type="hidden" name="projectId" value={id} />
                        <input type="hidden" name="id" value={c.id} />
                        <select name="status" defaultValue={c.status} style={{ width: 150 }}>
                          {CLAIM_STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {titleize(s)}
                            </option>
                          ))}
                        </select>
                        <button className="btn small" type="submit">
                          Set
                        </button>
                      </form>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <div className="card" style={{ maxWidth: 720 }}>
        <h3>Record a claim</h3>
        <form action={createClaimAction}>
          <input type="hidden" name="projectId" value={id} />
          <label htmlFor="text">Claim</label>
          <input id="text" name="text" required placeholder="e.g. Licensed and insured" />
          <div className="field-row">
            <div>
              <label htmlFor="status">Status</label>
              <select id="status" name="status" defaultValue="unresolved">
                {CLAIM_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {titleize(s)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="risk">Risk</label>
              <select id="risk" name="risk" defaultValue="medium">
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
          </div>
          <label htmlFor="permittedUsage">Permitted usage</label>
          <input id="permittedUsage" name="permittedUsage" placeholder="How may this be used on the site?" />
          <label htmlFor="notes">Notes</label>
          <input id="notes" name="notes" />
          <button className="btn primary" type="submit" style={{ marginTop: 12 }}>
            Add claim
          </button>
        </form>
      </div>
    </>
  );
}
