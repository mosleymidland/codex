import type { GateContext } from "./types";
import { getRole, getStage } from "./workflow";

export interface AgentTaskPacket {
  role: string;
  objective: string;
  context: string;
  approvedInputs: string[];
  existingDecisions: string[];
  openQuestions: string[];
  constraints: string[];
  prohibitedAssumptions: string[];
  filesToInspect: string[];
  filesAllowedToModify: string[];
  expectedOutputs: string[];
  validationCommands: string[];
  completionCriteria: string[];
}

/**
 * Generate an agent task packet for a build-oriented stage. The packet gives a
 * coding agent everything settled by earlier roles so it never rediscovers
 * strategy. Deterministic given the same context.
 */
export function generateAgentTaskPacket(stageKey: string, ctx: GateContext): AgentTaskPacket {
  const stage = getStage(stageKey);
  if (!stage) throw new Error(`Unknown stage: ${stageKey}`);
  const role = getRole(stage.roleKey);

  const approvedInputs = ctx.deliverables
    .filter((d) => d.approvalState === "approved")
    .map((d) => d.destination);

  const existingDecisions = ctx.decisions
    .filter((d) => d.approvalState === "approved")
    .map((d) => `${d.question} → ${d.decision}`);

  const openQuestions = [
    ...ctx.claims
      .filter((c) => c.status === "unresolved" || c.status === "contradicted")
      .map((c) => `Unresolved claim: ${c.text}`),
  ];

  // Prohibited assumptions are driven by unsafe claims — the agent must not
  // treat any of these as fact.
  const prohibitedAssumptions = ctx.claims
    .filter((c) => c.status === "prohibited" || c.status === "contradicted" || c.status === "unresolved")
    .map((c) => `Do not assert as fact: "${c.text}" (status: ${c.status})`);

  const constraints = [
    "Match the approved design system tokens and components exactly.",
    "Use only approved copy from copy/pages/*.md; do not rewrite headlines.",
    "Do not invent business facts, licensing, guarantees, or statistics.",
    ...(ctx.project.constraints ? [ctx.project.constraints] : []),
  ];

  const pageRoutes = ctx.pages.map((p) => p.route).filter(Boolean);

  return {
    role: role?.name ?? stage.roleKey,
    objective: stage.objective,
    context: `Project: ${ctx.project.name} (${ctx.project.businessName}). ${ctx.project.engagementObjective}`,
    approvedInputs,
    existingDecisions,
    openQuestions,
    constraints,
    prohibitedAssumptions,
    filesToInspect: [
      "AGENTS.md",
      "technical/technical-spec.md",
      "technical/route-map.yaml",
      "design-system/tokens.json",
      "copy/copy-deck.md",
    ],
    filesAllowedToModify: ["src/**", "app/**", "components/**", "public/**"],
    expectedOutputs: [
      `Implemented routes: ${pageRoutes.join(", ") || "(see route-map.yaml)"}`,
      "Responsive, accessible implementation matching the design system",
      "technical/implementation-notes.md updated with what changed",
    ],
    validationCommands: ["npm run lint", "npm run typecheck", "npm run build"],
    completionCriteria: stage.gate.checks.map((c) => c.label),
  };
}

/** Render a task packet as a Markdown brief for VS Code coding agents. */
export function agentTaskToMarkdown(packet: AgentTaskPacket): string {
  const list = (items: string[]) =>
    items.length ? items.map((i) => `- ${i}`).join("\n") : "- _(none)_";
  return `# Agent Task Packet — ${packet.role}

## Identity
You are performing the **${packet.role}** role for this website project.

## Objective
${packet.objective}

## Context
${packet.context}

## Approved Inputs
${list(packet.approvedInputs)}

## Existing Decisions (do not re-litigate)
${list(packet.existingDecisions)}

## Open Questions
${list(packet.openQuestions)}

## Constraints
${list(packet.constraints)}

## Prohibited Assumptions
${list(packet.prohibitedAssumptions)}

## Files to Inspect
${list(packet.filesToInspect)}

## Files Allowed to Modify
${list(packet.filesAllowedToModify)}

## Output Contract
${list(packet.expectedOutputs)}

## Validation
${list(packet.validationCommands)}

## Completion Criteria
${list(packet.completionCriteria)}

---
_Inspect before editing. Preserve approved decisions. Flag contradictions.
Distinguish evidence from inference. Run validation. Report blockers honestly._
`;
}
