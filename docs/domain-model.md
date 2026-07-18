# Domain Model — Arc Layer

The domain core (`src/lib/domain`) is pure TypeScript with no I/O. It defines the
entities, the website workflow, the gate engine, the page state machine, handoff
generation, and agent-task generation.

## Entities (`types.ts`, persisted via `src/lib/db`)

- **Workspace** — the operating organization.
- **Project** — one website engagement; holds current stage/role, workflow
  status, and a `fields` map of structured answers keyed `${stageKey}.${fieldKey}`.
- **EvidenceItem** — raw material with type, source, reliability, verification,
  and service/geography relevance.
- **Claim** — a factual assertion with a classification (see below) and permitted
  usage. Unsafe classifications are visually distinct in the UI and blocked from
  site usage by a gate.
- **Decision** — a first-class record: question, decision, rationale, deciding
  role, supporting evidence, assumptions, downstream impact, approval state,
  revisions, and superseding link.
- **Deliverable** — role-owned output with a durable export `destination`,
  `format`, `version`, `status`, and explicit `approvalState`.
- **Page** — a first-class page object with audience/intent/CTA, production
  sub-statuses (copy/design/build/qa), and a lifecycle `state`.
- **Handoff** — the universal contract between roles (see §9 of the brief).
- **QaCheck** — category, severity, result, evidence, resolution.
- **ActivityRecord** — an append-only audit of creates/edits/approvals/exports.

## Classifications & states (`enums.ts`)

- **Claim status:** `verified · client_reported · publicly_observed · inferred ·
  unresolved · contradicted · prohibited`. The last three are "unsafe".
- **Deliverable status:** `not_started … draft · needs_review · approved ·
  rejected · blocked · superseded · complete`.
- **Approval state:** `pending · approved · rejected · superseded`.
- **Page state:** `proposed · approved · briefed · copy_drafted · copy_approved ·
  designed · build_ready · built · qa_failed · qa_passed · published`.

## Workflow (`workflow.ts`)

The `website-delivery` template has **15 ordered stages**, each owned by one core
role, each with an explicit completion **gate**, structured fields, deliverable
specs (with export destinations), and downstream role(s). Seven **supporting
roles** attach without a fixed position. Adding a workflow is pure data — no UI
changes.

## Gates (`gates.ts`)

Gates are declarative `GateCheck[]` evaluated against a `GateContext` assembled
from persisted records. Check kinds include field-present, deliverable-approved,
min-evidence, claims-classified, handoff-generated, per-page attribute presence,
page-state counts, and named custom checks (e.g. "no prohibited claims used as
fact", "no open critical QA"). `evaluateGate` is pure and deterministic;
`blockingReasons` and `summarizeProject` answer *"what is keeping this site from
shipping?"*

## Page state machine (`pageState.ts`)

A mostly-linear graph with a `qa_failed` loop. `transitionPage` throws a typed
`InvalidPageTransitionError` on illegal moves. `pageStateProgress` gives a
normalized 0–1 position for progress bars.

## Handoffs (`handoff.ts`)

`generateHandoffDraft(stageKey, ctx)` builds a handoff from live state: required
inputs from the stage's gate-required deliverables, decisions already made from
approved decisions, open questions from unresolved/contradicted claims, expected
outputs and completion criteria from the receiving stage. `handoffToYaml`
serializes the canonical contract; generation is deterministic.

## Agent task packets (`agentTask.ts`)

`generateAgentTaskPacket` assembles identity, objective, approved inputs, settled
decisions, open questions, constraints, **prohibited assumptions** (driven by
unsafe claims), files to inspect/modify, output contract, validation commands,
and completion criteria — so a coding agent never rediscovers strategy.

## Export (`export.ts`)

`buildExportTree(ctx)` → deterministic `ExportFile[]`; `writeExportTree` is safe
by default (skips differing existing files unless `overwrite`), and
`previewExportTree` is a dry run. See the ADR for the strategy.
