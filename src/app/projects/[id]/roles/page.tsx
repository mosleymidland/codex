import { getProject } from "@/lib/db/repositories";
import { notFound } from "next/navigation";
import { RoleWorkspace } from "@/components/RoleWorkspace";

export const dynamic = "force-dynamic";

export default async function RolesIndex({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const project = getProject(id);
  if (!project) notFound();
  return <RoleWorkspace projectId={id} stageKey={project.currentStageKey} />;
}
