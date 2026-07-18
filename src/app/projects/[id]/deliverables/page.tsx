import Link from "next/link";
import { notFound } from "next/navigation";
import { getProject, listDeliverables } from "@/lib/db/repositories";
import { WEBSITE_WORKFLOW, getRole } from "@/lib/domain/workflow";
import { StatusBadge } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function DeliverablesIndex({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!getProject(id)) notFound();
  const existing = new Map(listDeliverables(id).map((d) => [d.type, d]));

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">Deliverables</div>
          <h1>Deliverable editor</h1>
          <p className="lede">
            Every deliverable is owned by a role, has a durable export destination, and
            carries an explicit approval state. Agent-generated drafts never become
            approved on their own.
          </p>
        </div>
      </div>

      {WEBSITE_WORKFLOW.stages.map((stage) => (
        <div className="card" key={stage.key}>
          <div className="row spread">
            <h3>{stage.name}</h3>
            <span className="faint" style={{ fontSize: "0.8rem" }}>
              {getRole(stage.roleKey)?.name}
            </span>
          </div>
          <div className="table-wrap" style={{ marginTop: 8 }}>
            <table>
              <tbody>
                {stage.deliverables.map((spec) => {
                  const d = existing.get(spec.type);
                  return (
                    <tr key={spec.type}>
                      <td style={{ width: "40%" }}>
                        <div style={{ fontSize: "0.9rem" }}>{spec.title}</div>
                        <div className="mono faint" style={{ fontSize: "0.76rem" }}>
                          {spec.destination}
                        </div>
                      </td>
                      <td>{spec.requiredForGate ? <span className="badge warn">gate-required</span> : <span className="faint">optional</span>}</td>
                      <td>
                        <StatusBadge status={d?.approvalState ?? "not_started"} />
                        {d ? <span className="faint mono" style={{ marginLeft: 8, fontSize: "0.76rem" }}>v{d.version}</span> : null}
                      </td>
                      <td style={{ textAlign: "right" }}>
                        <Link className="btn small" href={`/projects/${id}/deliverables/${spec.type}`}>
                          {d ? "Edit" : "Draft"}
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ))}
    </>
  );
}
