# Architecture Decision Record — Arc Layer

**Status:** Accepted · **Role:** Principal Software Architect · **Date:** 2026

Arc Layer is a local-first operating system whose first job is to move a local
home-service business from scattered evidence to a shipped website. This ADR
records the architecture chosen for the first version and why.

---

## 1. Architecture selected

**A local full-stack Next.js (App Router, TypeScript) application, backed by an
embedded SQLite database (`better-sqlite3`) for operational memory and a
deterministic filesystem exporter for portable project memory.**

- **UI + server in one process:** Next.js App Router. Server Components read the
  database directly; mutations run through Server Actions. The operator uses it
  in a browser at `http://localhost:3000`.
- **Operational store:** a single SQLite file (`data/arc-layer.db`), accessed
  synchronously through `better-sqlite3`. Migrations are an ordered, append-only
  list applied on open.
- **Portable store:** a deterministic exporter turns live project state into a
  readable Markdown/YAML/JSON/CSV repository under `data/exports/<slug>/` (or a
  chosen `repositoryPath`).
- **Domain core:** a pure, dependency-light TypeScript layer (`src/lib/domain`)
  holds the workflow, roles, gates, page state machine, handoff generation, and
  agent-task generation. It has **no I/O**, so it is fast and exhaustively
  unit-testable.

## 2. Options considered

| Option | Verdict | Reasoning |
| --- | --- | --- |
| **Next.js + SQLite (chosen)** | ✅ | One process, real filesystem + DB access on the server, lightweight, trivial to inspect in VS Code, a clear path to a hosted version later. |
| Vite/React SPA + separate Node/Express API | ➖ | Works, but two processes and hand-rolled routing/build for no gain over Next's integrated model. |
| **Tauri** (Rust shell) | ❌ | Adds a Rust toolchain and packaging burden. The product is a browser UI over local data; a native shell buys nothing yet. Reconsider only if we need OS-level integration or signed desktop distribution. |
| **Electron** | ❌ | Heavy runtime, large footprint, more security surface. Not justified for a single-user local tool. |
| Postgres / hosted DB | ❌ | Violates "no paid cloud", "lightweight", and "easy to back up". SQLite is a single file. |
| Pure filesystem (no DB) | ❌ | Loses relational queries, transactions, and integrity for evidence/claims/decisions/pages. The DB is operational memory; the filesystem is the *output*, not the primary store. |
| `node:sqlite` (built-in) | ➖ | Promising and zero-dependency, but still flagged/experimental on Node 22; `better-sqlite3` is battle-tested and synchronous. Easy to migrate to later behind the repository layer. |

## 3. Data-storage model

- **SQLite is the source of truth while working.** Tables: `workspaces`,
  `projects`, `stage_runs`, `evidence`, `claims`, `decisions`, `deliverables`,
  `pages`, `handoffs`, `qa_checks`, `activity`, plus a `_migrations` ledger.
- Array/record fields are stored as JSON text and (de)serialized only in the
  repository layer (`src/lib/db/repositories.ts`), keeping mappers in one place.
- Foreign keys cascade from `projects`, so deleting a project is clean.
- WAL journal mode for durability and concurrent reads.

## 4. Filesystem strategy

- The **exporter** (`src/lib/export/export.ts`) builds an in-memory file tree
  from a `GateContext`, then writes it. It is **deterministic**: object keys are
  sorted, no timestamps leak into content, and files are deduplicated and sorted
  by path. Re-exporting unchanged state produces byte-identical files.
- **Safe by default:** existing files with different content are reported as
  `skipped_exists` and left untouched unless the operator explicitly chooses
  "overwrite". Identical files are `unchanged`. A dry-run preview is available.
- Generated Markdown/YAML files carry a visible header marking them as generated.

## 5. Project export strategy

The exported repository mirrors §12 of the brief: `arc-layer/` operational
snapshot, discipline folders (`engagement/`, `research/`, … `launch/`),
`architecture/page-briefs/`, `tasks/` agent packets, and a root `AGENTS.md` that
tells a coding agent where to start and what not to re-decide. A full sample
lives in [`examples/rivertown-heating-air-website/`](../examples/rivertown-heating-air-website).

## 6. Local development

```bash
npm install
npm run seed          # reset + load the demonstration contractor
npm run dev           # http://localhost:3000
```

Other scripts: `npm run test`, `npm run lint`, `npm run typecheck`,
`npm run build`, `npm run export:sample`, `npm run db:reset`, `npm run verify`.

## 7. Future migration path

- **Hosted version:** the repository layer already takes an explicit DB handle.
  Swapping `better-sqlite3` for a server DB (e.g. libSQL/Turso or Postgres) is
  contained to `src/lib/db`. The domain core and exporter are storage-agnostic.
- **Multi-user:** add a real `workspaces`/auth boundary; the schema already keys
  projects to a workspace.
- **New workflows (e.g. GBP):** the workflow is data (`src/lib/domain/workflow.ts`).
  Adding a template does not touch UI components — screens render from the
  workflow definition.

## 8. Risks

- **Native module:** `better-sqlite3` compiles a native binary. Mitigated by it
  being external to the Next bundle (`serverExternalPackages`) and by keeping the
  domain/gate/export tests free of any DB dependency.
- **Server Actions + native module:** actions run server-side only; DB modules
  are never imported by client components.
- **Single-file DB:** great for local use, but concurrent writers are not a
  goal. Acceptable for a single operator.

## 9. Assumptions

- One operator, one machine, at a time (MacBook Air M1, 16 GB, macOS + VS Code).
- Implementation work happens in VS Code with a coding agent; Arc Layer does not
  replace the IDE or execute code.
- No paid cloud service is required to run the first version.
