/**
 * Canonical state vocabularies for Arc Layer.
 *
 * These are declared `as const` and exported both as value arrays (for zod /
 * runtime validation and UI iteration) and as derived string-literal types.
 */

export const DELIVERABLE_STATUSES = [
  "not_started",
  "collecting_inputs",
  "draft",
  "needs_review",
  "approved",
  "rejected",
  "blocked",
  "superseded",
  "complete",
] as const;
export type DeliverableStatus = (typeof DELIVERABLE_STATUSES)[number];

export const CLAIM_STATUSES = [
  "verified",
  "client_reported",
  "publicly_observed",
  "inferred",
  "unresolved",
  "contradicted",
  "prohibited",
] as const;
export type ClaimStatus = (typeof CLAIM_STATUSES)[number];

/** Claim statuses that must never be presented as an asserted fact on the site. */
export const UNSAFE_CLAIM_STATUSES: ReadonlySet<ClaimStatus> = new Set<ClaimStatus>([
  "unresolved",
  "contradicted",
  "prohibited",
]);

export const EVIDENCE_TYPES = [
  "note",
  "url",
  "pasted_text",
  "review_excerpt",
  "uploaded_file",
  "local_file",
  "screenshot",
  "image",
  "structured_fact",
  "analytics",
  "previous_deliverable",
] as const;
export type EvidenceType = (typeof EVIDENCE_TYPES)[number];

export const EVIDENCE_RELIABILITY = ["high", "medium", "low", "unknown"] as const;
export type EvidenceReliability = (typeof EVIDENCE_RELIABILITY)[number];

export const VERIFICATION_STATUS = ["verified", "unverified", "disputed"] as const;
export type VerificationStatus = (typeof VERIFICATION_STATUS)[number];

export const APPROVAL_STATES = [
  "pending",
  "approved",
  "rejected",
  "superseded",
] as const;
export type ApprovalState = (typeof APPROVAL_STATES)[number];

export const PAGE_STATES = [
  "proposed",
  "approved",
  "briefed",
  "copy_drafted",
  "copy_approved",
  "designed",
  "build_ready",
  "built",
  "qa_failed",
  "qa_passed",
  "published",
] as const;
export type PageState = (typeof PAGE_STATES)[number];

export const STAGE_STATUSES = [
  "not_started",
  "collecting_inputs",
  "in_progress",
  "blocked",
  "complete",
] as const;
export type StageStatus = (typeof STAGE_STATUSES)[number];

export const HANDOFF_STATUSES = [
  "draft",
  "sent",
  "acknowledged",
  "returned",
] as const;
export type HandoffStatus = (typeof HANDOFF_STATUSES)[number];

export const QA_SEVERITIES = ["blocker", "critical", "major", "minor", "info"] as const;
export type QaSeverity = (typeof QA_SEVERITIES)[number];

export const QA_RESULTS = ["pass", "fail", "not_run", "not_applicable"] as const;
export type QaResult = (typeof QA_RESULTS)[number];

export const ACTIVITY_KINDS = [
  "create",
  "edit",
  "approve",
  "reject",
  "status_change",
  "file_generation",
  "import",
  "export",
  "handoff",
  "agent_task",
  "launch_event",
] as const;
export type ActivityKind = (typeof ACTIVITY_KINDS)[number];
