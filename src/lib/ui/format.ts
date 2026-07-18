/** Presentation helpers shared by server components. No DB imports here. */

export function titleize(key: string): string {
  return key
    .replace(/[_-]/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export type BadgeTone = "ok" | "warn" | "bad" | "info" | "";

/** Map a status-ish string to a badge tone for consistent color semantics. */
export function toneFor(status: string): BadgeTone {
  switch (status) {
    case "approved":
    case "complete":
    case "verified":
    case "pass":
    case "qa_passed":
    case "published":
    case "acknowledged":
    case "launched":
      return "ok";
    case "rejected":
    case "blocked":
    case "contradicted":
    case "prohibited":
    case "fail":
    case "qa_failed":
    case "high":
      return "bad";
    case "needs_review":
    case "draft":
    case "collecting_inputs":
    case "unresolved":
    case "pending":
    case "inferred":
    case "proposed":
    case "medium":
    case "not_run":
      return "warn";
    case "client_reported":
    case "publicly_observed":
    case "sent":
      return "info";
    default:
      return "";
  }
}

export function shortDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

export function relTime(iso: string): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return iso;
  const diff = Date.now() - then;
  const mins = Math.round(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.round(hrs / 24);
  return `${days}d ago`;
}

export function pct(n: number): string {
  return `${Math.round(n * 100)}%`;
}
