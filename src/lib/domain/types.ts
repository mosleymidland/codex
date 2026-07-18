import type {
  ActivityKind,
  ApprovalState,
  ClaimStatus,
  DeliverableStatus,
  EvidenceReliability,
  EvidenceType,
  HandoffStatus,
  PageState,
  QaResult,
  QaSeverity,
  StageStatus,
  VerificationStatus,
} from "./enums";

/** A professional reasoning lens with responsibilities and a downstream recipient. */
export interface RoleDefinition {
  /** Stable machine key, e.g. "research_lead". */
  key: string;
  /** Display name, e.g. "Research Lead". */
  name: string;
  /** Short statement of the discipline this role owns. */
  purpose: string;
  /** How this role thinks about the problem. */
  reasoningLens: string;
  responsibilities: string[];
  ownedDecisions: string[];
  /** Deliverable specs this role is expected to produce. */
  outputs: DeliverableSpec[];
  completionStandards: string[];
  /** Keys of the role(s) this role hands off to. Empty for the terminal role. */
  nextRoles: string[];
  /** True for the linear website chain; false for attachable supporting roles. */
  core: boolean;
}

/** A deliverable the workflow expects, with a deterministic export destination. */
export interface DeliverableSpec {
  /** Machine key unique within a project, e.g. "engagement-brief". */
  type: string;
  title: string;
  /** Repo-relative path the exporter writes this deliverable to. */
  destination: string;
  /** Format used by the exporter/editor. */
  format: "markdown" | "yaml" | "json" | "csv";
  /** Whether this deliverable must be approved for its stage gate to pass. */
  requiredForGate: boolean;
}

/** One declarative gate check. Evaluated against a GateContext. */
export type GateCheck =
  | { kind: "field"; label: string; field: string }
  | { kind: "deliverable_approved"; label: string; deliverableType: string }
  | { kind: "min_evidence"; label: string; count: number }
  | { kind: "claims_classified"; label: string }
  | { kind: "no_open_blockers"; label: string }
  | { kind: "handoff_generated"; label: string; toRole: string }
  | { kind: "pages_have"; label: string; attribute: PageRequirement }
  | { kind: "min_pages_in_state"; label: string; state: PageState; count: number }
  | { kind: "custom"; label: string; id: string };

export type PageRequirement =
  | "purpose"
  | "audience"
  | "primary_cta"
  | "route"
  | "search_intent";

/** A stage in a workflow template: one active role and its completion gate. */
export interface StageDefinition {
  key: string;
  roleKey: string;
  name: string;
  objective: string;
  requiredInputs: string[];
  /** Structured questions the role workspace surfaces for the operator. */
  structuredFields: StructuredField[];
  deliverables: DeliverableSpec[];
  gate: { name: string; checks: GateCheck[] };
  nextRoles: string[];
}

export interface StructuredField {
  key: string;
  label: string;
  help?: string;
  kind: "text" | "longtext" | "list";
}

export interface WorkflowTemplate {
  key: string;
  name: string;
  description: string;
  stages: StageDefinition[];
}

/* ------------------------------------------------------------------ */
/* Persisted records                                                   */
/* ------------------------------------------------------------------ */

export interface Workspace {
  id: string;
  name: string;
  createdAt: string;
}

export interface Project {
  id: string;
  workspaceId: string;
  name: string;
  businessName: string;
  websiteUrl: string | null;
  projectType: string;
  engagementObjective: string;
  businessProblem: string;
  intendedOutcome: string;
  constraints: string;
  repositoryPath: string;
  workflowKey: string;
  currentStageKey: string;
  currentRoleKey: string;
  workflowStatus: "active" | "blocked" | "launched" | "archived";
  /** Free-form structured field answers keyed by `${stageKey}.${fieldKey}`. */
  fields: Record<string, string>;
  createdAt: string;
  updatedAt: string;
}

export interface StageRun {
  id: string;
  projectId: string;
  stageKey: string;
  status: StageStatus;
  startedAt: string | null;
  completedAt: string | null;
}

export interface EvidenceItem {
  id: string;
  projectId: string;
  title: string;
  evidenceType: EvidenceType;
  content: string;
  source: string;
  sourceUrl: string | null;
  localFileRef: string | null;
  capturedAt: string;
  reliability: EvidenceReliability;
  verification: VerificationStatus;
  serviceRelevance: string[];
  geographyRelevance: string[];
  tags: string[];
  createdAt: string;
}

export interface Claim {
  id: string;
  projectId: string;
  text: string;
  status: ClaimStatus;
  supportingEvidenceIds: string[];
  contradictingEvidenceIds: string[];
  permittedUsage: string;
  risk: "low" | "medium" | "high";
  owner: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface DecisionRevision {
  at: string;
  decision: string;
  rationale: string;
  by: string;
}

export interface Decision {
  id: string;
  projectId: string;
  question: string;
  decision: string;
  rationale: string;
  decidingRoleKey: string;
  supportingEvidenceIds: string[];
  assumptions: string[];
  downstreamImpact: string;
  approvalState: ApprovalState;
  revisions: DecisionRevision[];
  supersededByDecisionId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Deliverable {
  id: string;
  projectId: string;
  type: string;
  title: string;
  roleKey: string;
  status: DeliverableStatus;
  content: string;
  format: "markdown" | "yaml" | "json" | "csv";
  sourceInputIds: string[];
  version: number;
  approvalState: ApprovalState;
  destination: string;
  dependencies: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Page {
  id: string;
  projectId: string;
  name: string;
  route: string;
  pageType: string;
  targetAudience: string;
  primaryUserIntent: string;
  trafficSource: string;
  searchIntent: string;
  primaryCta: string;
  journeyRole: string;
  requiredEvidenceIds: string[];
  proofRequirements: string[];
  objectionsAddressed: string[];
  sectionSequence: string[];
  copyStatus: DeliverableStatus;
  designStatus: DeliverableStatus;
  buildStatus: DeliverableStatus;
  qaStatus: QaResult;
  dependencies: string[];
  state: PageState;
  approvalState: ApprovalState;
  createdAt: string;
  updatedAt: string;
}

export interface Handoff {
  id: string;
  projectId: string;
  fromRoleKey: string;
  toRoleKey: string;
  objective: string;
  requiredInputs: string[];
  completedInputs: string[];
  decisionsAlreadyMade: string[];
  openQuestions: string[];
  expectedOutputs: string[];
  completionCriteria: string[];
  status: HandoffStatus;
  acknowledgedAt: string | null;
  createdAt: string;
}

export interface QaCheck {
  id: string;
  projectId: string;
  category: string;
  description: string;
  result: QaResult;
  severity: QaSeverity;
  evidence: string;
  owner: string;
  resolution: string;
  pageId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ActivityRecord {
  id: string;
  projectId: string;
  kind: ActivityKind;
  summary: string;
  entityType: string;
  entityId: string | null;
  at: string;
}

/** Context assembled from persisted records for gate evaluation. */
export interface GateContext {
  project: Project;
  fields: Record<string, string>;
  deliverables: Deliverable[];
  evidence: EvidenceItem[];
  claims: Claim[];
  decisions: Decision[];
  pages: Page[];
  handoffs: Handoff[];
  qaChecks: QaCheck[];
}

export interface GateCheckResult {
  label: string;
  passed: boolean;
  detail: string;
}

export interface GateResult {
  stageKey: string;
  name: string;
  passed: boolean;
  checks: GateCheckResult[];
}
