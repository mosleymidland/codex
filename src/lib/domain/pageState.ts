import type { PageState } from "./enums";

/**
 * Page lifecycle state machine.
 *
 * The graph is intentionally mostly-linear with two escape hatches:
 *  - any state at or beyond `built` can drop to `qa_failed`
 *  - `qa_failed` can go back to `built` (after a fix) or forward to `qa_passed`
 */
const TRANSITIONS: Record<PageState, PageState[]> = {
  proposed: ["approved"],
  approved: ["briefed", "proposed"],
  briefed: ["copy_drafted", "approved"],
  copy_drafted: ["copy_approved", "briefed"],
  copy_approved: ["designed", "copy_drafted"],
  designed: ["build_ready", "copy_approved"],
  build_ready: ["built", "designed"],
  built: ["qa_failed", "qa_passed", "build_ready"],
  qa_failed: ["built", "qa_passed"],
  qa_passed: ["published", "qa_failed"],
  published: ["qa_failed"],
};

export function canTransition(from: PageState, to: PageState): boolean {
  return TRANSITIONS[from].includes(to);
}

export function allowedTransitions(from: PageState): PageState[] {
  return [...TRANSITIONS[from]];
}

export class InvalidPageTransitionError extends Error {
  constructor(
    public readonly from: PageState,
    public readonly to: PageState,
  ) {
    super(
      `Invalid page transition: ${from} → ${to}. Allowed: ${TRANSITIONS[from].join(", ") || "(none)"}`,
    );
    this.name = "InvalidPageTransitionError";
  }
}

/** Apply a transition, throwing if it is not permitted. Returns the new state. */
export function transitionPage(from: PageState, to: PageState): PageState {
  if (!canTransition(from, to)) throw new InvalidPageTransitionError(from, to);
  return to;
}

/** Ordinal position of a state, for progress bars and "furthest reached" logic. */
export const PAGE_STATE_ORDER: PageState[] = [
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
];

export function pageStateProgress(state: PageState): number {
  // qa_failed sits at the same progress as `built` (work regressed, not lost).
  const effective: PageState = state === "qa_failed" ? "built" : state;
  const idx = PAGE_STATE_ORDER.indexOf(effective);
  return idx < 0 ? 0 : idx / (PAGE_STATE_ORDER.length - 1);
}
