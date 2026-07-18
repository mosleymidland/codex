import Link from "next/link";
import { createProjectAction } from "@/app/actions";

export const dynamic = "force-dynamic";

export default function NewProjectPage() {
  return (
    <div className="main" style={{ margin: "0 auto" }}>
      <div className="page-head">
        <div>
          <div className="eyebrow">
            <Link href="/">← Projects</Link>
          </div>
          <h1>New website project</h1>
          <p className="lede">
            Frame the engagement. These answers seed the Engagement stage and the first
            gate — you can refine them in the role workspace afterward.
          </p>
        </div>
      </div>

      <div className="card" style={{ maxWidth: 720 }}>
        <form action={createProjectAction}>
          <div className="field-row">
            <div>
              <label htmlFor="name">Project name</label>
              <input id="name" name="name" required placeholder="Acme Plumbing — Website" />
            </div>
            <div>
              <label htmlFor="businessName">Business name</label>
              <input id="businessName" name="businessName" required placeholder="Acme Plumbing" />
            </div>
          </div>
          <div className="field-row">
            <div>
              <label htmlFor="websiteUrl">Existing website URL</label>
              <input id="websiteUrl" name="websiteUrl" placeholder="https://…" />
            </div>
            <div>
              <label htmlFor="projectType">Project type</label>
              <select id="projectType" name="projectType" defaultValue="website">
                <option value="website">Website</option>
                <option value="redesign">Redesign</option>
                <option value="landing-page">Landing page</option>
              </select>
            </div>
          </div>

          <label htmlFor="engagementObjective">Engagement objective</label>
          <textarea id="engagementObjective" name="engagementObjective" placeholder="What should this website accomplish for the business?" />

          <label htmlFor="businessProblem">Business problem</label>
          <textarea id="businessProblem" name="businessProblem" placeholder="What commercial problem is the site meant to solve?" />

          <label htmlFor="intendedOutcome">Intended outcome</label>
          <textarea id="intendedOutcome" name="intendedOutcome" placeholder="What does success look like?" />

          <label htmlFor="constraints">Known constraints</label>
          <textarea id="constraints" name="constraints" placeholder="Budget, timeline, brand, technical, or claim constraints." />

          <label htmlFor="repositoryPath">Repository path (optional)</label>
          <input id="repositoryPath" name="repositoryPath" placeholder="Leave blank to export under data/exports/<slug>" />

          <div className="row" style={{ marginTop: 20 }}>
            <button className="btn primary" type="submit">
              Create project
            </button>
            <Link className="btn" href="/">
              Cancel
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
