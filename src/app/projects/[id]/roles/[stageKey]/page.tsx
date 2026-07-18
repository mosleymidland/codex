import { notFound } from "next/navigation";
import { getProject } from "@/lib/db/repositories";
import { getStage } from "@/lib/domain/workflow";
import { RoleWorkspace } from "@/components/RoleWorkspace";

export const dynamic = "force-dynamic";

export default async function RoleStagePage({
  params,
}: {
  params: Promise<{ id: string; stageKey: string }>;
}) {
  const { id, stageKey } = await params;
  if (!getProject(id) || !getStage(stageKey)) notFound();
  return <RoleWorkspace projectId={id} stageKey={stageKey} />;
}
