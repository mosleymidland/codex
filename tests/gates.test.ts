import { describe, expect, it, afterEach } from "vitest";
import { makeTempDb, type TempDb } from "./helpers";
import {
  buildGateContext,
  createClaim,
  createEvidence,
  createProject,
  setDeliverableStatus,
  setProjectField,
  upsertDeliverable,
} from "@/lib/db/repositories";
import { evaluateGate, blockingReasons, evaluateCheck } from "@/lib/domain/gates";
import { seedContractorProject } from "@/lib/seed/contractor";
import type { GateContext } from "@/lib/domain/types";

let t: TempDb;
afterEach(() => t?.cleanup());

function freshProject() {
  t = makeTempDb();
  const p = createProject(
    {
      name: "Test Co Website",
      businessName: "Test Co",
      websiteUrl: null,
      projectType: "website",
      engagementObjective: "",
      businessProblem: "",
      intendedOutcome: "",
      constraints: "",
      repositoryPath: "",
      workflowKey: "website-delivery",
    },
    t.db,
  );
  return p;
}

describe("gate evaluation", () => {
  it("fails the engagement gate on an empty project", () => {
    const p = freshProject();
    const ctx = buildGateContext(p.id, t.db);
    const gate = evaluateGate("engagement", ctx);
    expect(gate.passed).toBe(false);
    expect(gate.name).toBe("Engagement Complete");
    expect(blockingReasons("engagement", ctx).length).toBeGreaterThan(0);
  });

  it("passes the engagement gate once fields and deliverables are approved", () => {
    const p = freshProject();
    setProjectField(p.id, "engagement.business_problem", "Losing leads", t.db);
    setProjectField(p.id, "engagement.intended_outcome", "More leads", t.db);
    setProjectField(p.id, "engagement.constraints", "6 weeks", t.db);
    const scope = upsertDeliverable(
      p.id,
      { type: "scope", title: "Scope", roleKey: "engagement_lead", status: "draft", content: "x", format: "markdown", sourceInputIds: [], approvalState: "pending", destination: "engagement/scope.md", dependencies: [] },
      t.db,
    );
    const sc = upsertDeliverable(
      p.id,
      { type: "success-criteria", title: "SC", roleKey: "engagement_lead", status: "draft", content: "x", format: "markdown", sourceInputIds: [], approvalState: "pending", destination: "engagement/success-criteria.md", dependencies: [] },
      t.db,
    );
    // Not yet approved → still failing.
    expect(evaluateGate("engagement", buildGateContext(p.id, t.db)).passed).toBe(false);
    setDeliverableStatus(scope.id, "approved", "approved", t.db);
    setDeliverableStatus(sc.id, "approved", "approved", t.db);
    expect(evaluateGate("engagement", buildGateContext(p.id, t.db)).passed).toBe(true);
  });

  it("claims_classified requires at least one classified claim", () => {
    const p = freshProject();
    const ctx0 = buildGateContext(p.id, t.db);
    expect(evaluateCheck({ kind: "claims_classified", label: "x" }, ctx0).passed).toBe(false);
    createEvidence(p.id, { title: "e", evidenceType: "note", content: "", source: "", sourceUrl: null, localFileRef: null, reliability: "high", verification: "verified", serviceRelevance: [], geographyRelevance: [], tags: [] }, t.db);
    createClaim(p.id, { text: "c", status: "verified", supportingEvidenceIds: [], contradictingEvidenceIds: [], permittedUsage: "", risk: "low", owner: "", notes: "" }, t.db);
    const ctx1 = buildGateContext(p.id, t.db);
    expect(evaluateCheck({ kind: "claims_classified", label: "x" }, ctx1).passed).toBe(true);
  });

  it("flags prohibited claims permitted for site usage", () => {
    const p = freshProject();
    createClaim(p.id, { text: "cheapest", status: "prohibited", supportingEvidenceIds: [], contradictingEvidenceIds: [], permittedUsage: "use on site headline", risk: "high", owner: "", notes: "" }, t.db);
    const ctx = buildGateContext(p.id, t.db);
    const res = evaluateCheck({ kind: "custom", label: "no prohibited", id: "no_prohibited_claims_used" }, ctx);
    expect(res.passed).toBe(false);
  });

  it("pages_have detects a page missing a primary CTA", () => {
    const ctx: GateContext = {
      project: {} as GateContext["project"],
      fields: {},
      deliverables: [],
      evidence: [],
      claims: [],
      decisions: [],
      handoffs: [],
      qaChecks: [],
      pages: [
        { name: "Home", route: "/", primaryCta: "", targetAudience: "a", primaryUserIntent: "i", searchIntent: "s", journeyRole: "j" } as GateContext["pages"][number],
      ],
    };
    expect(evaluateCheck({ kind: "pages_have", label: "cta", attribute: "primary_cta" }, ctx).passed).toBe(false);
    expect(evaluateCheck({ kind: "pages_have", label: "aud", attribute: "audience" }, ctx).passed).toBe(true);
  });
});

describe("seeded project gates", () => {
  it("passes every stage gate for the launch-ready demonstration project", () => {
    t = makeTempDb();
    const pid = seedContractorProject(t.db);
    const ctx = buildGateContext(pid, t.db);
    for (const stage of [
      "engagement",
      "research",
      "strategy",
      "positioning",
      "offer",
      "architecture",
      "ux",
      "copy",
      "creative",
      "design_system",
      "technical",
      "build",
      "analytics",
      "qa",
      "launch",
    ]) {
      const gate = evaluateGate(stage, ctx);
      expect(gate.passed, `${stage} gate should pass: ${blockingReasons(stage, ctx).join("; ")}`).toBe(true);
    }
  });
});
