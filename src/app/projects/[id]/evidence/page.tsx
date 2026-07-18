import { notFound } from "next/navigation";
import { getProject, listEvidence } from "@/lib/db/repositories";
import { EVIDENCE_TYPES, EVIDENCE_RELIABILITY, VERIFICATION_STATUS } from "@/lib/domain/enums";
import { Badge, StatusBadge, EmptyState } from "@/components/ui";
import { titleize, shortDate } from "@/lib/ui/format";
import { createEvidenceAction } from "@/app/actions";

export const dynamic = "force-dynamic";

export default async function EvidencePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!getProject(id)) notFound();
  const items = listEvidence(id);

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">Evidence Library</div>
          <h1>Evidence</h1>
          <p className="lede">
            Capture raw material as you work. Each item records its type, source, and
            reliability so downstream claims stay traceable.
          </p>
        </div>
      </div>

      <div className="grid cols-2">
        <div style={{ gridColumn: "1 / 2" }}>
          {items.length === 0 ? (
            <EmptyState title="No evidence captured yet">
              <p>Add reviews, notes, URLs, or screenshots on the right.</p>
            </EmptyState>
          ) : (
            <div className="stack">
              {items.map((e) => (
                <div className="card" key={e.id}>
                  <div className="row spread">
                    <strong>{e.title}</strong>
                    <div className="row">
                      <Badge>{titleize(e.evidenceType)}</Badge>
                      <StatusBadge status={e.verification} />
                      <StatusBadge status={e.reliability} />
                    </div>
                  </div>
                  {e.content ? <p className="muted" style={{ fontSize: "0.88rem" }}>{e.content}</p> : null}
                  <div className="row faint" style={{ fontSize: "0.78rem", marginTop: 4 }}>
                    {e.source ? <span>{e.source}</span> : null}
                    {e.sourceUrl ? <span className="mono">{e.sourceUrl}</span> : null}
                    {e.localFileRef ? <span className="mono">{e.localFileRef}</span> : null}
                    <span>· {shortDate(e.capturedAt)}</span>
                  </div>
                  {e.tags.length ? (
                    <div className="row" style={{ marginTop: 6 }}>
                      {e.tags.map((t) => (
                        <span className="badge" key={t}>
                          #{t}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card" style={{ alignSelf: "start", position: "sticky", top: 20 }}>
          <h3>Capture evidence</h3>
          <form action={createEvidenceAction}>
            <input type="hidden" name="projectId" value={id} />
            <label htmlFor="title">Title</label>
            <input id="title" name="title" required />
            <div className="field-row">
              <div>
                <label htmlFor="evidenceType">Type</label>
                <select id="evidenceType" name="evidenceType" defaultValue="note">
                  {EVIDENCE_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {titleize(t)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="reliability">Reliability</label>
                <select id="reliability" name="reliability" defaultValue="unknown">
                  {EVIDENCE_RELIABILITY.map((t) => (
                    <option key={t} value={t}>
                      {titleize(t)}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <label htmlFor="content">Content</label>
            <textarea id="content" name="content" />
            <div className="field-row">
              <div>
                <label htmlFor="source">Source</label>
                <input id="source" name="source" placeholder="e.g. Google reviews" />
              </div>
              <div>
                <label htmlFor="verification">Verification</label>
                <select id="verification" name="verification" defaultValue="unverified">
                  {VERIFICATION_STATUS.map((t) => (
                    <option key={t} value={t}>
                      {titleize(t)}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <label htmlFor="sourceUrl">Source URL</label>
            <input id="sourceUrl" name="sourceUrl" placeholder="https://…" />
            <label htmlFor="tags">Tags (comma separated)</label>
            <input id="tags" name="tags" placeholder="reliability, speed" />
            <button className="btn primary" type="submit" style={{ marginTop: 12 }}>
              Add evidence
            </button>
          </form>
        </div>
      </div>
    </>
  );
}
