import type { GateContext } from "./types";
import { evaluateGate } from "./gates";
import { STAGE_ORDER, getStage } from "./workflow";
import { pageStateProgress } from "./pageState";

export interface ProjectSummary {
  /** 0..1 fraction of stages whose gate currently passes. */
  workflowProgress: number;
  passedStages: number;
  totalStages: number;
  currentStageKey: string;
  currentGatePassed: boolean;
  blocking: string[];
  nextAction: string;
  launchReady: boolean;
  pageReadiness: number;
  unresolvedClaims: number;
  missingEvidence: boolean;
  openCriticalQa: number;
}

/**
 * Answer the command center's central question — "what is keeping this website
 * from shipping?" — from live project state. Pure and deterministic.
 */
export function summarizeProject(ctx: GateContext): ProjectSummary {
  const gateResults = STAGE_ORDER.map((key) => evaluateGate(key, ctx));
  const passedStages = gateResults.filter((g) => g.passed).length;
  const totalStages = STAGE_ORDER.length;

  const current = ctx.project.currentStageKey;
  const currentGate = evaluateGate(current, ctx);
  const blocking = currentGate.checks.filter((c) => !c.passed).map((c) => `${c.label} — ${c.detail}`);

  const launchGate = evaluateGate("launch", ctx);
  const launchReady = launchGate.passed;

  const pageReadiness = ctx.pages.length
    ? ctx.pages.reduce((sum, p) => sum + pageStateProgress(p.state), 0) / ctx.pages.length
    : 0;

  const unresolvedClaims = ctx.claims.filter(
    (c) => c.status === "unresolved" || c.status === "contradicted",
  ).length;

  const openCriticalQa = ctx.qaChecks.filter(
    (q) => (q.severity === "blocker" || q.severity === "critical") && q.result === "fail",
  ).length;

  const stage = getStage(current);
  let nextAction: string;
  if (launchReady) {
    nextAction = "Launch-ready — export the repository and record the launch.";
  } else if (blocking.length > 0) {
    nextAction = `Resolve in ${stage?.name ?? current}: ${blocking[0]}`;
  } else {
    nextAction = `${stage?.name ?? current} gate passes — generate the handoff and advance.`;
  }

  return {
    workflowProgress: passedStages / totalStages,
    passedStages,
    totalStages,
    currentStageKey: current,
    currentGatePassed: currentGate.passed,
    blocking,
    nextAction,
    launchReady,
    pageReadiness,
    unresolvedClaims,
    missingEvidence: ctx.evidence.length < 3,
    openCriticalQa,
  };
}
