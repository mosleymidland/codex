import { z } from "zod";
import {
  APPROVAL_STATES,
  CLAIM_STATUSES,
  DELIVERABLE_STATUSES,
  EVIDENCE_RELIABILITY,
  EVIDENCE_TYPES,
  PAGE_STATES,
  QA_RESULTS,
  QA_SEVERITIES,
  VERIFICATION_STATUS,
} from "./enums";

export const createProjectSchema = z.object({
  name: z.string().min(1, "Project name is required"),
  businessName: z.string().min(1, "Business name is required"),
  websiteUrl: z.string().url().optional().or(z.literal("")).transform((v) => v || null),
  projectType: z.string().min(1).default("website"),
  engagementObjective: z.string().default(""),
  businessProblem: z.string().default(""),
  intendedOutcome: z.string().default(""),
  constraints: z.string().default(""),
  repositoryPath: z.string().default(""),
  workflowKey: z.string().default("website-delivery"),
});
export type CreateProjectInput = z.infer<typeof createProjectSchema>;

export const createEvidenceSchema = z.object({
  title: z.string().min(1),
  evidenceType: z.enum(EVIDENCE_TYPES),
  content: z.string().default(""),
  source: z.string().default(""),
  sourceUrl: z.string().url().optional().or(z.literal("")).transform((v) => v || null),
  localFileRef: z.string().optional().transform((v) => v || null),
  reliability: z.enum(EVIDENCE_RELIABILITY).default("unknown"),
  verification: z.enum(VERIFICATION_STATUS).default("unverified"),
  serviceRelevance: z.array(z.string()).default([]),
  geographyRelevance: z.array(z.string()).default([]),
  tags: z.array(z.string()).default([]),
});
export type CreateEvidenceInput = z.infer<typeof createEvidenceSchema>;

export const createClaimSchema = z.object({
  text: z.string().min(1),
  status: z.enum(CLAIM_STATUSES).default("unresolved"),
  supportingEvidenceIds: z.array(z.string()).default([]),
  contradictingEvidenceIds: z.array(z.string()).default([]),
  permittedUsage: z.string().default(""),
  risk: z.enum(["low", "medium", "high"]).default("medium"),
  owner: z.string().default(""),
  notes: z.string().default(""),
});
export type CreateClaimInput = z.infer<typeof createClaimSchema>;

export const createDecisionSchema = z.object({
  question: z.string().min(1),
  decision: z.string().default(""),
  rationale: z.string().default(""),
  decidingRoleKey: z.string().min(1),
  supportingEvidenceIds: z.array(z.string()).default([]),
  assumptions: z.array(z.string()).default([]),
  downstreamImpact: z.string().default(""),
  approvalState: z.enum(APPROVAL_STATES).default("pending"),
});
export type CreateDecisionInput = z.infer<typeof createDecisionSchema>;

export const upsertDeliverableSchema = z.object({
  type: z.string().min(1),
  title: z.string().min(1),
  roleKey: z.string().min(1),
  status: z.enum(DELIVERABLE_STATUSES).default("draft"),
  content: z.string().default(""),
  format: z.enum(["markdown", "yaml", "json", "csv"]).default("markdown"),
  sourceInputIds: z.array(z.string()).default([]),
  approvalState: z.enum(APPROVAL_STATES).default("pending"),
  destination: z.string().min(1),
  dependencies: z.array(z.string()).default([]),
});
export type UpsertDeliverableInput = z.infer<typeof upsertDeliverableSchema>;

export const createPageSchema = z.object({
  name: z.string().min(1),
  route: z.string().min(1),
  pageType: z.string().default("standard"),
  targetAudience: z.string().default(""),
  primaryUserIntent: z.string().default(""),
  trafficSource: z.string().default(""),
  searchIntent: z.string().default(""),
  primaryCta: z.string().default(""),
  journeyRole: z.string().default(""),
  proofRequirements: z.array(z.string()).default([]),
  objectionsAddressed: z.array(z.string()).default([]),
  sectionSequence: z.array(z.string()).default([]),
  state: z.enum(PAGE_STATES).default("proposed"),
});
export type CreatePageInput = z.infer<typeof createPageSchema>;

export const createQaCheckSchema = z.object({
  category: z.string().min(1),
  description: z.string().min(1),
  result: z.enum(QA_RESULTS).default("not_run"),
  severity: z.enum(QA_SEVERITIES).default("major"),
  evidence: z.string().default(""),
  owner: z.string().default(""),
  resolution: z.string().default(""),
  pageId: z.string().optional().transform((v) => v || null),
});
export type CreateQaCheckInput = z.infer<typeof createQaCheckSchema>;

export const pageTransitionSchema = z.object({
  to: z.enum(PAGE_STATES),
});
