import Link from "next/link";
import { notFound } from "next/navigation";
import { getPage, getProject } from "@/lib/db/repositories";
import { allowedTransitions, pageStateProgress, PAGE_STATE_ORDER } from "@/lib/domain/pageState";
import { StatusBadge, Progress } from "@/components/ui";
import { titleize } from "@/lib/ui/format";
import { savePageDetailAction, setPageStateAction } from "@/app/actions";

export const dynamic = "force-dynamic";

export default async function PageWorkspace({
  params,
}: {
  params: Promise<{ id: string; pageId: string }>;
}) {
  const { id, pageId } = await params;
  if (!getProject(id)) notFound();
  const page = getPage(pageId);
  if (!page || page.projectId !== id) notFound();
  const back = `/projects/${id}/pages`;

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">
            <Link href={back}>← Sitemap</Link>
          </div>
          <h1>{page.name}</h1>
          <p className="lede mono">{page.route}</p>
        </div>
        <div className="stack" style={{ alignItems: "flex-end" }}>
          <StatusBadge status={page.state} />
          <div style={{ width: 140 }}>
            <Progress value={pageStateProgress(page.state)} />
          </div>
        </div>
      </div>

      <div className="grid cols-2">
        <div className="card">
          <h3>Brief</h3>
          <form action={savePageDetailAction}>
            <input type="hidden" name="projectId" value={id} />
            <input type="hidden" name="id" value={page.id} />
            <label htmlFor="targetAudience">Target audience</label>
            <input id="targetAudience" name="targetAudience" defaultValue={page.targetAudience} />
            <label htmlFor="primaryUserIntent">Primary user intent</label>
            <input id="primaryUserIntent" name="primaryUserIntent" defaultValue={page.primaryUserIntent} />
            <div className="field-row">
              <div>
                <label htmlFor="searchIntent">Search intent</label>
                <input id="searchIntent" name="searchIntent" defaultValue={page.searchIntent} />
              </div>
              <div>
                <label htmlFor="primaryCta">Primary CTA</label>
                <input id="primaryCta" name="primaryCta" defaultValue={page.primaryCta} />
              </div>
            </div>
            <label htmlFor="journeyRole">Role in customer journey</label>
            <input id="journeyRole" name="journeyRole" defaultValue={page.journeyRole} />
            <label htmlFor="proofRequirements">Required proof (comma separated)</label>
            <textarea id="proofRequirements" name="proofRequirements" defaultValue={page.proofRequirements.join(", ")} />
            <label htmlFor="objectionsAddressed">Objections addressed (comma separated)</label>
            <textarea id="objectionsAddressed" name="objectionsAddressed" defaultValue={page.objectionsAddressed.join(", ")} />
            <label htmlFor="sectionSequence">Section sequence (comma separated)</label>
            <textarea id="sectionSequence" name="sectionSequence" defaultValue={page.sectionSequence.join(", ")} />
            <button className="btn primary" type="submit" style={{ marginTop: 12 }}>
              Save brief
            </button>
          </form>
        </div>

        <div className="stack">
          <div className="card">
            <h3>Lifecycle</h3>
            <div className="row" style={{ marginBottom: 10, gap: 4 }}>
              {PAGE_STATE_ORDER.map((st) => (
                <span
                  key={st}
                  className={`badge ${st === page.state ? "info" : pageStateProgress(st) <= pageStateProgress(page.state) ? "ok" : ""}`}
                >
                  {titleize(st)}
                </span>
              ))}
            </div>
            {allowedTransitions(page.state).length === 0 ? (
              <p className="faint">No further transitions from {titleize(page.state)}.</p>
            ) : (
              <div className="row">
                {allowedTransitions(page.state).map((t) => (
                  <form action={setPageStateAction} key={t}>
                    <input type="hidden" name="projectId" value={id} />
                    <input type="hidden" name="id" value={page.id} />
                    <input type="hidden" name="to" value={t} />
                    <button className="btn small" type="submit">
                      → {titleize(t)}
                    </button>
                  </form>
                ))}
              </div>
            )}
          </div>

          <div className="card">
            <h3>Production status</h3>
            <div className="stack">
              <div className="row spread">
                <span className="muted">Copy</span>
                <StatusBadge status={page.copyStatus} />
              </div>
              <div className="row spread">
                <span className="muted">Design</span>
                <StatusBadge status={page.designStatus} />
              </div>
              <div className="row spread">
                <span className="muted">Build</span>
                <StatusBadge status={page.buildStatus} />
              </div>
              <div className="row spread">
                <span className="muted">QA</span>
                <StatusBadge status={page.qaStatus} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
