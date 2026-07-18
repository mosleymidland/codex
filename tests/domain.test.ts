import { describe, expect, it } from "vitest";
import { slugify, stableJson, toCsv, csvCell } from "@/lib/domain/util";
import {
  ALL_ROLES,
  CORE_ROLES,
  STAGE_ORDER,
  WEBSITE_WORKFLOW,
  getRole,
  getStage,
  nextStageKey,
} from "@/lib/domain/workflow";

describe("util", () => {
  it("slugifies deterministically", () => {
    expect(slugify("Rivertown Heating & Air — Website")).toBe("rivertown-heating-air-website");
    expect(slugify("  Multiple   Spaces  ")).toBe("multiple-spaces");
  });

  it("stableJson sorts keys", () => {
    expect(stableJson({ b: 1, a: 2 })).toBe('{\n  "a": 2,\n  "b": 1\n}\n');
  });

  it("escapes CSV cells", () => {
    expect(csvCell("plain")).toBe("plain");
    expect(csvCell('has "quote", and comma')).toBe('"has ""quote"", and comma"');
  });

  it("builds CSV documents", () => {
    const csv = toCsv(["a", "b"], [[1, "x,y"]]);
    expect(csv).toBe('a,b\n1,"x,y"\n');
  });
});

describe("workflow integrity", () => {
  it("has 15 core stages in order", () => {
    expect(WEBSITE_WORKFLOW.stages.length).toBe(15);
    expect(STAGE_ORDER[0]).toBe("engagement");
    expect(STAGE_ORDER.at(-1)).toBe("launch");
  });

  it("links every stage's roles and next roles to real definitions", () => {
    for (const stage of WEBSITE_WORKFLOW.stages) {
      expect(getRole(stage.roleKey), `role ${stage.roleKey}`).toBeDefined();
      for (const next of stage.nextRoles) {
        expect(getRole(next), `next role ${next}`).toBeDefined();
      }
    }
  });

  it("derives core role outputs from stage deliverables", () => {
    const research = CORE_ROLES.find((r) => r.key === "research_lead")!;
    expect(research.outputs.length).toBeGreaterThan(0);
    expect(research.core).toBe(true);
  });

  it("includes attachable supporting roles that are not core", () => {
    const seo = ALL_ROLES.find((r) => r.key === "seo_lead")!;
    expect(seo.core).toBe(false);
    expect(seo.nextRoles).toEqual([]);
  });

  it("has unique deliverable destinations across the workflow", () => {
    const dests = WEBSITE_WORKFLOW.stages.flatMap((s) => s.deliverables.map((d) => d.destination));
    expect(new Set(dests).size).toBe(dests.length);
  });

  it("navigates to the next stage", () => {
    expect(nextStageKey("engagement")).toBe("research");
    expect(nextStageKey("launch")).toBeNull();
  });

  it("every gate check has a label", () => {
    for (const stage of WEBSITE_WORKFLOW.stages) {
      expect(getStage(stage.key)).toBeDefined();
      for (const check of stage.gate.checks) {
        expect(check.label.length).toBeGreaterThan(0);
      }
    }
  });
});
