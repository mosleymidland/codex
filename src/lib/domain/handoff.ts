import type { GateContext, Handoff } from "./types";
import { getRole, getStage } from "./workflow";
import { newId, nowIso } from "./util";
import { stringify as yamlStringify } from "yaml";

export interface HandoffDraft {
  fromRoleKey: string;
  toRoleKey: string;
  objective: string;
  requiredInputs: string[];
  completedInputs: string[];
  decisionsAlreadyMade: string[];
  openQuestions: string[];
  expectedOutputs: string[];
  completionCriteria: string[];
}

/**
 * Build a handoff draft from a stage to its (first) next role using live
 * project state. Deterministic given the same context.
 */
export function generateHandoffDraft(fromStageKey: string, ctx: GateContext): HandoffDraft {
  const fromStage = getStage(fromStageKey);
  if (!fromStage) throw new Error(`Unknown stage: ${fromStageKey}`);
  const toRoleKey = fromStage.nextRoles[0];
  if (!toRoleKey) throw new Error(`Stage ${fromStageKey} has no downstream role`);

  const toRole = getRole(toRoleKey);
  const toStage = ctx && getStage(nextStageForRole(toRoleKey));

  // Required inputs = deliverables produced up to and including this stage.
  const completedInputs = ctx.deliverables
    .filter((d) => d.approvalState === "approved")
    .map((d) => d.destination.split("/").pop() ?? d.type);

  const requiredInputs = fromStage.deliverables
    .filter((d) => d.requiredForGate)
    .map((d) => d.destination.split("/").pop() ?? d.type);

  const decisionsAlreadyMade = ctx.decisions
    .filter((d) => d.approvalState === "approved")
    .map((d) => d.decision);

  // Open questions come from unresolved claims and the open-questions deliverable.
  const unresolvedClaims = ctx.claims
    .filter((c) => c.status === "unresolved" || c.status === "contradicted")
    .map((c) => `Claim unresolved: ${c.text}`);

  const expectedOutputs = (toStage?.deliverables ?? []).map(
    (d) => d.destination.split("/").pop() ?? d.type,
  );

  const completionCriteria = toStage
    ? toStage.gate.checks.map((c) => c.label)
    : (toRole?.completionStandards ?? []);

  return {
    fromRoleKey: fromStage.roleKey,
    toRoleKey,
    objective: toStage?.objective ?? toRole?.purpose ?? "",
    requiredInputs,
    completedInputs,
    decisionsAlreadyMade,
    openQuestions: unresolvedClaims,
    expectedOutputs,
    completionCriteria,
  };
}

function nextStageForRole(roleKey: string): string {
  // The stage the receiving role owns.
  return roleKey === "strategy_lead"
    ? "strategy"
    : ROLE_TO_STAGE[roleKey] ?? "";
}

const ROLE_TO_STAGE: Record<string, string> = {
  engagement_lead: "engagement",
  research_lead: "research",
  strategy_lead: "strategy",
  positioning_lead: "positioning",
  offer_architect: "offer",
  information_architect: "architecture",
  ux_lead: "ux",
  copy_lead: "copy",
  creative_director: "creative",
  design_systems_lead: "design_system",
  technical_lead: "technical",
  frontend_developer: "build",
  analytics_lead: "analytics",
  qa_lead: "qa",
  launch_lead: "launch",
};

/** Serialize a handoff to the canonical YAML contract (section 9). */
export function handoffToYaml(projectSlug: string, draft: HandoffDraft): string {
  const fromRole = getRole(draft.fromRoleKey)?.name ?? draft.fromRoleKey;
  const toRole = getRole(draft.toRoleKey)?.name ?? draft.toRoleKey;
  const doc = {
    handoff: {
      id: `${ROLE_TO_STAGE[draft.fromRoleKey] ?? draft.fromRoleKey}-to-${ROLE_TO_STAGE[draft.toRoleKey] ?? draft.toRoleKey}`,
      project: projectSlug,
      from_role: fromRole,
      to_role: toRole,
      objective: draft.objective,
      required_inputs: draft.requiredInputs,
      completed_inputs: draft.completedInputs,
      decisions_already_made: draft.decisionsAlreadyMade,
      open_questions: draft.openQuestions,
      expected_outputs: draft.expectedOutputs,
      completion_criteria: draft.completionCriteria,
    },
  };
  return yamlStringify(doc, { lineWidth: 0 });
}

/** Promote a draft into a persistable Handoff record. */
export function draftToHandoff(projectId: string, draft: HandoffDraft): Handoff {
  return {
    id: newId("hand"),
    projectId,
    ...draft,
    status: "draft",
    acknowledgedAt: null,
    createdAt: nowIso(),
  };
}

export { ROLE_TO_STAGE };
