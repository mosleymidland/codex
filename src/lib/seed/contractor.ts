import type { Db } from "../db/index";
import { getDb } from "../db/index";
import {
  advanceStage,
  createClaim,
  createDecision,
  createEvidence,
  createPage,
  createProject,
  createQaCheck,
  getPage,
  insertHandoff,
  setDecisionApproval,
  setPageState,
  setProjectField,
  savePage,
  upsertDeliverable,
  buildGateContext,
} from "../db/repositories";
import { getStage, WEBSITE_WORKFLOW } from "../domain/workflow";
import { draftToHandoff, generateHandoffDraft } from "../domain/handoff";
import { generateAgentTaskPacket, agentTaskToMarkdown } from "../domain/agentTask";
import type { Deliverable, Page } from "../domain/types";
import { stringify as yamlStringify } from "yaml";

/** Approve-in-one-step helper for seeded deliverables. */
function deliverable(
  db: Db,
  projectId: string,
  type: string,
  content: string,
  approved = true,
): Deliverable {
  const found = findSpec(type);
  return upsertDeliverable(
    projectId,
    {
      type,
      title: found.title,
      roleKey: found.roleKey,
      status: approved ? "approved" : "draft",
      content,
      format: found.format,
      sourceInputIds: [],
      approvalState: approved ? "approved" : "pending",
      destination: found.destination,
      dependencies: [],
    },
    db,
  );
}

function findSpec(type: string): { title: string; destination: string; format: Deliverable["format"]; roleKey: string } {
  for (const stage of WEBSITE_WORKFLOW.stages) {
    const d = stage.deliverables.find((x) => x.type === type);
    if (d) return { title: d.title, destination: d.destination, format: d.format, roleKey: stage.roleKey };
  }
  throw new Error(`No deliverable spec for type: ${type}`);
}

const SERVICE_AREAS = ["Midland", "Bay City", "Saginaw", "Auburn", "Sanford"];
const SERVICES = ["Furnace repair", "AC installation", "Heat pump service", "Emergency HVAC", "Maintenance plans"];

/**
 * Seed a complete, launch-ready demonstration project for a fictional
 * home-service HVAC contractor. Idempotent per-call in the sense that it always
 * creates a fresh project; callers that want a clean DB should reset first.
 */
export function seedContractorProject(db: Db = getDb()): string {
  const project = createProject(
    {
      name: "Rivertown Heating & Air — Website",
      businessName: "Rivertown Heating & Air",
      websiteUrl: "https://rivertownheatingair.example.com",
      projectType: "website",
      engagementObjective:
        "Replace an outdated one-page site with a conversion-focused website that books more repair and installation jobs across the Great Lakes Bay region.",
      businessProblem:
        "Rivertown gets strong word-of-mouth but its current website does not communicate reliability or make it easy to request emergency service, so it loses jobs to larger competitors that rank and convert better.",
      intendedOutcome:
        "More qualified service requests (calls + form submissions) from Midland, Bay City, and Saginaw, with a site that credibly signals fast, reliable, licensed service.",
      constraints:
        "Owner-operated; no in-house dev. Must be maintainable by a coding agent. No unverified licensing or warranty claims. Launch within 6 weeks.",
      repositoryPath: "",
      workflowKey: "website-delivery",
    },
    db,
  );
  const pid = project.id;

  /* -- Engagement fields ------------------------------------------- */
  setProjectField(pid, "engagement.business_problem", project.businessProblem, db);
  setProjectField(pid, "engagement.intended_outcome", project.intendedOutcome, db);
  setProjectField(pid, "engagement.scope", "Marketing website: home, services, service pages, service areas, about, reviews, contact. Excludes CRM and booking software integration beyond a contact form.", db);
  setProjectField(pid, "engagement.constraints", project.constraints, db);

  /* -- Evidence ---------------------------------------------------- */
  const rev1 = createEvidence(pid, {
    title: "Google review — emergency furnace repair",
    evidenceType: "review_excerpt",
    content: "\"Our furnace died at 11pm in January. Rivertown had a tech at our house within the hour and had heat back on before midnight. Lifesavers.\"",
    source: "Google Business Profile",
    sourceUrl: "https://maps.example.com/rivertown",
    localFileRef: null,
    reliability: "high",
    verification: "verified",
    serviceRelevance: ["Emergency HVAC", "Furnace repair"],
    geographyRelevance: ["Midland"],
    tags: ["reliability", "speed", "emergency"],
  }, db);
  const rev2 = createEvidence(pid, {
    title: "Google review — honest pricing",
    evidenceType: "review_excerpt",
    content: "\"Two other companies told me I needed a whole new system. Rivertown fixed a $180 part and it's run fine for two years. Honest people.\"",
    source: "Google Business Profile",
    sourceUrl: "https://maps.example.com/rivertown",
    localFileRef: null,
    reliability: "high",
    verification: "verified",
    serviceRelevance: ["Furnace repair"],
    geographyRelevance: ["Bay City"],
    tags: ["honesty", "trust", "pricing"],
  }, db);
  const ownerCall = createEvidence(pid, {
    title: "Owner intake call notes",
    evidenceType: "note",
    content: "Owner (Dave) says ~70% of revenue is repair, 30% installs. Wants more installs. Team of 5 techs. Averages 45-min response in-season. Licensed & insured. Been operating 12 years.",
    source: "Client intake call",
    sourceUrl: null,
    localFileRef: null,
    reliability: "medium",
    verification: "unverified",
    serviceRelevance: SERVICES,
    geographyRelevance: SERVICE_AREAS,
    tags: ["business-model", "goals"],
  }, db);
  const competitor = createEvidence(pid, {
    title: "Competitor site — Great Lakes Comfort",
    evidenceType: "url",
    content: "Competitor ranks #1 for 'furnace repair midland mi'. Strong on financing offers and 24/7 messaging. Weak on real photos and specific technician bios.",
    source: "Public web",
    sourceUrl: "https://greatlakescomfort.example.com",
    localFileRef: null,
    reliability: "medium",
    verification: "unverified",
    serviceRelevance: ["Furnace repair", "AC installation"],
    geographyRelevance: ["Midland"],
    tags: ["competitor"],
  }, db);
  const oldSite = createEvidence(pid, {
    title: "Existing site screenshot",
    evidenceType: "screenshot",
    content: "Single page, no service pages, phone number only in footer, no reviews shown, not mobile-friendly.",
    source: "Current website",
    sourceUrl: "https://rivertownheatingair.example.com",
    localFileRef: "research/screenshots/old-home.png",
    reliability: "high",
    verification: "verified",
    serviceRelevance: [],
    geographyRelevance: [],
    tags: ["baseline"],
  }, db);

  /* -- Claims (mix of statuses) ------------------------------------ */
  createClaim(pid, {
    text: "Average emergency response time is about 45 minutes in-season.",
    status: "client_reported",
    supportingEvidenceIds: [ownerCall.id, rev1.id],
    contradictingEvidenceIds: [],
    permittedUsage: "May reference as 'fast response' on site; do not state exact minutes without dispatch data.",
    risk: "medium",
    owner: "research_lead",
    notes: "Corroborated by one review; not independently measured.",
  }, db);
  createClaim(pid, {
    text: "Licensed and insured HVAC contractor.",
    status: "unresolved",
    supportingEvidenceIds: [ownerCall.id],
    contradictingEvidenceIds: [],
    permittedUsage: "Do NOT publish until license number is verified.",
    risk: "high",
    owner: "research_lead",
    notes: "Need license number + insurance certificate before publishing.",
  }, db);
  createClaim(pid, {
    text: "12 years in business serving the Great Lakes Bay region.",
    status: "client_reported",
    supportingEvidenceIds: [ownerCall.id],
    contradictingEvidenceIds: [],
    permittedUsage: "OK to use as 'over a decade of local service'.",
    risk: "low",
    owner: "research_lead",
    notes: "",
  }, db);
  createClaim(pid, {
    text: "Cheapest HVAC service in the region.",
    status: "prohibited",
    supportingEvidenceIds: [],
    contradictingEvidenceIds: [rev2.id],
    permittedUsage: "Never use price-leadership claims; positioning is honesty, not cheapness.",
    risk: "high",
    owner: "positioning_lead",
    notes: "Reviews praise honesty, not low price. Avoid a race to the bottom.",
  }, db);
  createClaim(pid, {
    text: "Homeowners value honest diagnosis over the lowest price.",
    status: "inferred",
    supportingEvidenceIds: [rev2.id],
    contradictingEvidenceIds: [],
    permittedUsage: "Use as a positioning theme, not a factual guarantee.",
    risk: "low",
    owner: "strategy_lead",
    notes: "Strategic inference from review themes.",
  }, db);

  /* -- Decisions --------------------------------------------------- */
  const d1 = createDecision(pid, {
    question: "What is the strongest proof theme for this business?",
    decision: "Reliability and honest diagnosis, not craftsmanship or price.",
    rationale: "Review themes cluster on fast emergency response and honest, minimal-fix pricing.",
    decidingRoleKey: "research_lead",
    supportingEvidenceIds: [rev1.id, rev2.id],
    assumptions: ["Reviews are representative of typical experience."],
    downstreamImpact: "Positioning, copy, and proof pillars lead with reliability + honesty.",
    approvalState: "pending",
  }, db);
  setDecisionApproval(d1.id, "approved", db);
  const d2 = createDecision(pid, {
    question: "What is the primary conversion action?",
    decision: "Request service (call or form) — with a secondary path to book a maintenance plan.",
    rationale:
      "70% of revenue is repair; the site must capture urgent demand fast. The old site buried the phone number and the leading competitor wins on a clear 24/7 path.",
    decidingRoleKey: "strategy_lead",
    supportingEvidenceIds: [ownerCall.id, oldSite.id, competitor.id],
    assumptions: [],
    downstreamImpact: "Every page routes toward a prominent 'Request service' CTA.",
    approvalState: "pending",
  }, db);
  setDecisionApproval(d2.id, "approved", db);
  const d3 = createDecision(pid, {
    question: "Should we publish the licensing claim now?",
    decision: "No — hold until license number and insurance certificate are verified.",
    rationale: "Publishing unverified licensing is a compliance and trust risk.",
    decidingRoleKey: "positioning_lead",
    supportingEvidenceIds: [],
    assumptions: [],
    downstreamImpact: "Copy uses 'licensed & insured' only after verification; tracked as an open item.",
    approvalState: "pending",
  }, db);
  setDecisionApproval(d3.id, "approved", db);

  /* -- Deliverables (approved) ------------------------------------- */
  seedDeliverables(db, pid);

  /* -- Pages ------------------------------------------------------- */
  const pages = seedPages(db, pid);

  /* -- Research → Strategy handoff --------------------------------- */
  {
    const ctx = buildGateContext(pid, db);
    const draft = generateHandoffDraft("research", ctx);
    insertHandoff(draftToHandoff(pid, draft), db);
  }

  /* -- Agent task packet as a deliverable -------------------------- */
  {
    const ctx = buildGateContext(pid, db);
    const packet = generateAgentTaskPacket("technical", ctx);
    upsertDeliverable(
      pid,
      {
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
      },
      db,
    );
  }

  /* -- QA checks --------------------------------------------------- */
  seedQa(db, pid, pages);

  /* -- Advance pages to built/qa_passed and project to launch ------ */
  for (const p of pages) {
    for (const s of ["approved", "briefed", "copy_drafted", "copy_approved", "designed", "build_ready", "built", "qa_passed"] as const) {
      setPageState(p.id, s, db);
    }
    // Re-read so we keep the advanced state instead of reverting to the stale copy.
    const current = getPage(p.id, db)!;
    current.copyStatus = "approved";
    current.designStatus = "approved";
    current.buildStatus = "complete";
    current.qaStatus = "pass";
    savePage(current, db);
  }

  setProjectField(pid, "strategy.conversion_objective", "Request service (call or form submission)", db);
  setProjectField(pid, "strategy.target_audience", "Homeowners in the Great Lakes Bay region with an urgent or planned HVAC need", db);
  setProjectField(pid, "launch.production_url", "https://rivertownheatingair.com", db);
  setProjectField(pid, "launch.rollback_plan", "Keep the previous single-page site deployable; DNS TTL lowered to 300s for fast rollback within 5 minutes.", db);

  // Move the workflow marker to the launch stage.
  advanceStage(pid, "launch", getStage("launch")!.roleKey, db);

  return pid;
}

/* ---- Deliverable content ------------------------------------------- */

function seedDeliverables(db: Db, pid: string): void {
  const D = (type: string, content: string) => deliverable(db, pid, type, content, true);

  D("engagement-brief", `# Engagement Brief — Rivertown Heating & Air

## Problem
Strong word-of-mouth is not reflected online. The current one-page site fails to
communicate reliability or capture emergency demand.

## Objective
More qualified service requests from Midland, Bay City, and Saginaw.

## Success criteria
- A clear "Request service" path on every page
- Reliability + honesty communicated above the fold
- No unverified licensing or warranty claims published
`);
  D("scope", `# Scope

**In scope:** Home, Services overview, individual service pages, service-area
pages, About, Reviews, Contact + request form.

**Out of scope:** Online booking software, CRM integration, e-commerce.
`);
  D("success-criteria", `# Success Criteria

1. Every page has a prominent request-service CTA.
2. Emergency service is reachable in one tap on mobile.
3. Reviews and proof are visible on the home and service pages.
4. Zero unverified factual claims at launch.
`);

  D("business-profile", `# Business Profile — Rivertown Heating & Air

- **Owner:** Dave (owner-operated), 5 technicians
- **Founded:** ~12 years ago
- **Region:** Great Lakes Bay (Midland, Bay City, Saginaw, Auburn, Sanford)
- **Revenue mix:** ~70% repair, ~30% installation
- **Reputation:** Fast emergency response; honest, minimal-fix diagnosis
`);
  D("customer-language", `# Customer Language

Verbatim themes from reviews:
- "had a tech at our house within the hour"
- "had heat back on before midnight"
- "honest people" / "didn't try to upsell me"
- "fixed a $180 part" instead of replacing the system
`);
  D("review-themes", JSON.stringify({
    themes: [
      { theme: "Fast emergency response", weight: "high", evidence: ["review-emergency"] },
      { theme: "Honest diagnosis / no upsell", weight: "high", evidence: ["review-honest-pricing"] },
      { theme: "Local & long-standing", weight: "medium", evidence: ["owner-call"] },
    ],
  }, null, 2));
  D("competitor-map", `# Competitor Map

| Competitor | Strength | Weakness |
| --- | --- | --- |
| Great Lakes Comfort | Ranks #1, financing offers, 24/7 messaging | Generic stock photos, no technician bios |
| Regional big-box HVAC | Brand recognition | Slow, impersonal, upsell reputation |

**Opening:** Real local proof (photos, named techs, honest-diagnosis story).
`);
  D("service-map", yamlStringify({
    services: SERVICES.map((s) => ({ name: s, category: s.includes("install") ? "installation" : "repair" })),
  }));
  D("geography-map", yamlStringify({
    primary: "Midland",
    service_areas: SERVICE_AREAS,
  }));
  D("open-questions", `# Open Questions

- [ ] Verify license number and insurance certificate (blocks licensing claim).
- [ ] Confirm exact in-season response-time data before quoting minutes.
- [ ] Decide financing offer (competitor differentiator) — in or out of scope?
`);

  D("diagnosis", `# Commercial Diagnosis

The bottleneck is **conversion of existing demand**, not awareness. Word-of-mouth
generates searches, but the site neither ranks for service terms nor converts the
visitors it gets. Reliability — the business's real strength — is invisible online.
`);
  D("strategic-priorities", yamlStringify({
    priorities: [
      "Make requesting service effortless on mobile",
      "Lead with reliability and honesty as proof themes",
      "Build service and service-area pages that can rank",
    ],
  }));
  D("conversion-strategy", `# Conversion Strategy

The website's role is to **turn urgent and planned HVAC needs into service
requests**. Primary action: Request service (call/form). Secondary: maintenance
plan signup. Proof (reviews, response story) sits next to every CTA.
`);
  D("success-metrics", `# Success Metrics

- Service-request form submissions / month
- Click-to-call taps (mobile)
- Organic impressions for "furnace repair {city} mi"
- Maintenance plan signups
`);

  D("positioning", `# Positioning

**For** homeowners in the Great Lakes Bay region **who** have an urgent or planned
HVAC need, **Rivertown Heating & Air is the** local team **that** shows up fast and
tells you the truth — fixing what's broken instead of selling what isn't.

Unlike larger competitors, Rivertown leads with honest diagnosis, not financing gimmicks.
`);
  D("audience-model", `# Audience Model

1. **Emergency homeowner** — no heat/AC now; wants someone fast and trustworthy.
2. **Planning homeowner** — aging system; comparing install quotes.
3. **Maintenance-minded homeowner** — wants a reliable annual relationship.
`);
  D("message-hierarchy", `# Message Hierarchy

1. Fast, reliable local service
2. Honest diagnosis — we fix, we don't upsell
3. Over a decade serving the Great Lakes Bay region
4. Easy to reach: call or request service in one tap
`);
  D("proof-pillars", `# Proof Pillars

- **Speed:** emergency response story + reviews
- **Honesty:** "$180 fix, not a new system" review
- **Locality:** named service areas + real photos
`);
  D("prohibited-claims", `# Prohibited Claims

- ❌ "Licensed & insured" — until license/insurance verified.
- ❌ "Cheapest in the region" — positioning is honesty, not price.
- ❌ Specific response-time minutes — until dispatch data confirms.
`);

  D("offer-architecture", `# Offer Architecture

- **Primary offer:** Request service (repair or install estimate), no obligation.
- **Secondary offer:** Comfort Club maintenance plan.
- **Risk reversal:** Honest-diagnosis promise; up-front pricing on repairs.
`);
  D("service-packages", yamlStringify({
    packages: [
      { name: "Repair visit", includes: ["Diagnosis", "Up-front price", "Same-day when possible"], excludes: ["Parts if declined"] },
      { name: "System installation", includes: ["In-home assessment", "Written quote", "Haul-away"], excludes: ["Ductwork rebuild (quoted separately)"] },
      { name: "Comfort Club", includes: ["2 tune-ups/year", "Priority scheduling", "Repair discount"], excludes: ["Parts"] },
    ],
  }));
  D("objections", `# Objections

- "Will you upsell me?" → Honest-diagnosis promise, real review.
- "Can you come today?" → Same-day when possible; one-tap emergency call.
- "Are you legit/local?" → Over a decade local; named service areas.
`);
  D("cta-strategy", `# CTA Strategy

- Primary CTA everywhere: **Request service**.
- Mobile sticky **Call now** for emergencies.
- Secondary CTA on service pages: **Join the Comfort Club**.
`);

  D("sitemap", yamlStringify({
    pages: [
      { name: "Home", route: "/" },
      { name: "Services", route: "/services" },
      { name: "Furnace Repair", route: "/services/furnace-repair" },
      { name: "AC Installation", route: "/services/ac-installation" },
      { name: "Service Areas", route: "/service-areas" },
      { name: "About", route: "/about" },
      { name: "Reviews", route: "/reviews" },
      { name: "Contact", route: "/contact" },
    ],
  }));
  D("navigation", yamlStringify({
    primary: ["Services", "Service Areas", "About", "Reviews", "Contact"],
    utility: ["Call now", "Request service"],
  }));
  D("page-inventory", `# Page Inventory

Each page has a defined audience, intent, and primary action — see the page
briefs generated under \`architecture/page-briefs/\`.
`);

  D("site-flow", `# Site Flow

Home → (Service or Service Area) → Proof → Request service.
Emergency path: any page → sticky Call now.
`);
  D("forms", `# Forms

**Request service form**
- Fields: name, phone (required), address/city, service type, message
- Validation: phone required; city from service-area list
- Success: confirmation + expected callback window
`);
  D("responsive-requirements", `# Responsive Requirements

- Sticky click-to-call on mobile < 768px
- Tap targets ≥ 44px
- Above-the-fold CTA on all breakpoints
`);
  D("ux-acceptance-criteria", `# UX Acceptance Criteria

- [ ] Request-service CTA visible without scrolling on mobile
- [ ] Call action reachable in one tap
- [ ] Form errors are announced to screen readers
`);

  D("copy-deck", `# Copy Deck

## Home — hero
**Headline:** Heat out? We'll be there fast — and we'll be honest.
**Sub:** Local HVAC repair and installation across Midland, Bay City & Saginaw.
**CTA:** Request service

## Furnace Repair — hero
**Headline:** Furnace trouble? We fix what's broken — not your budget.
**CTA:** Request service
`);
  D("metadata", yamlStringify({
    pages: {
      "/": { title: "Rivertown Heating & Air — Fast, Honest HVAC | Midland MI", description: "Local furnace & AC repair and installation across the Great Lakes Bay region. Fast response, honest diagnosis." },
      "/services/furnace-repair": { title: "Furnace Repair in Midland, MI | Rivertown Heating & Air", description: "Same-day furnace repair when possible. Honest diagnosis, up-front pricing." },
    },
  }));
  D("cta-library", `# CTA Library

- Request service (primary)
- Call now (emergency, mobile sticky)
- Join the Comfort Club (secondary)
`);
  D("claim-sources", `# Claim Sources

| Copy line | Claim | Status | Source |
| --- | --- | --- | --- |
| "over a decade of local service" | 12 years in business | client_reported | owner call |
| "honest diagnosis" | honesty theme | inferred | reviews |
| (withheld) "licensed & insured" | licensing | unresolved | pending verification |
`);

  D("creative-direction", `# Creative Direction

Warm, dependable, unpretentious. Real photos of the team and trucks in local
neighborhoods. Avoid stock imagery. Palette evokes warmth (heat) and trust.
`);
  D("imagery-plan", `# Imagery Plan

- Team + branded trucks (real, local)
- Before/after of a clean install
- Technician explaining a repair to a homeowner
`);
  D("asset-requirements", `# Asset Requirements

- [ ] 6 real photos (team, trucks, installs)
- [ ] Logo in SVG
- [ ] Verified license badge (after verification)
`);
  D("visual-references", `# Visual References

- Warm, editorial home-service sites with strong local proof.
`);

  D("design-foundations", `# Design Foundations

Typography: one humanist sans for UI, one sturdy serif for headlines.
Color: warm amber accent on a near-neutral base; high contrast for accessibility.
Spacing: 4px base scale.
`);
  D("design-tokens", JSON.stringify({
    color: {
      bg: "#0f1115",
      surface: "#171a21",
      text: "#e7e3da",
      muted: "#9aa0ab",
      accent: "#e8a33d",
      danger: "#e5534b",
      success: "#4bb57a",
    },
    space: { base: 4, sizes: [4, 8, 12, 16, 24, 32, 48, 64] },
    radius: { sm: 6, md: 10, lg: 16 },
    font: { ui: "'Inter', system-ui, sans-serif", display: "'Fraunces', Georgia, serif" },
  }, null, 2));
  D("component-inventory", `# Component Inventory

Button (primary/secondary/danger), Card, Nav, StickyCallBar, ReviewQuote,
ServiceCard, RequestServiceForm, ServiceAreaList.
`);
  D("responsive-rules", `# Responsive Rules

- Breakpoints: 480, 768, 1024, 1280
- Sticky call bar below 768
- 12-col desktop grid, single column mobile
`);
  D("accessibility", `# Accessibility

- WCAG 2.1 AA contrast
- Visible focus states
- Form labels + error announcements
- Semantic landmarks
`);

  D("technical-spec", `# Technical Specification

- Framework: Next.js (App Router), static-first
- Content: typed content files per route; no CMS at launch
- Forms: server route → email + storage; spam honeypot
- Analytics: privacy-friendly events for CTA + form submit
`);
  D("route-map", yamlStringify({
    routes: [
      { path: "/", component: "HomePage" },
      { path: "/services", component: "ServicesIndex" },
      { path: "/services/[slug]", component: "ServicePage" },
      { path: "/service-areas", component: "ServiceAreasIndex" },
      { path: "/about", component: "AboutPage" },
      { path: "/reviews", component: "ReviewsPage" },
      { path: "/contact", component: "ContactPage" },
    ],
  }));
  D("component-plan", `# Component Plan

Map design-system components to routes; ServicePage and ServiceAreaPage are
data-driven from typed content files.
`);
  D("content-schema", `# Content Schema

\`\`\`ts
type Service = { slug: string; name: string; hero: string; body: string; faqs: {q:string;a:string}[] };
type ServiceArea = { slug: string; city: string; blurb: string };
\`\`\`
`);
  D("integrations", `# Integrations

- Form delivery (email) at launch
- Optional: call tracking number (deferred)
`);
  D("implementation-plan", `# Implementation Plan

1. Scaffold routes + layout + design tokens
2. Build shared components
3. Home + Contact (critical path)
4. Service + service-area pages from content
5. Reviews + About
6. Analytics events + form handler
`);

  D("measurement-plan", `# Measurement Plan

Events: cta_request_service_click, call_now_click, form_submit, comfort_club_click.
Conversions: form_submit, call_now_click.
`);
  D("tracking-map", `# Tracking Map

| Event | Trigger | Pages |
| --- | --- | --- |
| cta_request_service_click | primary CTA | all |
| call_now_click | sticky bar | all (mobile) |
| form_submit | request form | contact, service |
`);
  D("reporting-definitions", `# Reporting Definitions

Weekly: requests by source and city. Monthly: install vs repair mix.
`);

  D("qa-plan", `# QA Plan

Categories: content, design, responsive, functional, forms, tracking, SEO, claim compliance.
`);
  D("qa-report", `# QA Report

Overall: **Pass with minor items**. No blocker/critical defects open. One minor
accessibility item resolved. Claim compliance passes — licensing claim correctly withheld.

Recommendation: **Ready to launch.**
`);

  D("launch-checklist", `# Launch Checklist

- [x] Production build passes
- [x] Forms deliver to inbox
- [x] Analytics events fire
- [x] Redirects from old URLs
- [x] Operator approval recorded
- [x] Rollback plan documented
`);
  D("production-config", `# Production Config

- Host: static hosting + serverless form route
- Domain: rivertownheatingair.com
- DNS TTL: 300s (fast rollback)
- Env: FORM_TO_EMAIL set in host secrets
`);
  D("launch-record", `# Launch Record

Launched by Launch Lead after operator approval. Previous single-page site kept
deployable for rollback.
`);
  D("post-launch-watchlist", `# Post-launch Watchlist

- Verify license claim, then enable "licensed & insured" copy
- Monitor form deliverability for 72h
- Watch Core Web Vitals on mobile
`);

  D("implementation-notes", `# Implementation Notes

Built home, services, service pages, service areas, about, reviews, contact.
Sticky mobile call bar implemented. Form uses honeypot + required phone.
`);
  D("component-documentation", `# Component Documentation

See design-system/components.md. All components consume tokens.json.
`);
}

/* ---- Pages --------------------------------------------------------- */

function seedPages(db: Db, pid: string): Page[] {
  const defs: Array<Partial<Page> & { name: string; route: string }> = [
    {
      name: "Home",
      route: "/",
      pageType: "home",
      targetAudience: "All homeowners with an HVAC need",
      primaryUserIntent: "Understand and request service quickly",
      trafficSource: "Brand + organic",
      searchIntent: "navigational/commercial",
      primaryCta: "Request service",
      journeyRole: "Entry + triage",
      proofRequirements: ["Emergency response story", "Honest-diagnosis review"],
      objectionsAddressed: ["Will you upsell me?", "Can you come today?"],
      sectionSequence: ["Hero + CTA", "Reliability proof", "Services", "Service areas", "Reviews", "Request form"],
    },
    {
      name: "Furnace Repair",
      route: "/services/furnace-repair",
      pageType: "service",
      targetAudience: "Homeowner with a broken furnace",
      primaryUserIntent: "Get furnace fixed fast",
      trafficSource: "Organic search",
      searchIntent: "commercial/urgent",
      primaryCta: "Request service",
      journeyRole: "Convert urgent demand",
      proofRequirements: ["Emergency response story", "Up-front pricing promise"],
      objectionsAddressed: ["Will you upsell me?"],
      sectionSequence: ["Hero + CTA", "How it works", "Honest pricing", "Reviews", "Request form"],
    },
    {
      name: "AC Installation",
      route: "/services/ac-installation",
      pageType: "service",
      targetAudience: "Homeowner planning a new AC system",
      primaryUserIntent: "Compare and get an install quote",
      trafficSource: "Organic + referral",
      searchIntent: "commercial/considered",
      primaryCta: "Request service",
      journeyRole: "Convert planned demand",
      proofRequirements: ["Install before/after", "Written quote promise"],
      objectionsAddressed: ["Are you legit/local?"],
      sectionSequence: ["Hero + CTA", "What's included", "Comfort Club", "Reviews", "Request form"],
    },
    {
      name: "Contact",
      route: "/contact",
      pageType: "contact",
      targetAudience: "Ready-to-book homeowner",
      primaryUserIntent: "Reach the team",
      trafficSource: "All",
      searchIntent: "navigational",
      primaryCta: "Request service",
      journeyRole: "Conversion",
      proofRequirements: ["Service-area list"],
      objectionsAddressed: ["Do you serve my area?"],
      sectionSequence: ["Request form", "Call now", "Service areas"],
    },
  ];

  return defs.map((d) =>
    createPage(pid, {
      name: d.name,
      route: d.route,
      pageType: d.pageType ?? "standard",
      targetAudience: d.targetAudience ?? "",
      primaryUserIntent: d.primaryUserIntent ?? "",
      trafficSource: d.trafficSource ?? "",
      searchIntent: d.searchIntent ?? "",
      primaryCta: d.primaryCta ?? "",
      journeyRole: d.journeyRole ?? "",
      proofRequirements: d.proofRequirements ?? [],
      objectionsAddressed: d.objectionsAddressed ?? [],
      sectionSequence: d.sectionSequence ?? [],
      state: "proposed",
    }, db),
  );
}

/* ---- QA ------------------------------------------------------------ */

function seedQa(db: Db, pid: string, pages: Page[]): void {
  const home = pages[0];
  const checks: Array<Parameters<typeof createQaCheck>[1]> = [
    { category: "responsive", description: "Sticky call bar appears on mobile", result: "pass", severity: "critical", evidence: "Verified at 375px", owner: "qa_lead", resolution: "", pageId: home?.id ?? null },
    { category: "functional", description: "Request-service form submits and confirms", result: "pass", severity: "blocker", evidence: "Submitted test lead", owner: "qa_lead", resolution: "", pageId: null },
    { category: "functional-forms", description: "Phone field required validation", result: "pass", severity: "major", evidence: "Empty submit blocked", owner: "qa_lead", resolution: "", pageId: null },
    { category: "seo", description: "Unique title/description per page", result: "pass", severity: "major", evidence: "metadata.yaml applied", owner: "qa_lead", resolution: "", pageId: null },
    { category: "seo", description: "Service pages have H1 with city + service", result: "pass", severity: "minor", evidence: "Reviewed", owner: "qa_lead", resolution: "", pageId: null },
    { category: "claim-compliance", description: "No 'licensed & insured' text until verified", result: "pass", severity: "critical", evidence: "grep found no instances", owner: "qa_lead", resolution: "", pageId: null },
    { category: "claim-compliance", description: "No price-leadership claims", result: "pass", severity: "major", evidence: "Reviewed copy", owner: "qa_lead", resolution: "", pageId: null },
    { category: "accessibility", description: "Form errors announced to screen readers", result: "pass", severity: "minor", evidence: "aria-live tested; fixed initial miss", owner: "qa_lead", resolution: "Added aria-live region", pageId: null },
    { category: "tracking", description: "cta_request_service_click fires", result: "pass", severity: "major", evidence: "Event logged", owner: "analytics_lead", resolution: "", pageId: null },
  ];
  for (const c of checks) createQaCheck(pid, c, db);
}
