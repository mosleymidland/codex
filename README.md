# Arc Layer — Website Delivery OS

A **local-first operating system** for Mosley Midland Studio. Its first job:
convert a local home-service business from scattered evidence and unfinished
thinking into a **fully specified, built, tested, and shipped website** — while
documenting the process as you work.

Arc Layer is role-based process orchestration:

> **Role → inputs → decisions → deliverables → completion gate → handoff → next role**

It carries process memory for you: evidence, claims, decisions, approvals, page
readiness, gates, handoffs, and agent-ready repository artifacts for VS Code.
Arc Layer specifies and organizes the work — **VS Code and coding agents do the
implementation.** It does not replace the IDE.

## Why it exists

A website project starts as reviews, screenshots, client answers, competitor
notes, and uncertain claims. Arc Layer turns that into an engagement brief,
structured research, a classified claims register, strategy, positioning, an
offer, a sitemap, page briefs, approved copy, creative direction, a design
system, a technical spec, **agent task packets**, QA records, and launch docs —
exported as a readable, Git-friendly project repository.

## Quick start

```bash
npm install
npm run seed     # reset the database and load the demonstration contractor
npm run dev      # open http://localhost:3000
```

You'll land on the **Project index**. Open *Rivertown Heating & Air* to see a
complete, launch-ready project, or create your own from **New project**.

To see the exported repository without running the app, browse
[`examples/rivertown-heating-air-website/`](examples/rivertown-heating-air-website)
or regenerate it with `npm run export:sample`.

## Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Start the app locally on port 3000 |
| `npm run build` / `npm run start` | Production build / serve |
| `npm run seed` | Reset DB and load the demonstration contractor |
| `npm run db:reset` | Reset the DB to an empty schema |
| `npm run export:sample` | Seed (if empty) and export the sample repository |
| `npm run test` | Domain, gate, handoff, export, page-state, persistence tests |
| `npm run lint` / `npm run typecheck` | Lint / typecheck |
| `npm run verify` | typecheck + lint + test + build |

## Configuration

Copy `.env.example` to `.env` to override defaults:

- `ARC_LAYER_DB_PATH` — SQLite file (default `./data/arc-layer.db`)
- `ARC_LAYER_EXPORT_ROOT` — where project repositories export (default `./data/exports`)

## Screens

Project index · New project · **Command Center** (answers *"what is keeping this
website from shipping?"*) · Role Workspace (all 15 stages) · Evidence Library ·
Claims Register · Decision Log · Sitemap & Pages · Page Workspace · Handoffs ·
Deliverable Editor · Agent Task Packet · QA Workspace · Launch Workspace · Export
& Repository.

## Architecture

Next.js (App Router, TypeScript) · SQLite via `better-sqlite3` (operational
memory) · deterministic Markdown/YAML/JSON/CSV exporter (portable memory) · a
pure, exhaustively-tested domain core (workflow, gates, page state machine,
handoffs, agent tasks).

```
src/
  lib/
    domain/     # pure core: enums, types, workflow, gates, pageState, handoff, agentTask
    db/         # better-sqlite3 connection, migrations, repositories
    export/     # deterministic repository exporter (safe writes)
    seed/       # demonstration contractor
    ui/         # presentation helpers
  app/          # Next.js App Router screens + server actions
  components/   # shared server/client components
tests/          # vitest: domain, gates, handoff, export, pageState, persistence
scripts/        # db-reset, seed, export-sample
docs/           # ADR, domain model, build report
examples/       # a committed sample exported project repository
```

See [`docs/architecture-decision-record.md`](docs/architecture-decision-record.md),
[`docs/domain-model.md`](docs/domain-model.md), and
[`docs/build-report.md`](docs/build-report.md).

## Scope

The first product is the **website delivery** workflow. Google Business Profile,
CRM, automation, and growth workflows are intentionally **not** built — but the
workflow engine is data-driven so they can be added later as templates without
touching UI components. See §17 non-goals and the build report for what is
deferred vs. out of scope.
