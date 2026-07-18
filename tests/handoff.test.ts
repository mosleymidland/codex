import { afterEach, describe, expect, it } from "vitest";
import { makeTempDb, type TempDb } from "./helpers";
import { buildGateContext } from "@/lib/db/repositories";
import { seedContractorProject } from "@/lib/seed/contractor";
import { generateHandoffDraft, handoffToYaml } from "@/lib/domain/handoff";
import { parse as yamlParse } from "yaml";

let t: TempDb;
afterEach(() => t?.cleanup());

describe("handoff generation", () => {
  it("generates the Research → Strategy handoff from live state", () => {
    t = makeTempDb();
    const pid = seedContractorProject(t.db);
    const ctx = buildGateContext(pid, t.db);
    const draft = generateHandoffDraft("research", ctx);

    expect(draft.fromRoleKey).toBe("research_lead");
    expect(draft.toRoleKey).toBe("strategy_lead");
    // Expected outputs are the strategy stage deliverables.
    expect(draft.expectedOutputs).toEqual(
      expect.arrayContaining(["diagnosis.md", "strategic-priorities.yaml", "conversion-strategy.md", "success-metrics.md"]),
    );
    // Decisions already made are surfaced.
    expect(draft.decisionsAlreadyMade.length).toBeGreaterThan(0);
    // Unresolved licensing claim shows up as an open question.
    expect(draft.openQuestions.some((q) => /licen/i.test(q))).toBe(true);
  });

  it("serializes to the canonical YAML contract", () => {
    t = makeTempDb();
    const pid = seedContractorProject(t.db);
    const ctx = buildGateContext(pid, t.db);
    const draft = generateHandoffDraft("research", ctx);
    const yaml = handoffToYaml("rivertown-heating-air-website", draft);
    const parsed = yamlParse(yaml) as { handoff: Record<string, unknown> };

    expect(parsed.handoff.id).toBe("research-to-strategy");
    expect(parsed.handoff.from_role).toBe("Research Lead");
    expect(parsed.handoff.to_role).toBe("Strategy Lead");
    expect(parsed.handoff).toHaveProperty("completion_criteria");
    expect(Array.isArray(parsed.handoff.required_inputs)).toBe(true);
  });

  it("is deterministic for the same context", () => {
    t = makeTempDb();
    const pid = seedContractorProject(t.db);
    const ctx = buildGateContext(pid, t.db);
    const a = handoffToYaml("slug", generateHandoffDraft("research", ctx));
    const b = handoffToYaml("slug", generateHandoffDraft("research", ctx));
    expect(a).toBe(b);
  });
});
