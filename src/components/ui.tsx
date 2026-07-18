import { titleize, toneFor, type BadgeTone } from "@/lib/ui/format";

export function Badge({
  children,
  tone = "",
  dot = false,
}: {
  children: React.ReactNode;
  tone?: BadgeTone;
  dot?: boolean;
}) {
  return <span className={`badge ${tone} ${dot ? "dot" : ""}`.trim()}>{children}</span>;
}

/** Badge that colors itself from a status string. */
export function StatusBadge({ status, dot = true }: { status: string; dot?: boolean }) {
  return (
    <Badge tone={toneFor(status)} dot={dot}>
      {titleize(status)}
    </Badge>
  );
}

export function Progress({ value }: { value: number }) {
  return (
    <div className="progress" role="progressbar" aria-valuenow={Math.round(value * 100)} aria-valuemin={0} aria-valuemax={100}>
      <span style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%` }} />
    </div>
  );
}

export function Stat({ value, label }: { value: React.ReactNode; label: string }) {
  return (
    <div className="stat">
      <span className="value">{value}</span>
      <span className="label">{label}</span>
    </div>
  );
}

export function EmptyState({
  title,
  children,
}: {
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="empty">
      <div className="big">{title}</div>
      {children}
    </div>
  );
}

export function GateChecklist({
  checks,
}: {
  checks: { label: string; passed: boolean; detail: string }[];
}) {
  return (
    <div>
      {checks.map((c, i) => (
        <div className="check" key={i}>
          <span className={`icon ${c.passed ? "pass" : "fail"}`}>{c.passed ? "✓" : "!"}</span>
          <div>
            <div>{c.label}</div>
            <div className="detail">{c.detail}</div>
          </div>
        </div>
      ))}
    </div>
  );
}
