import Link from "next/link";
import { notFound } from "next/navigation";
import { getProject, listPages } from "@/lib/db/repositories";
import { allowedTransitions } from "@/lib/domain/pageState";
import { StatusBadge, Progress, EmptyState } from "@/components/ui";
import { pageStateProgress } from "@/lib/domain/pageState";
import { titleize } from "@/lib/ui/format";
import { createPageAction, setPageStateAction } from "@/app/actions";

export const dynamic = "force-dynamic";

export default async function PagesIndex({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!getProject(id)) notFound();
  const pages = listPages(id);

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">Sitemap &amp; Page Inventory</div>
          <h1>Pages</h1>
          <p className="lede">
            Each page is a first-class object with its own audience, intent, primary
            action, and lifecycle state — from proposed to published.
          </p>
        </div>
      </div>

      {pages.length === 0 ? (
        <EmptyState title="No pages yet">
          <p>Add the first page below. The Architecture gate needs a purpose, audience, route, and primary action for every page.</p>
        </EmptyState>
      ) : (
        <div className="table-wrap" style={{ marginBottom: 16 }}>
          <table>
            <thead>
              <tr>
                <th>Page</th>
                <th>Route</th>
                <th>Audience</th>
                <th>Primary CTA</th>
                <th>State</th>
                <th>Advance</th>
              </tr>
            </thead>
            <tbody>
              {pages.map((p) => (
                <tr key={p.id}>
                  <td>
                    <Link href={`/projects/${id}/pages/${p.id}`} style={{ fontWeight: 600 }}>
                      {p.name}
                    </Link>
                    <div className="faint" style={{ fontSize: "0.78rem" }}>
                      {titleize(p.pageType)}
                    </div>
                  </td>
                  <td className="mono" style={{ fontSize: "0.82rem" }}>
                    {p.route}
                  </td>
                  <td className="muted" style={{ fontSize: "0.82rem", maxWidth: 180 }}>
                    {p.targetAudience || <span className="faint">—</span>}
                  </td>
                  <td className="muted" style={{ fontSize: "0.82rem" }}>
                    {p.primaryCta || <span className="faint">—</span>}
                  </td>
                  <td style={{ minWidth: 140 }}>
                    <StatusBadge status={p.state} />
                    <div style={{ marginTop: 4 }}>
                      <Progress value={pageStateProgress(p.state)} />
                    </div>
                  </td>
                  <td>
                    <form action={setPageStateAction} className="row">
                      <input type="hidden" name="projectId" value={id} />
                      <input type="hidden" name="id" value={p.id} />
                      <select name="to" defaultValue={allowedTransitions(p.state)[0] ?? p.state} style={{ width: 140 }}>
                        {allowedTransitions(p.state).map((t) => (
                          <option key={t} value={t}>
                            → {titleize(t)}
                          </option>
                        ))}
                      </select>
                      <button className="btn small" type="submit" disabled={allowedTransitions(p.state).length === 0}>
                        Set
                      </button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="card" style={{ maxWidth: 760 }}>
        <h3>Add a page</h3>
        <form action={createPageAction}>
          <input type="hidden" name="projectId" value={id} />
          <div className="field-row">
            <div>
              <label htmlFor="name">Name</label>
              <input id="name" name="name" required placeholder="Furnace Repair" />
            </div>
            <div>
              <label htmlFor="route">Route</label>
              <input id="route" name="route" required placeholder="/services/furnace-repair" />
            </div>
          </div>
          <div className="field-row">
            <div>
              <label htmlFor="pageType">Type</label>
              <select id="pageType" name="pageType" defaultValue="standard">
                {["home", "service", "location", "about", "reviews", "contact", "standard"].map((t) => (
                  <option key={t} value={t}>
                    {titleize(t)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="primaryCta">Primary CTA</label>
              <input id="primaryCta" name="primaryCta" placeholder="Request service" />
            </div>
          </div>
          <div className="field-row">
            <div>
              <label htmlFor="targetAudience">Target audience</label>
              <input id="targetAudience" name="targetAudience" />
            </div>
            <div>
              <label htmlFor="searchIntent">Search intent</label>
              <input id="searchIntent" name="searchIntent" />
            </div>
          </div>
          <label htmlFor="primaryUserIntent">Primary user intent</label>
          <input id="primaryUserIntent" name="primaryUserIntent" />
          <button className="btn primary" type="submit" style={{ marginTop: 12 }}>
            Add page
          </button>
        </form>
      </div>
    </>
  );
}
