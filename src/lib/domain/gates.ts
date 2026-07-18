import type {
  Deliverable,
  GateCheck,
  GateCheckResult,
  GateContext,
  GateResult,
} from "./types";
import { getStage } from "./workflow";
import { UNSAFE_CLAIM_STATUSES } from "./enums";

function deliverableApproved(deliverables: Deliverable[], type: string): boolean {
  return deliverables.some((d) => d.type === type && d.approvalState === "approved");
}

/**
 * Evaluate a single declarative gate check against the assembled context.
 * Pure function — no I/O, fully deterministic.
 */
export function evaluateCheck(check: GateCheck, ctx: GateContext): GateCheckResult {
  switch (check.kind) {
    case "field": {
      const value = ctx.fields[check.field]?.trim();
      return {
        label: check.label,
        passed: Boolean(value),
        detail: value ? "Provided" : "Missing",
      };
    }
    case "deliverable_approved": {
      const passed = deliverableApproved(ctx.deliverables, check.deliverableType);
      return {
        label: check.label,
        passed,
        detail: passed ? "Approved" : "Not approved",
      };
    }
    case "min_evidence": {
      const passed = ctx.evidence.length >= check.count;
      return {
        label: check.label,
        passed,
        detail: `${ctx.evidence.length}/${check.count} evidence items`,
      };
    }
    case "claims_classified": {
      const unclassified = ctx.claims.filter((c) => !c.status);
      const passed = ctx.claims.length > 0 && unclassified.length === 0;
      return {
        label: check.label,
        passed,
        detail:
          ctx.claims.length === 0
            ? "No claims recorded yet"
            : `${ctx.claims.length} claims classified`,
      };
    }
    case "no_open_blockers": {
      const open = ctx.qaChecks.filter(
        (q) => q.severity === "blocker" && q.result === "fail",
      );
      return {
        label: check.label,
        passed: open.length === 0,
        detail: open.length === 0 ? "None open" : `${open.length} open`,
      };
    }
    case "handoff_generated": {
      const passed = ctx.handoffs.some((h) => h.toRoleKey === check.toRole);
      return {
        label: check.label,
        passed,
        detail: passed ? "Generated" : "Not generated",
      };
    }
    case "pages_have": {
      if (ctx.pages.length === 0) {
        return { label: check.label, passed: false, detail: "No pages defined" };
      }
      const missing = ctx.pages.filter((p) => {
        switch (check.attribute) {
          case "purpose":
            return !p.primaryUserIntent.trim() && !p.journeyRole.trim();
          case "audience":
            return !p.targetAudience.trim();
          case "primary_cta":
            return !p.primaryCta.trim();
          case "route":
            return !p.route.trim();
          case "search_intent":
            return !p.searchIntent.trim();
        }
      });
      return {
        label: check.label,
        passed: missing.length === 0,
        detail:
          missing.length === 0
            ? `All ${ctx.pages.length} pages`
            : `Missing on: ${missing.map((p) => p.name).join(", ")}`,
      };
    }
    case "min_pages_in_state": {
      const count = ctx.pages.filter((p) => p.state === check.state).length;
      return {
        label: check.label,
        passed: count >= check.count,
        detail: `${count}/${check.count} pages ${check.state}`,
      };
    }
    case "custom":
      return evaluateCustomCheck(check.id, check.label, ctx);
  }
}

function evaluateCustomCheck(id: string, label: string, ctx: GateContext): GateCheckResult {
  switch (id) {
    case "all_pages_copy_approved": {
      if (ctx.pages.length === 0) return { label, passed: false, detail: "No pages defined" };
      const pending = ctx.pages.filter((p) => p.copyStatus !== "approved" && p.copyStatus !== "complete");
      return {
        label,
        passed: pending.length === 0,
        detail: pending.length === 0 ? "All pages copy-approved" : `${pending.length} pages pending copy`,
      };
    }
    case "no_prohibited_claims_used": {
      // A claim marked prohibited/contradicted/unresolved must not be permitted for site usage.
      const violations = ctx.claims.filter(
        (c) => UNSAFE_CLAIM_STATUSES.has(c.status) && /site|page|copy|headline/i.test(c.permittedUsage),
      );
      return {
        label,
        passed: violations.length === 0,
        detail: violations.length === 0 ? "No unsafe claims used on site" : `${violations.length} unsafe claim(s) permitted for site`,
      };
    }
    case "all_pages_built": {
      if (ctx.pages.length === 0) return { label, passed: false, detail: "No pages defined" };
      const notBuilt = ctx.pages.filter(
        (p) => !["built", "qa_passed", "published"].includes(p.state),
      );
      return {
        label,
        passed: notBuilt.length === 0,
        detail: notBuilt.length === 0 ? "All pages built" : `${notBuilt.length} pages not built`,
      };
    }
    case "build_task_packet_exists": {
      const passed = ctx.deliverables.some((d) => d.type === "agent-task-packet");
      return { label, passed, detail: passed ? "Present" : "No build task packet generated" };
    }
    case "no_open_critical_qa": {
      const open = ctx.qaChecks.filter(
        (q) => (q.severity === "blocker" || q.severity === "critical") && q.result === "fail",
      );
      return {
        label,
        passed: open.length === 0,
        detail: open.length === 0 ? "None open" : `${open.length} open critical/blocker`,
      };
    }
    case "qa_category_responsive_pass":
      return qaCategoryPass(label, ctx, "responsive");
    case "qa_category_functional_pass":
      return qaCategoryPass(label, ctx, "functional");
    case "qa_category_seo_pass":
      return qaCategoryPass(label, ctx, "seo");
    case "qa_category_claim_pass":
      return qaCategoryPass(label, ctx, "claim");
    case "operator_launch_approval": {
      const passed = ctx.deliverables.some(
        (d) => d.type === "launch-checklist" && d.approvalState === "approved",
      );
      return { label, passed, detail: passed ? "Operator approved" : "Awaiting operator approval" };
    }
    default:
      return { label, passed: false, detail: `Unknown custom check: ${id}` };
  }
}

function qaCategoryPass(label: string, ctx: GateContext, category: string): GateCheckResult {
  const checks = ctx.qaChecks.filter((q) =>
    q.category.toLowerCase().includes(category),
  );
  if (checks.length === 0) return { label, passed: false, detail: "No QA checks in category" };
  const failing = checks.filter((q) => q.result === "fail");
  return {
    label,
    passed: failing.length === 0,
    detail: failing.length === 0 ? `${checks.length} checks pass` : `${failing.length} failing`,
  };
}

/** Evaluate a full stage gate. */
export function evaluateGate(stageKey: string, ctx: GateContext): GateResult {
  const stage = getStage(stageKey);
  if (!stage) {
    return { stageKey, name: "Unknown stage", passed: false, checks: [] };
  }
  const checks = stage.gate.checks.map((c) => evaluateCheck(c, ctx));
  return {
    stageKey,
    name: stage.gate.name,
    passed: checks.every((c) => c.passed),
    checks,
  };
}

/** The single most important question: what is keeping this site from shipping? */
export function blockingReasons(stageKey: string, ctx: GateContext): string[] {
  return evaluateGate(stageKey, ctx)
    .checks.filter((c) => !c.passed)
    .map((c) => `${c.label} — ${c.detail}`);
}
