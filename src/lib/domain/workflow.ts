import type {
  DeliverableSpec,
  GateCheck,
  RoleDefinition,
  StageDefinition,
  StructuredField,
  WorkflowTemplate,
} from "./types";

/* Small builders to keep the template terse and consistent. ---------- */

function md(type: string, title: string, destination: string, requiredForGate = false): DeliverableSpec {
  return { type, title, destination, format: "markdown", requiredForGate };
}
function yaml(type: string, title: string, destination: string, requiredForGate = false): DeliverableSpec {
  return { type, title, destination, format: "yaml", requiredForGate };
}
function json(type: string, title: string, destination: string, requiredForGate = false): DeliverableSpec {
  return { type, title, destination, format: "json", requiredForGate };
}

function field(key: string, label: string, kind: StructuredField["kind"] = "longtext", help?: string): StructuredField {
  return { key, label, kind, help };
}

/* ------------------------------------------------------------------ */
/* Stages — one active role each, with an explicit completion gate.     */
/* ------------------------------------------------------------------ */

const STAGES: StageDefinition[] = [
  {
    key: "engagement",
    roleKey: "engagement_lead",
    name: "Engagement",
    objective: "Frame the business problem, scope, and success criteria before any research begins.",
    requiredInputs: ["Initial client conversation", "Business name and website URL"],
    structuredFields: [
      field("business_problem", "Business problem", "longtext", "What commercial problem is this website meant to solve?"),
      field("intended_outcome", "Intended outcome", "longtext", "What does success look like for the business?"),
      field("scope", "Scope", "longtext", "What is in and out of scope for this engagement?"),
      field("constraints", "Constraints", "longtext", "Budget, timeline, technical, or brand constraints."),
    ],
    deliverables: [
      md("engagement-brief", "Engagement Brief", "engagement/engagement-brief.md", true),
      md("scope", "Scope", "engagement/scope.md", true),
      md("success-criteria", "Success Criteria", "engagement/success-criteria.md", true),
    ],
    gate: {
      name: "Engagement Complete",
      checks: [
        { kind: "field", label: "Business problem defined", field: "engagement.business_problem" },
        { kind: "field", label: "Intended outcome defined", field: "engagement.intended_outcome" },
        { kind: "deliverable_approved", label: "Scope recorded", deliverableType: "scope" },
        { kind: "field", label: "Constraints recorded", field: "engagement.constraints" },
        { kind: "deliverable_approved", label: "Success criteria approved", deliverableType: "success-criteria" },
      ],
    },
    nextRoles: ["research_lead"],
  },
  {
    key: "research",
    roleKey: "research_lead",
    name: "Research",
    objective: "Turn scattered evidence into an organized, classified body of research.",
    requiredInputs: ["Reviews", "Existing site", "Competitor examples", "Client answers"],
    structuredFields: [
      field("customer_language", "Customer language notes", "longtext", "Verbatim phrases customers use."),
    ],
    deliverables: [
      md("business-profile", "Business Profile", "research/business-profile.md", true),
      md("evidence-pack", "Evidence Pack", "research/evidence-pack.md"),
      md("customer-language", "Customer Language Summary", "research/customer-language.md", true),
      json("review-themes", "Review Themes", "research/review-themes.json", true),
      md("competitor-map", "Competitor Map", "research/competitor-map.md", true),
      yaml("service-map", "Service Map", "research/service-map.yaml", true),
      yaml("geography-map", "Geography Map", "research/geography-map.yaml", true),
      md("open-questions", "Open Questions", "research/open-questions.md", true),
    ],
    gate: {
      name: "Research Complete",
      checks: [
        { kind: "deliverable_approved", label: "Core services mapped", deliverableType: "service-map" },
        { kind: "deliverable_approved", label: "Geography recorded", deliverableType: "geography-map" },
        { kind: "min_evidence", label: "Source material organized", count: 3 },
        { kind: "deliverable_approved", label: "Reviews analyzed", deliverableType: "review-themes" },
        { kind: "deliverable_approved", label: "Customer language captured", deliverableType: "customer-language" },
        { kind: "deliverable_approved", label: "Major competitors reviewed", deliverableType: "competitor-map" },
        { kind: "claims_classified", label: "Claims classified" },
        { kind: "deliverable_approved", label: "Open questions visible", deliverableType: "open-questions" },
        { kind: "handoff_generated", label: "Research → Strategy handoff generated", toRole: "strategy_lead" },
      ],
    },
    nextRoles: ["strategy_lead"],
  },
  {
    key: "strategy",
    roleKey: "strategy_lead",
    name: "Strategy",
    objective: "Diagnose the commercial bottleneck and define the website's business role.",
    requiredInputs: ["business-profile.md", "evidence-pack.md", "claims-register.csv"],
    structuredFields: [
      field("conversion_objective", "Primary conversion objective", "text"),
      field("target_audience", "Primary target audience", "text"),
    ],
    deliverables: [
      md("diagnosis", "Commercial Diagnosis", "strategy/diagnosis.md", true),
      yaml("strategic-priorities", "Strategic Priorities", "strategy/strategic-priorities.yaml", true),
      md("conversion-strategy", "Conversion Strategy", "strategy/conversion-strategy.md", true),
      md("success-metrics", "Success Metrics", "strategy/success-metrics.md", true),
    ],
    gate: {
      name: "Strategy Complete",
      checks: [
        { kind: "deliverable_approved", label: "Primary commercial bottleneck identified", deliverableType: "diagnosis" },
        { kind: "deliverable_approved", label: "Website role defined", deliverableType: "conversion-strategy" },
        { kind: "field", label: "Conversion objective approved", field: "strategy.conversion_objective" },
        { kind: "field", label: "Target audience approved", field: "strategy.target_audience" },
        { kind: "deliverable_approved", label: "Strategic priorities approved", deliverableType: "strategic-priorities" },
        { kind: "deliverable_approved", label: "Success metrics defined", deliverableType: "success-metrics" },
      ],
    },
    nextRoles: ["positioning_lead"],
  },
  {
    key: "positioning",
    roleKey: "positioning_lead",
    name: "Positioning",
    objective: "Define audience, differentiation, value proposition, and message boundaries.",
    requiredInputs: ["diagnosis.md", "conversion-strategy.md"],
    structuredFields: [],
    deliverables: [
      md("positioning", "Positioning", "positioning/positioning.md", true),
      md("audience-model", "Audience Model", "positioning/audience-model.md", true),
      md("message-hierarchy", "Message Hierarchy", "positioning/message-hierarchy.md", true),
      md("proof-pillars", "Proof Pillars", "positioning/proof-pillars.md", true),
      md("prohibited-claims", "Prohibited Claims", "positioning/prohibited-claims.md", true),
    ],
    gate: {
      name: "Positioning Complete",
      checks: [
        { kind: "deliverable_approved", label: "Audience model approved", deliverableType: "audience-model" },
        { kind: "deliverable_approved", label: "Differentiation & value proposition approved", deliverableType: "positioning" },
        { kind: "deliverable_approved", label: "Message hierarchy approved", deliverableType: "message-hierarchy" },
        { kind: "deliverable_approved", label: "Proof pillars identified", deliverableType: "proof-pillars" },
        { kind: "deliverable_approved", label: "Prohibited claims recorded", deliverableType: "prohibited-claims" },
      ],
    },
    nextRoles: ["offer_architect"],
  },
  {
    key: "offer",
    roleKey: "offer_architect",
    name: "Offer",
    objective: "Package services, define the primary offer, and shape the CTA commitment.",
    requiredInputs: ["positioning.md", "proof-pillars.md"],
    structuredFields: [],
    deliverables: [
      md("offer-architecture", "Offer Architecture", "offer/offer-architecture.md", true),
      yaml("service-packages", "Service Packages", "offer/service-packages.yaml", true),
      md("objections", "Objections", "offer/objections.md", true),
      md("cta-strategy", "CTA Strategy", "offer/cta-strategy.md", true),
    ],
    gate: {
      name: "Offer Complete",
      checks: [
        { kind: "deliverable_approved", label: "Service hierarchy defined", deliverableType: "offer-architecture" },
        { kind: "deliverable_approved", label: "Inclusions and exclusions clear", deliverableType: "service-packages" },
        { kind: "deliverable_approved", label: "CTA strategy approved", deliverableType: "cta-strategy" },
        { kind: "deliverable_approved", label: "Objections recorded", deliverableType: "objections" },
      ],
    },
    nextRoles: ["information_architect"],
  },
  {
    key: "architecture",
    roleKey: "information_architect",
    name: "Information Architecture",
    objective: "Define the sitemap, navigation, and a purpose for every page.",
    requiredInputs: ["offer-architecture.md", "positioning.md"],
    structuredFields: [],
    deliverables: [
      yaml("sitemap", "Sitemap", "architecture/sitemap.yaml", true),
      yaml("navigation", "Navigation", "architecture/navigation.yaml", true),
      md("page-inventory", "Page Inventory", "architecture/page-inventory.md", true),
    ],
    gate: {
      name: "Architecture Complete",
      checks: [
        { kind: "deliverable_approved", label: "Sitemap approved", deliverableType: "sitemap" },
        { kind: "deliverable_approved", label: "Navigation approved", deliverableType: "navigation" },
        { kind: "pages_have", label: "Every page has a purpose", attribute: "purpose" },
        { kind: "pages_have", label: "Every page has a target audience", attribute: "audience" },
        { kind: "pages_have", label: "Every page has a primary action", attribute: "primary_cta" },
        { kind: "pages_have", label: "Every page has a route", attribute: "route" },
      ],
    },
    nextRoles: ["ux_lead"],
  },
  {
    key: "ux",
    roleKey: "ux_lead",
    name: "UX",
    objective: "Define section flows, forms, CTA placement, and responsive behavior.",
    requiredInputs: ["sitemap.yaml", "page-inventory.md"],
    structuredFields: [],
    deliverables: [
      md("site-flow", "Site Flow", "ux/site-flow.md", true),
      md("forms", "Forms", "ux/forms.md", true),
      md("responsive-requirements", "Responsive Requirements", "ux/responsive-requirements.md", true),
      md("ux-acceptance-criteria", "UX Acceptance Criteria", "ux/acceptance-criteria.md", true),
    ],
    gate: {
      name: "UX Complete",
      checks: [
        { kind: "deliverable_approved", label: "Section flows defined", deliverableType: "site-flow" },
        { kind: "deliverable_approved", label: "Forms specified", deliverableType: "forms" },
        { kind: "deliverable_approved", label: "Mobile behavior defined", deliverableType: "responsive-requirements" },
        { kind: "deliverable_approved", label: "UX acceptance criteria approved", deliverableType: "ux-acceptance-criteria" },
      ],
    },
    nextRoles: ["copy_lead", "creative_director"],
  },
  {
    key: "copy",
    roleKey: "copy_lead",
    name: "Copy",
    objective: "Write approved, claim-safe page copy and metadata.",
    requiredInputs: ["page-inventory.md", "proof-pillars.md", "prohibited-claims.md"],
    structuredFields: [],
    deliverables: [
      md("copy-deck", "Copy Deck", "copy/copy-deck.md", true),
      yaml("metadata", "Metadata", "copy/metadata.yaml", true),
      md("cta-library", "CTA Library", "copy/cta-library.md"),
      md("claim-sources", "Claim Sources", "copy/claim-sources.md", true),
    ],
    gate: {
      name: "Copy Complete",
      checks: [
        { kind: "custom", label: "All required pages have approved copy", id: "all_pages_copy_approved" },
        { kind: "deliverable_approved", label: "Copy deck approved", deliverableType: "copy-deck" },
        { kind: "deliverable_approved", label: "Metadata exists", deliverableType: "metadata" },
        { kind: "custom", label: "No prohibited claims used as fact", id: "no_prohibited_claims_used" },
        { kind: "deliverable_approved", label: "Claim-source map recorded", deliverableType: "claim-sources" },
      ],
    },
    nextRoles: ["creative_director"],
  },
  {
    key: "creative",
    roleKey: "creative_director",
    name: "Creative Direction",
    objective: "Set the visual concept, tone, and asset strategy.",
    requiredInputs: ["positioning.md", "copy-deck.md"],
    structuredFields: [],
    deliverables: [
      md("creative-direction", "Creative Direction", "creative/creative-direction.md", true),
      md("imagery-plan", "Imagery Plan", "creative/imagery-plan.md", true),
      md("asset-requirements", "Asset Requirements", "creative/asset-requirements.md", true),
      md("visual-references", "Visual References", "creative/visual-references.md"),
    ],
    gate: {
      name: "Creative Complete",
      checks: [
        { kind: "deliverable_approved", label: "Creative direction approved", deliverableType: "creative-direction" },
        { kind: "deliverable_approved", label: "Imagery requirements known", deliverableType: "imagery-plan" },
        { kind: "deliverable_approved", label: "Asset requirements known", deliverableType: "asset-requirements" },
      ],
    },
    nextRoles: ["design_systems_lead"],
  },
  {
    key: "design_system",
    roleKey: "design_systems_lead",
    name: "Design System",
    objective: "Define tokens, components, responsive rules, and accessibility requirements.",
    requiredInputs: ["creative-direction.md"],
    structuredFields: [],
    deliverables: [
      md("design-foundations", "Design Foundations", "design-system/foundations.md", true),
      json("design-tokens", "Design Tokens", "design-system/tokens.json", true),
      md("component-inventory", "Component Inventory", "design-system/components.md", true),
      md("responsive-rules", "Responsive Rules", "design-system/responsive-rules.md", true),
      md("accessibility", "Accessibility Requirements", "design-system/accessibility.md", true),
    ],
    gate: {
      name: "Design Complete",
      checks: [
        { kind: "deliverable_approved", label: "Design system approved", deliverableType: "design-foundations" },
        { kind: "deliverable_approved", label: "Tokens defined", deliverableType: "design-tokens" },
        { kind: "deliverable_approved", label: "Components defined", deliverableType: "component-inventory" },
        { kind: "deliverable_approved", label: "Accessibility requirements defined", deliverableType: "accessibility" },
      ],
    },
    nextRoles: ["technical_lead"],
  },
  {
    key: "technical",
    roleKey: "technical_lead",
    name: "Technical Specification",
    objective: "Produce the implementation spec and generate build-agent task packets.",
    requiredInputs: ["sitemap.yaml", "copy-deck.md", "design-system/foundations.md"],
    structuredFields: [],
    deliverables: [
      md("technical-spec", "Technical Specification", "technical/technical-spec.md", true),
      yaml("route-map", "Route Map", "technical/route-map.yaml", true),
      md("component-plan", "Component Plan", "technical/component-plan.md", true),
      md("content-schema", "Content Schema", "technical/content-schema.md", true),
      md("integrations", "Integrations", "technical/integrations.md"),
      md("implementation-plan", "Implementation Plan", "technical/implementation-plan.md", true),
    ],
    gate: {
      name: "Build Ready",
      checks: [
        { kind: "deliverable_approved", label: "Sitemap approved", deliverableType: "sitemap" },
        { kind: "deliverable_approved", label: "Copy approved", deliverableType: "copy-deck" },
        { kind: "deliverable_approved", label: "Creative direction approved", deliverableType: "creative-direction" },
        { kind: "deliverable_approved", label: "Design system approved", deliverableType: "design-foundations" },
        { kind: "deliverable_approved", label: "Technical specification approved", deliverableType: "technical-spec" },
        { kind: "deliverable_approved", label: "Implementation plan approved", deliverableType: "implementation-plan" },
        { kind: "custom", label: "Implementation packet generated", id: "build_task_packet_exists" },
      ],
    },
    nextRoles: ["frontend_developer"],
  },
  {
    key: "build",
    roleKey: "frontend_developer",
    name: "Build",
    objective: "Implement pages and components; track build status per page.",
    requiredInputs: ["technical-spec.md", "route-map.yaml", "tasks/build-site.md"],
    structuredFields: [],
    deliverables: [
      md("implementation-notes", "Implementation Notes", "technical/implementation-notes.md"),
      md("component-documentation", "Component Documentation", "technical/component-documentation.md"),
    ],
    gate: {
      name: "Build Complete",
      checks: [
        { kind: "custom", label: "Every page reached a built state", id: "all_pages_built" },
      ],
    },
    nextRoles: ["analytics_lead", "qa_lead"],
  },
  {
    key: "analytics",
    roleKey: "analytics_lead",
    name: "Analytics",
    objective: "Define the measurement plan, event taxonomy, and tracking map.",
    requiredInputs: ["conversion-strategy.md", "forms.md"],
    structuredFields: [],
    deliverables: [
      md("measurement-plan", "Measurement Plan", "analytics/measurement-plan.md", true),
      md("tracking-map", "Tracking Map", "analytics/tracking-map.md", true),
      md("reporting-definitions", "Reporting Definitions", "analytics/reporting-definitions.md"),
    ],
    gate: {
      name: "Analytics Complete",
      checks: [
        { kind: "deliverable_approved", label: "Measurement plan approved", deliverableType: "measurement-plan" },
        { kind: "deliverable_approved", label: "Tracking map defined", deliverableType: "tracking-map" },
      ],
    },
    nextRoles: ["qa_lead"],
  },
  {
    key: "qa",
    roleKey: "qa_lead",
    name: "QA",
    objective: "Test across content, design, responsive, functional, SEO, and claim compliance.",
    requiredInputs: ["The built site", "copy-deck.md", "prohibited-claims.md"],
    structuredFields: [],
    deliverables: [
      md("qa-plan", "QA Plan", "qa/qa-plan.md"),
      md("qa-report", "QA Report", "qa/qa-report.md", true),
    ],
    gate: {
      name: "QA Complete",
      checks: [
        { kind: "custom", label: "No unresolved blocker or critical defects", id: "no_open_critical_qa" },
        { kind: "custom", label: "Responsive QA passes", id: "qa_category_responsive_pass" },
        { kind: "custom", label: "Functional QA passes", id: "qa_category_functional_pass" },
        { kind: "custom", label: "SEO QA passes", id: "qa_category_seo_pass" },
        { kind: "custom", label: "Claim compliance passes", id: "qa_category_claim_pass" },
        { kind: "deliverable_approved", label: "QA report approved", deliverableType: "qa-report" },
      ],
    },
    nextRoles: ["launch_lead"],
  },
  {
    key: "launch",
    roleKey: "launch_lead",
    name: "Launch",
    objective: "Configure production, confirm readiness, and record the launch.",
    requiredInputs: ["qa-report.md", "Production environment access"],
    structuredFields: [
      field("production_url", "Production URL / deployment target", "text"),
      field("rollback_plan", "Rollback plan", "longtext"),
    ],
    deliverables: [
      md("launch-checklist", "Launch Checklist", "launch/launch-checklist.md", true),
      md("production-config", "Production Config", "launch/production-config.md", true),
      md("launch-record", "Launch Record", "launch/launch-record.md"),
      md("post-launch-watchlist", "Post-launch Watchlist", "launch/post-launch-watchlist.md"),
    ],
    gate: {
      name: "Launch Ready",
      checks: [
        { kind: "field", label: "Domain / deployment URL confirmed", field: "launch.production_url" },
        { kind: "field", label: "Rollback plan recorded", field: "launch.rollback_plan" },
        { kind: "deliverable_approved", label: "Production environment configured", deliverableType: "production-config" },
        { kind: "deliverable_approved", label: "Launch checklist approved", deliverableType: "launch-checklist" },
        { kind: "custom", label: "Operator approval recorded", id: "operator_launch_approval" },
      ],
    },
    nextRoles: [],
  },
];

export const WEBSITE_WORKFLOW: WorkflowTemplate = {
  key: "website-delivery",
  name: "Website Delivery",
  description:
    "Convert scattered evidence into a fully specified, built, tested and shipped website.",
  stages: STAGES,
};

/* ------------------------------------------------------------------ */
/* Roles — descriptive metadata layered onto the stage chain.          */
/* ------------------------------------------------------------------ */

interface RoleMeta {
  key: string;
  name: string;
  purpose: string;
  reasoningLens: string;
  responsibilities: string[];
  ownedDecisions: string[];
  completionStandards: string[];
}

const CORE_ROLE_META: RoleMeta[] = [
  {
    key: "engagement_lead",
    name: "Principal / Engagement Lead",
    purpose: "Own project purpose, scope, and strategic arbitration.",
    reasoningLens: "What business problem must this website solve, and how will we know it worked?",
    responsibilities: ["Project purpose", "Business problem", "Scope", "Constraints", "Success criteria", "Strategic arbitration"],
    ownedDecisions: ["Scope boundaries", "Definition of success", "Constraint tradeoffs"],
    completionStandards: ["Problem, outcome, scope, constraints and success criteria are explicit and approved."],
  },
  {
    key: "research_lead",
    name: "Research Lead",
    purpose: "Organize evidence and classify every claim.",
    reasoningLens: "What do we actually know, how do we know it, and how reliable is it?",
    responsibilities: ["Business discovery", "Review analysis", "Customer language", "Competitor research", "Service & geography mapping", "Claims verification"],
    ownedDecisions: ["Evidence reliability", "Claim classification", "Which sources are trustworthy"],
    completionStandards: ["Services and geography mapped, claims classified, open questions visible, handoff generated."],
  },
  {
    key: "strategy_lead",
    name: "Strategy Lead",
    purpose: "Diagnose the commercial bottleneck and the website's role.",
    reasoningLens: "Where is the business losing customers, and what must the site change?",
    responsibilities: ["Commercial diagnosis", "Bottleneck identification", "Conversion objective", "Measurement logic"],
    ownedDecisions: ["Primary bottleneck", "Website conversion objective", "Strategic priorities"],
    completionStandards: ["Bottleneck and website role are stated and evidence-supported."],
  },
  {
    key: "positioning_lead",
    name: "Positioning Lead",
    purpose: "Define audience, differentiation, and message boundaries.",
    reasoningLens: "Who is this for, why choose us, and what may we not claim?",
    responsibilities: ["Audience definition", "Differentiation", "Value proposition", "Proof hierarchy", "Message boundaries"],
    ownedDecisions: ["Value proposition", "Proof pillars", "Prohibited claims"],
    completionStandards: ["Audience, differentiation, value proposition, proof and prohibited claims are approved."],
  },
  {
    key: "offer_architect",
    name: "Offer Architect",
    purpose: "Package services and shape the CTA commitment.",
    reasoningLens: "What exactly are we asking the visitor to do, and what do they get?",
    responsibilities: ["Service packaging", "Service hierarchy", "Risk reversal", "CTA commitment", "Objections"],
    ownedDecisions: ["Primary offer", "CTA strategy", "Inclusions and exclusions"],
    completionStandards: ["Service hierarchy, primary offer, CTA strategy and objections are defined."],
  },
  {
    key: "information_architect",
    name: "Information Architect",
    purpose: "Define the sitemap and a purpose for every page.",
    reasoningLens: "What pages exist, why, and how do they relate?",
    responsibilities: ["Sitemap", "Navigation", "Page inventory", "Content hierarchy", "Internal linking"],
    ownedDecisions: ["Page inventory", "Navigation model", "Page purposes"],
    completionStandards: ["Sitemap and navigation approved; every page has purpose, audience and action."],
  },
  {
    key: "ux_lead",
    name: "UX Lead",
    purpose: "Define the journey, flows, forms and responsive behavior.",
    reasoningLens: "How does a visitor move toward the conversion action?",
    responsibilities: ["Customer journey", "Section sequencing", "Forms", "CTA placement", "Responsive behavior", "Usability criteria"],
    ownedDecisions: ["Section flows", "Form requirements", "UX acceptance criteria"],
    completionStandards: ["Flows, forms, CTA placement, and responsive behavior are specified and approved."],
  },
  {
    key: "copy_lead",
    name: "Copy Lead",
    purpose: "Write approved, claim-safe copy and metadata.",
    reasoningLens: "What words move this visitor, and are they factually safe?",
    responsibilities: ["Page copy", "Headlines", "CTAs", "Objection handling", "Metadata", "Claim safety"],
    ownedDecisions: ["Copy voice", "Claim usage", "Metadata"],
    completionStandards: ["All required pages have approved copy; no prohibited claims used as fact."],
  },
  {
    key: "creative_director",
    name: "Creative Director",
    purpose: "Set the visual concept and asset strategy.",
    reasoningLens: "What should this feel like, and what must we show?",
    responsibilities: ["Visual concept", "Emotional tone", "Imagery", "Composition", "Asset strategy"],
    ownedDecisions: ["Creative direction", "Imagery plan", "Asset requirements"],
    completionStandards: ["Creative direction, imagery, and asset requirements are approved."],
  },
  {
    key: "design_systems_lead",
    name: "Design Systems Lead",
    purpose: "Define tokens, components, and accessibility rules.",
    reasoningLens: "What reusable system makes this buildable and accessible?",
    responsibilities: ["Typography", "Color", "Spacing", "Components", "States", "Accessibility"],
    ownedDecisions: ["Design tokens", "Component inventory", "Accessibility requirements"],
    completionStandards: ["Design system, tokens, components, and accessibility are approved."],
  },
  {
    key: "technical_lead",
    name: "Technical Lead",
    purpose: "Produce the implementation spec and agent task packets.",
    reasoningLens: "How is this built, in what order, and how do we validate it?",
    responsibilities: ["Implementation architecture", "Route structure", "Content schemas", "Integrations", "Sequencing", "Validation"],
    ownedDecisions: ["Route map", "Component plan", "Content schema", "Implementation sequence"],
    completionStandards: ["Technical spec approved and a build-agent task packet exists."],
  },
  {
    key: "frontend_developer",
    name: "Frontend Developer",
    purpose: "Implement pages, components, and interactions.",
    reasoningLens: "Does the built site match the spec, copy, and design system?",
    responsibilities: ["Pages", "Components", "Responsive implementation", "Accessibility implementation", "Code quality"],
    ownedDecisions: ["Component implementation", "Interaction detail"],
    completionStandards: ["Every page reaches a built state; defects are recorded honestly."],
  },
  {
    key: "analytics_lead",
    name: "Analytics Lead",
    purpose: "Define and validate measurement.",
    reasoningLens: "What must we measure to know the site is converting?",
    responsibilities: ["Event taxonomy", "Conversion tracking", "Form tracking", "Dashboard definitions"],
    ownedDecisions: ["Event taxonomy", "Conversion definitions"],
    completionStandards: ["Measurement plan approved and tracking map defined."],
  },
  {
    key: "qa_lead",
    name: "QA Lead",
    purpose: "Test the work and recommend release.",
    reasoningLens: "What would stop this site from shipping safely?",
    responsibilities: ["Content QA", "Responsive QA", "Functional QA", "SEO QA", "Claim compliance", "Release recommendation"],
    ownedDecisions: ["Pass/fail per category", "Release recommendation"],
    completionStandards: ["Critical categories pass and no blocker/critical defects remain open."],
  },
  {
    key: "launch_lead",
    name: "Launch Lead",
    purpose: "Configure production and record the launch.",
    reasoningLens: "Is production configured, safe, and reversible?",
    responsibilities: ["Deployment", "DNS & redirects", "Analytics activation", "Rollback plan", "Post-launch monitoring"],
    ownedDecisions: ["Go / no-go", "Redirect map", "Rollback plan"],
    completionStandards: ["Production configured, operator approval recorded, checklist approved."],
  },
];

export const SUPPORTING_ROLES: RoleDefinition[] = (
  [
    ["seo_lead", "SEO Lead", "Own technical and content SEO across the project."],
    ["client_account_lead", "Client / Account Lead", "Own the client relationship and approvals."],
    ["media_producer", "Media Producer", "Produce photography, video, and proof media."],
    ["integrations_engineer", "Integrations Engineer", "Own forms, CRM, and third-party integrations."],
    ["automation_architect", "Automation Architect", "Design downstream automations and handoffs."],
    ["security_devops_lead", "Security / DevOps Lead", "Own hosting, security, and deployment safety."],
    ["finance_commercial_lead", "Finance / Commercial Lead", "Own pricing logic and commercial terms."],
  ] as const
).map(([key, name, purpose]) => ({
  key,
  name,
  purpose,
  reasoningLens: purpose,
  responsibilities: [],
  ownedDecisions: [],
  outputs: [],
  completionStandards: [],
  nextRoles: [],
  core: false,
}));

/** Fully-assembled core role definitions, with outputs derived from stages. */
export const CORE_ROLES: RoleDefinition[] = CORE_ROLE_META.map((meta) => {
  const stage = STAGES.find((s) => s.roleKey === meta.key);
  return {
    ...meta,
    outputs: stage?.deliverables ?? [],
    nextRoles: stage?.nextRoles ?? [],
    core: true,
  };
});

export const ALL_ROLES: RoleDefinition[] = [...CORE_ROLES, ...SUPPORTING_ROLES];

const ROLE_BY_KEY = new Map(ALL_ROLES.map((r) => [r.key, r]));
export function getRole(key: string): RoleDefinition | undefined {
  return ROLE_BY_KEY.get(key);
}

const STAGE_BY_KEY = new Map(STAGES.map((s) => [s.key, s]));
export function getStage(key: string): StageDefinition | undefined {
  return STAGE_BY_KEY.get(key);
}

export function firstStageKey(): string {
  return STAGES[0]!.key;
}

/** Ordered stage keys, useful for progress and next-stage navigation. */
export const STAGE_ORDER: string[] = STAGES.map((s) => s.key);

export function nextStageKey(current: string): string | null {
  const idx = STAGE_ORDER.indexOf(current);
  if (idx < 0 || idx >= STAGE_ORDER.length - 1) return null;
  return STAGE_ORDER[idx + 1]!;
}

/** All deliverable specs across the workflow, indexed by type. */
export const DELIVERABLE_SPECS: Map<string, DeliverableSpec> = new Map(
  STAGES.flatMap((s) => s.deliverables).map((d) => [d.type, d]),
);

/** Re-export for callers that need the flat gate-check union type. */
export type { GateCheck };
