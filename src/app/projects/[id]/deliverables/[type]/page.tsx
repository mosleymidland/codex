import Link from "next/link";
import { notFound } from "next/navigation";
import { getProject, listDeliverables } from "@/lib/db/repositories";
import { DELIVERABLE_SPECS, getRole, WEBSITE_WORKFLOW } from "@/lib/domain/workflow";
import { StatusBadge } from "@/components/ui";
import { shortDate } from "@/lib/ui/format";
import { saveDeliverableAction, setDeliverableStatusAction } from "@/app/actions";

export const dynamic = "force-dynamic";

export default async function DeliverableEditor({
  params,
}: {
  params: Promise<{ id: string; type: string }>;
}) {
  const { id, type } = await params;
  if (!getProject(id)) notFound();
  const spec = DELIVERABLE_SPECS.get(type);
  if (!spec) notFound();

  const existing = listDeliverables(id).find((d) => d.type === type) ?? null;
  const stage = WEBSITE_WORKFLOW.stages.find((s) => s.deliverables.some((d) => d.type === type))!;
  const roleKey = stage.roleKey;
  const back = `/projects/${id}/deliverables`;

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">
            <Link href={back}>← Deliverables</Link>
          </div>
          <h1>{spec.title}</h1>
          <p className="lede">
            <span className="mono">{spec.destination}</span> · owned by {getRole(roleKey)?.name}
          </p>
        </div>
        <div className="stack" style={{ alignItems: "flex-end" }}>
          <StatusBadge status={existing?.approvalState ?? "not_started"} />
          {existing ? (
            <span className="faint" style={{ fontSize: "0.78rem" }}>
              v{existing.version} · updated {shortDate(existing.updatedAt)}
            </span>
          ) : null}
        </div>
      </div>

      <div className="grid cols-2">
        <div className="card">
          <h3>Content ({spec.format})</h3>
          <form action={saveDeliverableAction}>
            <input type="hidden" name="projectId" value={id} />
            <input type="hidden" name="type" value={type} />
            <input type="hidden" name="title" value={spec.title} />
            <input type="hidden" name="roleKey" value={roleKey} />
            <input type="hidden" name="destination" value={spec.destination} />
            <input type="hidden" name="status" value={existing?.status ?? "draft"} />
            <input type="hidden" name="returnTo" value={back} />
            <textarea
              name="content"
              defaultValue={existing?.content ?? ""}
              style={{ minHeight: 340, fontFamily: "var(--mono)", fontSize: "0.82rem" }}
              placeholder={`Write the ${spec.title.toLowerCase()} here…`}
            />
            <button className="btn primary" type="submit" style={{ marginTop: 10 }}>
              Save draft
            </button>
          </form>
        </div>

        <div className="stack">
          <div className="card">
            <h3>Approval</h3>
            <p className="faint" style={{ fontSize: "0.82rem" }}>
              Human approval is explicit. Approving this deliverable may satisfy its stage
              gate.
            </p>
            {existing ? (
              <div className="row" style={{ marginTop: 8 }}>
                {(["approved", "rejected", "pending"] as const).map((state) => (
                  <form action={setDeliverableStatusAction} key={state}>
                    <input type="hidden" name="projectId" value={id} />
                    <input type="hidden" name="id" value={existing.id} />
                    <input type="hidden" name="approvalState" value={state} />
                    <input type="hidden" name="returnTo" value={back} />
                    <button
                      className={`btn small ${state === "approved" ? "primary" : state === "rejected" ? "danger" : ""}`}
                      type="submit"
                    >
                      {state === "approved" ? "Approve" : state === "rejected" ? "Reject" : "Reset to pending"}
                    </button>
                  </form>
                ))}
              </div>
            ) : (
              <p className="faint">Save a draft first.</p>
            )}
          </div>

          <div className="card">
            <h3>Live preview</h3>
            <pre className="doc">{existing?.content?.trim() || "— empty —"}</pre>
          </div>
        </div>
      </div>
    </>
  );
}
