import { notFound } from "next/navigation";
import {
  getProject,
  listClaims,
  listDecisions,
  listEvidence,
  listHandoffs,
  listPages,
  listQaChecks,
} from "@/lib/db/repositories";
import { ProjectSidebar } from "@/components/ProjectSidebar";

export const dynamic = "force-dynamic";

export default async function ProjectLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const project = getProject(id);
  if (!project) notFound();

  const counts = {
    evidence: listEvidence(id).length,
    claims: listClaims(id).length,
    decisions: listDecisions(id).length,
    pages: listPages(id).length,
    handoffs: listHandoffs(id).length,
    qa: listQaChecks(id).length,
  };

  return (
    <div className="shell">
      <ProjectSidebar
        projectId={id}
        projectName={project.name}
        businessName={project.businessName}
        counts={counts}
      />
      <main className="main">{children}</main>
    </div>
  );
}
