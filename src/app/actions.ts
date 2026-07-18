"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  acknowledgeHandoff,
  advanceStage,
  buildGateContext,
  createClaim,
  createDecision,
  createEvidence,
  createPage,
  createProject,
  createQaCheck,
  getProject,
  insertHandoff,
  savePage,
  getPage,
  setDecisionApproval,
  setDeliverableStatus,
  setPageState,
  setProjectField,
  updateClaim,
  updateQaCheck,
  upsertDeliverable,
} from "@/lib/db/repositories";
import {
  createClaimSchema,
  createDecisionSchema,
  createEvidenceSchema,
  createPageSchema,
  createProjectSchema,
  createQaCheckSchema,
} from "@/lib/domain/schemas";
import { draftToHandoff, generateHandoffDraft } from "@/lib/domain/handoff";
import { generateAgentTaskPacket, agentTaskToMarkdown } from "@/lib/domain/agentTask";
import { buildExportTree, writeExportTree } from "@/lib/export/export";
import { exportRootFor } from "@/lib/export/paths";
import { getStage, nextStageKey, DELIVERABLE_SPECS } from "@/lib/domain/workflow";
import type { PageState, ClaimStatus, ApprovalState, DeliverableStatus, QaResult } from "@/lib/domain/enums";

function csv(v: FormDataEntryValue | null): string[] {
  const s = (v as string) || "";
  return s
    .split(/[\n,]/)
    .map((x) => x.trim())
    .filter(Boolean);
}
function str(v: FormDataEntryValue | null): string {
  return ((v as string) ?? "").trim();
}

/* ---- Projects ------------------------------------------------------ */

export async function createProjectAction(formData: FormData): Promise<void> {
  const parsed = createProjectSchema.parse({
    name: str(formData.get("name")),
    businessName: str(formData.get("businessName")),
    websiteUrl: str(formData.get("websiteUrl")),
    projectType: str(formData.get("projectType")) || "website",
    engagementObjective: str(formData.get("engagementObjective")),
    businessProblem: str(formData.get("businessProblem")),
    intendedOutcome: str(formData.get("intendedOutcome")),
    constraints: str(formData.get("constraints")),
    repositoryPath: str(formData.get("repositoryPath")),
  });
  const project = createProject({
    ...parsed,
    engagementObjective: parsed.engagementObjective,
  });
  // Seed the engagement structured fields from setup answers.
  if (parsed.businessProblem) setProjectField(project.id, "engagement.business_problem", parsed.businessProblem);
  if (parsed.intendedOutcome) setProjectField(project.id, "engagement.intended_outcome", parsed.intendedOutcome);
  if (parsed.constraints) setProjectField(project.id, "engagement.constraints", parsed.constraints);
  revalidatePath("/");
  redirect(`/projects/${project.id}`);
}

export async function setFieldAction(formData: FormData): Promise<void> {
  const projectId = str(formData.get("projectId"));
  const key = str(formData.get("key"));
  const value = str(formData.get("value"));
  setProjectField(projectId, key, value);
  revalidatePath(`/projects/${projectId}`);
}

export async function advanceStageAction(formData: FormData): Promise<void> {
  const projectId = str(formData.get("projectId"));
  const current = str(formData.get("current"));
  const next = nextStageKey(current);
  if (next) {
    const role = getStage(next)!.roleKey;
    advanceStage(projectId, next, role);
  }
  revalidatePath(`/projects/${projectId}`);
  redirect(`/projects/${projectId}/roles/${next ?? current}`);
}

/* ---- Evidence ------------------------------------------------------ */

export async function createEvidenceAction(formData: FormData): Promise<void> {
  const projectId = str(formData.get("projectId"));
  const parsed = createEvidenceSchema.parse({
    title: str(formData.get("title")),
    evidenceType: str(formData.get("evidenceType")) || "note",
    content: str(formData.get("content")),
    source: str(formData.get("source")),
    sourceUrl: str(formData.get("sourceUrl")),
    reliability: str(formData.get("reliability")) || "unknown",
    verification: str(formData.get("verification")) || "unverified",
    serviceRelevance: csv(formData.get("serviceRelevance")),
    geographyRelevance: csv(formData.get("geographyRelevance")),
    tags: csv(formData.get("tags")),
  });
  createEvidence(projectId, { ...parsed, localFileRef: str(formData.get("localFileRef")) || null });
  revalidatePath(`/projects/${projectId}/evidence`);
}

/* ---- Claims -------------------------------------------------------- */

export async function createClaimAction(formData: FormData): Promise<void> {
  const projectId = str(formData.get("projectId"));
  const parsed = createClaimSchema.parse({
    text: str(formData.get("text")),
    status: str(formData.get("status")) || "unresolved",
    permittedUsage: str(formData.get("permittedUsage")),
    risk: str(formData.get("risk")) || "medium",
    owner: str(formData.get("owner")),
    notes: str(formData.get("notes")),
  });
  createClaim(projectId, {
    ...parsed,
    supportingEvidenceIds: [],
    contradictingEvidenceIds: [],
  });
  revalidatePath(`/projects/${projectId}/claims`);
}

export async function updateClaimStatusAction(formData: FormData): Promise<void> {
  const projectId = str(formData.get("projectId"));
  const id = str(formData.get("id"));
  updateClaim(id, { status: str(formData.get("status")) as ClaimStatus });
  revalidatePath(`/projects/${projectId}/claims`);
}

/* ---- Decisions ----------------------------------------------------- */

export async function createDecisionAction(formData: FormData): Promise<void> {
  const projectId = str(formData.get("projectId"));
  const parsed = createDecisionSchema.parse({
    question: str(formData.get("question")),
    decision: str(formData.get("decision")),
    rationale: str(formData.get("rationale")),
    decidingRoleKey: str(formData.get("decidingRoleKey")) || "engagement_lead",
    assumptions: csv(formData.get("assumptions")),
    downstreamImpact: str(formData.get("downstreamImpact")),
  });
  createDecision(projectId, { ...parsed, supportingEvidenceIds: [] });
  revalidatePath(`/projects/${projectId}/decisions`);
}

export async function setDecisionApprovalAction(formData: FormData): Promise<void> {
  const projectId = str(formData.get("projectId"));
  const id = str(formData.get("id"));
  setDecisionApproval(id, str(formData.get("approvalState")) as ApprovalState);
  revalidatePath(`/projects/${projectId}/decisions`);
}

/* ---- Deliverables -------------------------------------------------- */

export async function saveDeliverableAction(formData: FormData): Promise<void> {
  const projectId = str(formData.get("projectId"));
  const type = str(formData.get("type"));
  const spec = DELIVERABLE_SPECS.get(type);
  upsertDeliverable(projectId, {
    type,
    title: str(formData.get("title")) || spec?.title || type,
    roleKey: str(formData.get("roleKey")) || "engagement_lead",
    status: (str(formData.get("status")) as DeliverableStatus) || "draft",
    content: (formData.get("content") as string) ?? "",
    format: (spec?.format ?? "markdown"),
    sourceInputIds: [],
    approvalState: "pending",
    destination: str(formData.get("destination")) || spec?.destination || `misc/${type}.md`,
    dependencies: [],
  });
  revalidatePath(`/projects/${projectId}`);
  const back = str(formData.get("returnTo"));
  if (back) redirect(back);
}

export async function setDeliverableStatusAction(formData: FormData): Promise<void> {
  const projectId = str(formData.get("projectId"));
  const id = str(formData.get("id"));
  const approvalState = str(formData.get("approvalState")) as ApprovalState;
  const status: DeliverableStatus = approvalState === "approved" ? "approved" : approvalState === "rejected" ? "rejected" : "needs_review";
  setDeliverableStatus(id, status, approvalState);
  revalidatePath(`/projects/${projectId}`);
  const back = str(formData.get("returnTo"));
  if (back) revalidatePath(back);
}

/* ---- Pages --------------------------------------------------------- */

export async function createPageAction(formData: FormData): Promise<void> {
  const projectId = str(formData.get("projectId"));
  const parsed = createPageSchema.parse({
    name: str(formData.get("name")),
    route: str(formData.get("route")),
    pageType: str(formData.get("pageType")) || "standard",
    targetAudience: str(formData.get("targetAudience")),
    primaryUserIntent: str(formData.get("primaryUserIntent")),
    searchIntent: str(formData.get("searchIntent")),
    primaryCta: str(formData.get("primaryCta")),
    journeyRole: str(formData.get("journeyRole")),
    proofRequirements: csv(formData.get("proofRequirements")),
    objectionsAddressed: csv(formData.get("objectionsAddressed")),
    sectionSequence: csv(formData.get("sectionSequence")),
  });
  createPage(projectId, { ...parsed, trafficSource: str(formData.get("trafficSource")) });
  revalidatePath(`/projects/${projectId}/pages`);
}

export async function setPageStateAction(formData: FormData): Promise<void> {
  const projectId = str(formData.get("projectId"));
  const id = str(formData.get("id"));
  setPageState(id, str(formData.get("to")) as PageState);
  revalidatePath(`/projects/${projectId}/pages`);
  revalidatePath(`/projects/${projectId}/pages/${id}`);
}

export async function savePageDetailAction(formData: FormData): Promise<void> {
  const projectId = str(formData.get("projectId"));
  const id = str(formData.get("id"));
  const page = getPage(id);
  if (!page) return;
  page.targetAudience = str(formData.get("targetAudience"));
  page.primaryUserIntent = str(formData.get("primaryUserIntent"));
  page.searchIntent = str(formData.get("searchIntent"));
  page.primaryCta = str(formData.get("primaryCta"));
  page.journeyRole = str(formData.get("journeyRole"));
  page.proofRequirements = csv(formData.get("proofRequirements"));
  page.objectionsAddressed = csv(formData.get("objectionsAddressed"));
  page.sectionSequence = csv(formData.get("sectionSequence"));
  savePage(page);
  revalidatePath(`/projects/${projectId}/pages/${id}`);
}

/* ---- Handoffs ------------------------------------------------------ */

export async function generateHandoffAction(formData: FormData): Promise<void> {
  const projectId = str(formData.get("projectId"));
  const stageKey = str(formData.get("stageKey"));
  const ctx = buildGateContext(projectId);
  const draft = generateHandoffDraft(stageKey, ctx);
  insertHandoff(draftToHandoff(projectId, draft));
  revalidatePath(`/projects/${projectId}/handoffs`);
  revalidatePath(`/projects/${projectId}`);
}

export async function acknowledgeHandoffAction(formData: FormData): Promise<void> {
  const projectId = str(formData.get("projectId"));
  acknowledgeHandoff(str(formData.get("id")));
  revalidatePath(`/projects/${projectId}/handoffs`);
}

/* ---- QA ------------------------------------------------------------ */

export async function createQaCheckAction(formData: FormData): Promise<void> {
  const projectId = str(formData.get("projectId"));
  const parsed = createQaCheckSchema.parse({
    category: str(formData.get("category")),
    description: str(formData.get("description")),
    result: str(formData.get("result")) || "not_run",
    severity: str(formData.get("severity")) || "major",
    evidence: str(formData.get("evidence")),
    owner: str(formData.get("owner")),
  });
  createQaCheck(projectId, { ...parsed, resolution: "" });
  revalidatePath(`/projects/${projectId}/qa`);
}

export async function updateQaResultAction(formData: FormData): Promise<void> {
  const projectId = str(formData.get("projectId"));
  updateQaCheck(str(formData.get("id")), {
    result: str(formData.get("result")) as QaResult,
    resolution: str(formData.get("resolution")),
  });
  revalidatePath(`/projects/${projectId}/qa`);
}

/* ---- Agent task packet + export ------------------------------------ */

export async function generateTaskPacketAction(formData: FormData): Promise<void> {
  const projectId = str(formData.get("projectId"));
  const stageKey = str(formData.get("stageKey")) || "technical";
  const ctx = buildGateContext(projectId);
  const packet = generateAgentTaskPacket(stageKey, ctx);
  upsertDeliverable(projectId, {
    type: "agent-task-packet",
    title: "Build Site — Agent Task Packet",
    roleKey: "technical_lead",
    status: "approved",
    content: agentTaskToMarkdown(packet),
    format: "markdown",
    sourceInputIds: [],
    approvalState: "approved",
    destination: "tasks/build-site.md",
    dependencies: [],
  });
  revalidatePath(`/projects/${projectId}/tasks`);
  revalidatePath(`/projects/${projectId}`);
}

export async function exportRepositoryAction(formData: FormData): Promise<void> {
  const projectId = str(formData.get("projectId"));
  const overwrite = str(formData.get("overwrite")) === "true";
  const project = getProject(projectId);
  if (!project) return;
  const ctx = buildGateContext(projectId);
  const files = buildExportTree(ctx);
  const root = exportRootFor(project.name, project.repositoryPath);
  writeExportTree(root, files, { overwrite });
  revalidatePath(`/projects/${projectId}/export`);
}

/** Ensure the demonstration project exists (used by the empty index state). */
export async function seedDemoAction(): Promise<void> {
  const { seedContractorProject } = await import("@/lib/seed/contractor");
  seedContractorProject();
  revalidatePath("/");
}
