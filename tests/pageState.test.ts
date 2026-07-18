import { describe, expect, it } from "vitest";
import {
  allowedTransitions,
  canTransition,
  InvalidPageTransitionError,
  PAGE_STATE_ORDER,
  pageStateProgress,
  transitionPage,
} from "@/lib/domain/pageState";
import { PAGE_STATES } from "@/lib/domain/enums";

describe("page state machine", () => {
  it("permits the canonical forward path", () => {
    const path = [
      "proposed",
      "approved",
      "briefed",
      "copy_drafted",
      "copy_approved",
      "designed",
      "build_ready",
      "built",
      "qa_passed",
      "published",
    ] as const;
    for (let i = 0; i < path.length - 1; i++) {
      expect(canTransition(path[i]!, path[i + 1]!)).toBe(true);
    }
  });

  it("rejects skipping states", () => {
    expect(canTransition("proposed", "built")).toBe(false);
    expect(canTransition("briefed", "published")).toBe(false);
  });

  it("supports the qa_failed loop", () => {
    expect(canTransition("built", "qa_failed")).toBe(true);
    expect(canTransition("qa_failed", "built")).toBe(true);
    expect(canTransition("qa_failed", "qa_passed")).toBe(true);
    expect(canTransition("published", "qa_failed")).toBe(true);
  });

  it("throws a typed error on invalid transition", () => {
    expect(() => transitionPage("proposed", "published")).toThrow(InvalidPageTransitionError);
  });

  it("returns the new state on valid transition", () => {
    expect(transitionPage("proposed", "approved")).toBe("approved");
  });

  it("exposes allowed transitions for every state", () => {
    for (const state of PAGE_STATES) {
      expect(Array.isArray(allowedTransitions(state))).toBe(true);
    }
  });

  it("computes monotonic progress along the happy path", () => {
    let last = -1;
    for (const state of PAGE_STATE_ORDER) {
      const p = pageStateProgress(state);
      expect(p).toBeGreaterThanOrEqual(last);
      last = p;
    }
    expect(pageStateProgress("published")).toBe(1);
  });

  it("treats qa_failed as regressed to built progress", () => {
    expect(pageStateProgress("qa_failed")).toBe(pageStateProgress("built"));
  });
});
