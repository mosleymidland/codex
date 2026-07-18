"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export interface NavCounts {
  evidence: number;
  claims: number;
  decisions: number;
  pages: number;
  handoffs: number;
  qa: number;
}

const GROUPS: { label: string; items: { href: string; label: string; countKey?: keyof NavCounts }[] }[] = [
  {
    label: "Overview",
    items: [
      { href: "", label: "Command Center" },
      { href: "/roles", label: "Role Workspace" },
    ],
  },
  {
    label: "Knowledge",
    items: [
      { href: "/evidence", label: "Evidence", countKey: "evidence" },
      { href: "/claims", label: "Claims", countKey: "claims" },
      { href: "/decisions", label: "Decisions", countKey: "decisions" },
    ],
  },
  {
    label: "Production",
    items: [
      { href: "/pages", label: "Sitemap & Pages", countKey: "pages" },
      { href: "/deliverables", label: "Deliverables" },
      { href: "/handoffs", label: "Handoffs", countKey: "handoffs" },
    ],
  },
  {
    label: "Build & ship",
    items: [
      { href: "/tasks", label: "Agent Tasks" },
      { href: "/qa", label: "QA", countKey: "qa" },
      { href: "/launch", label: "Launch" },
      { href: "/export", label: "Export Repository" },
    ],
  },
];

export function ProjectSidebar({
  projectId,
  projectName,
  businessName,
  counts,
}: {
  projectId: string;
  projectName: string;
  businessName: string;
  counts: NavCounts;
}) {
  const pathname = usePathname();
  const base = `/projects/${projectId}`;

  return (
    <aside className="sidebar">
      <div className="brand">
        <span className="mark">Arc Layer</span>
      </div>
      <Link href="/" className="nav-link" style={{ marginBottom: 6 }}>
        ← All projects
      </Link>
      <div style={{ padding: "6px 8px 2px" }}>
        <div style={{ fontWeight: 600, fontSize: "0.9rem" }}>{projectName}</div>
        <div className="faint" style={{ fontSize: "0.78rem" }}>
          {businessName}
        </div>
      </div>

      {GROUPS.map((group) => (
        <div key={group.label}>
          <div className="nav-group-label">{group.label}</div>
          {group.items.map((item) => {
            const href = `${base}${item.href}`;
            const active =
              item.href === ""
                ? pathname === base
                : pathname === href || pathname.startsWith(`${href}/`);
            const count = item.countKey ? counts[item.countKey] : undefined;
            return (
              <Link key={item.href} href={href} className={`nav-link ${active ? "active" : ""}`}>
                <span>{item.label}</span>
                {count !== undefined ? <span className="count">{count}</span> : null}
              </Link>
            );
          })}
        </div>
      ))}
    </aside>
  );
}
