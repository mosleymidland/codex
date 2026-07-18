# Build Report — Arc Layer v0.1 (QA Lead)

This report records the state of the first version against the brief's Definition
of Done. It is written to be honest about what works, what is deferred, and what
is intentionally out of scope.

## Verification run

| Check | Command | Result |
| --- | --- | --- |
| Types | `npm run typecheck` | ✅ pass |
| Lint | `npm run lint` | ✅ pass (0 warnings) |
| Unit + integration tests | `npm run test` | ✅ 37 passing (6 files) |
| Production build | `npm run build` | ✅ 18 routes compiled |
| End-to-end (headless Chromium) | manual, see below | ✅ create → mutate → gate reacts → export |

Tests cover: domain/util, workflow integrity, gate evaluation (incl. the seeded
launch-ready project passing all 15 gates), handoff generation + YAML contract,
deterministic export + safe writes, page-state transitions, and **persistence
across close/reopen** of the SQLite file.

End-to-end (real browser via server actions): creating a project redirects to the
command center; adding evidence persists and renders; drafting then approving a
deliverable flips the engagement gate check to satisfied; adding a page and
previewing the export both work.

## Passed Definition-of-Done criteria

- ✅ Runs locally (Next.js + SQLite), lightweight, no paid cloud.
- ✅ Project data persists across restarts (verified by test + reseed).
- ✅ One website project moves through every major role (15 stages) — the
  demonstration contractor reaches launch-ready.
- ✅ Evidence captured; claims classified (with unsafe claims visually distinct
  and gate-enforced).
- ✅ Decisions recorded and approved with role, rationale, impact.
- ✅ Pages created and tracked through a validated lifecycle.
- ✅ Gates prevent careless progression (advance is disabled until the gate
  passes).
- ✅ Handoffs generated from live state; canonical YAML contract.
- ✅ Deliverables edited, versioned, and explicitly approved.
- ✅ Repository files previewed and exported deterministically and safely.
- ✅ Agent task packets generated (with prohibited assumptions).
- ✅ Build status tracked per page; QA recorded; launch readiness evaluated.
- ✅ Exported files are readable without Arc Layer (see `examples/`).
- ✅ Tests, lint, and production build pass; setup instructions in README.
- ✅ Architecture and domain model documented.

## Deferred (labeled honestly, not faked)

- **File uploads / screenshots** are referenced by path/URL (`localFileRef`), not
  binary-uploaded. The evidence model supports the reference; a binary upload UI
  is deferred.
- **Deliverable revision history** stores a `version` counter; a full per-version
  diff viewer is deferred.
- **Decision revisions/superseding** exist in the schema; the UI records approval
  transitions but not an inline revision editor yet.
- **Supporting-role attachment UI** — supporting roles exist in the model; a UI to
  attach them to specific decisions/reviews is deferred.
- **Analytics/measurement** is captured as deliverables and a gate; no live event
  pipeline (by design — Arc Layer specs the work, it doesn't run the site).

## Out of scope (§17 non-goals)

Billing, CRM, email marketing, client portal, native app, real-time collab,
complex permissions, cloud auth, generalized no-code builder, autonomous web
research, autonomous code execution, GBP/content-calendar/growth workflows. The
workflow engine is data-driven so a future GBP template can be added without
touching UI components.

## Risks & watchlist

- `better-sqlite3` is a native module; kept external to the Next bundle and out
  of the domain tests.
- Export determinism depends on sorted keys and no timestamps in content — guarded
  by a byte-identical test.

## Release recommendation

**Ship the first version.** The central loop is proven end-to-end: capture
evidence → make decisions → create page-level deliverables → pass gates →
generate handoffs → produce agent-ready build instructions → QA → record launch →
export a portable repository.
