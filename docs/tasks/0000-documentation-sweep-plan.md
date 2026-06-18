# Documentation Sweep Plan

> **Status:** Planning / audit only. This document recommends actions; it does **not**
> execute them. No files were deleted, moved, or rewritten to produce it.
> **Date:** 2026-06-18 · **Branch:** `chore/refactor`
> **Owner decisions baked in:** (1) completed roadmap/refactor history is **deleted**
> (recoverable via git), not archived in-repo; (2) canonical structure targets
> **aggressive consolidation**.

## Executive summary

The repo carries ~150 tracked Markdown docs. The large majority are healthy and
worth keeping: onboarding (`README.md`), the AI/agent workflow (`docs/ai/**`),
the domain model (`docs/domains/**`), product intent (`docs/product/**`),
architecture (`docs/architecture/**`), the active engineering guides
(`docs/dev/{api-architecture,async-jobs-and-events,auth,files,operating-manual,seeding}.md`),
and the entire `infra/**` reference set (ADRs, ops runbooks, module READMEs).

The cleanup opportunity is concentrated and unambiguous:

- **~38 files are pure history** now that the refactor is verified-complete:
  `docs/refactor-plan/**` (29), the four large `docs/dev/*-opportunities` /
  `*-migration-plan` / `*-hardening-plan` docs, `docs/superpowers/**` (3),
  `docs/tasks/status-audit.md` (explicitly superseded), and
  `infra/docs/internal-api-and-ssr.md` (explicitly superseded by ADR 0010).
  Per owner decision these are **deleted** (git retains them).
- **One dominant stale theme** in active docs: the **domain-event relay is
  decommissioned**, but a few active guides still describe it as running. These
  need a light correction, not deletion.
- **Five domain docs** (`orders`, `templates`, `reports`, `briefing-pages`,
  `items` partial) describe **not-yet-shipped** behavior without a status marker,
  which can mislead implementers into treating forward-design as current baseline.
- **Aggressive consolidation** targets: fold `docs/pubsub-migration.md` into the
  canonical async doc; point `docs/architecture/hosting.md` at the infra overview;
  and create three missing canonical docs (environment variables, testing,
  app-security overview).

Generated artifacts (`ds-bundle/**`, `.ds-sync/**`, parts of `.design-sync/**`,
`packages/i18n2/**/paraglide` + `inlang` READMEs) are **out of scope** — they are
gitignored and/or tool-regenerated and must never be hand-edited.

`docs/specs/`, `docs/tasks/`, and `docs/designs/` are **protected**; only narrow,
optional/future flags are raised for them (Phase F).

## Current documentation inventory

Tracked Markdown was inventoried via:

```
find . -path "*/node_modules" -prune -o -path "./.git" -prune -o -name "*.md" -print | sort
git ls-files '*.md'
```

Buckets (tracked unless noted):

- **Root entrypoints (5):** `README.md`, `CLAUDE.md`, `AGENTS.md`,
  `apps/dashboard/CLAUDE.md`, `packages/ui/CLAUDE.md`.
- **docs/ index + misc (4):** `docs/README.md`, `docs/i18n.md`,
  `docs/adr/0001-i18n-package-direction.md`, `docs/storybook-component-checklist.md`.
- **docs/ai/** (12): 4 top-level + 8 `agents/*` workflow docs.
- **docs/architecture/** (4), **docs/product/** (4), **docs/domains/** (15).
- **docs/dev/** (10): 6 active guides + 4 historical planning docs.
- **docs/refactor-plan/** (29): refactor audit + second-pass review + phase docs.
- **docs/superpowers/** (3): agentic plans/specs.
- **docs/pubsub-migration.md** (1).
- **infra/** (~49): `README.md`, `adr/*` (10), `docs/*` (21), `bootstrap/README.md`,
  `live/**/README.md` (5), `modules/*/README.md` (16).
- **packages/** (4 tracked): `pubsub/README.md`, `ui/src/data-table/README.md`,
  `i18n2/project.inlang/README.md` (generated), `i18n2/src/paraglide/README.md` (generated).
- **Operational config (35, out of prose scope):** `.claude/agents/*` (17),
  `.claude/skills/*/SKILL.md` (8), `.claude/prompts/*` (1), `.agents/skills/*` (8),
  `.design-sync/NOTES.md` (1, tracked).
- **Served artifact:** `apps/web/public/llms.txt`.
- **Generated / untracked (excluded):** `ds-bundle/**` (README + ~52 `*.prompt.md`),
  `.ds-sync/**`, `.design-sync/.cache/**` — all gitignored.
- **Protected (counts):** `docs/specs/*.md` (37), `docs/specs/validation/*` (41,
  generated), `docs/tasks/**` (28 task dirs + this plan + `status-audit.md`),
  `docs/designs/**` (mostly PNG/HTML + 7 `.md`).

## Classification summary

| Classification | Count (approx, tracked, non-protected) |
|---|---:|
| KEEP | ~95 |
| KEEP_WITH_MINOR_UPDATE | ~10 |
| MERGE | 2 (+ consolidation proposals in canonical structure) |
| DELETE | 38 |
| GENERATED (out of scope, tracked) | 2 |
| GENERATED (out of scope, untracked) | ~55 |
| PROTECTED (specs/tasks/designs, not individually classified) | ~120+ |

## File-by-file classification

Bulk-similar healthy files are grouped into a single row (member lists given).
Risk = blast radius of the recommended action.

### Root + docs index — KEEP

| Path | Classification | Risk | Reason | Recommended action |
|---|---|---|---|---|
| `README.md` | KEEP_WITH_MINOR_UPDATE | low | Accurate onboarding entrypoint; correctly notes relay "present but dormant". But it links the four historical `docs/dev/*` planning docs slated for deletion. | Keep; update outbound links in Batch 6. |
| `CLAUDE.md` | KEEP | low | Current Claude entrypoint; links live to ENTRYPOINTS + operating-manual + skills. | None. |
| `AGENTS.md` | KEEP | low | Codex entrypoint; compatibility note + CI parity (`pnpm ai:check`) correct. | None. |
| `apps/dashboard/CLAUDE.md` | KEEP | low | Current UI guidance, v2.5 tokens, Storybook/MCP workflow. | None. |
| `packages/ui/CLAUDE.md` | KEEP | low | Design-system guide; token map + taxonomy match code. | None. |
| `docs/README.md` | KEEP_WITH_MINOR_UPDATE | low | Source-of-truth precedence + status labels; canonical index. | Keep; refresh index after deletions/merges (Batch 6). |
| `docs/i18n.md` | KEEP | low | Two-package i18n split documented; matches ADR 0001. | None. |
| `docs/adr/0001-i18n-package-direction.md` | KEEP | low | Accepted ADR with rationale + guardrails. | None. |
| `docs/storybook-component-checklist.md` | KEEP | low | Live checklist referenced by `CLAUDE.md` + `/ui-component-audit`. | None. |

### docs/ai/** (workflow) — KEEP (group)

| Path (group) | Classification | Risk | Reason | Recommended action |
|---|---|---|---|---|
| `docs/ai/{AGENTS,CONVENTIONS,ENTRYPOINTS,SPEC_TEMPLATE}.md` + `docs/ai/agents/{README,implementation-flow,full-spec-implementation-flow,parallel-coordination,review-flow,shared-agent-playbook,spec-generation-flow,task-generation-flow}.md` (12) | KEEP | low | Complete, mutually linked agent/workflow system; entry hierarchy enforced; canonical authorities marked (e.g. activity types). | None (minor: relay phrasing in `agents/README.md` + `shared-agent-playbook.md` already marked dormant — verify in Batch 4). |

### docs/architecture/** — KEEP, 1 MERGE

| Path | Classification | Risk | Reason | Recommended action |
|---|---|---|---|---|
| `docs/architecture/domains.md` | KEEP | low | Current DNS/zone map (prd + dev). | None. |
| `docs/architecture/frontend-apps.md` | KEEP | low | Two-frontend rationale; cites ADR 0010. | None. |
| `docs/architecture/seo-marketing.md` | KEEP | low | SEO/prerender model current. | None. |
| `docs/architecture/hosting.md` | MERGE | low | Overlaps `infra/docs/overview.md`. | Aggressive: reduce to a short pointer; fold unique content into `infra/docs/overview.md` (Batch 5). |

### docs/product/** — KEEP (group)

| Path (group) | Classification | Risk | Reason | Recommended action |
|---|---|---|---|---|
| `docs/product/{vision,glossary,mvp,core-flows}.md` (4) | KEEP | low | Canonical product intent + terminology + flows; high in source-of-truth precedence. `core-flows.md` describes some not-yet-shipped flows but that is intentional product scope. | None. |

### docs/domains/** — KEEP, 5 KEEP_WITH_MINOR_UPDATE

| Path | Classification | Risk | Reason | Recommended action |
|---|---|---|---|---|
| `activity, attendees, check-in, custom-fields, events, files, guestlists, partners, users-roles-and-permissions, workspaces` (10) | KEEP | low | Shipped domains; status markers + future-feature notes present and accurate. | None. |
| `docs/domains/orders.md` | KEEP_WITH_MINOR_UPDATE | med | Describes an **unshipped** order/portal system as "MVP" with no domain-level status banner; risk of being read as current baseline. Specs 0032/0033 exist but are unbuilt. | Add a "Status: planned / not yet built" banner near the top (Batch 4). Do **not** delete — core domain knowledge. |
| `docs/domains/templates.md` | KEEP_WITH_MINOR_UPDATE | med | Unshipped templates system described as current (spec 0031 foundation only). | Add status banner (Batch 4). |
| `docs/domains/reports.md` | KEEP_WITH_MINOR_UPDATE | med | Unshipped reporting described as current. | Add status banner (Batch 4). |
| `docs/domains/briefing-pages.md` | KEEP_WITH_MINOR_UPDATE | med | Unshipped briefing rendering described as current. | Add status banner (Batch 4). |
| `docs/domains/items.md` | KEEP_WITH_MINOR_UPDATE | med | Spec 0027 = item definitions only; assignment/allocation/issuing sections lack "future" markers. | Add section-level status markers (Batch 4). |

### docs/dev/** — split

| Path | Classification | Risk | Reason | Recommended action |
|---|---|---|---|---|
| `docs/dev/api-architecture.md` | KEEP | low | Current AppContext/DbProvider/repository reference. | None. |
| `docs/dev/files.md` | KEEP | low | Current local S3/dev upload guide. | None. |
| `docs/dev/seeding.md` | KEEP | low | Current seed workflow; matches `seed-data/`. | None. |
| `docs/dev/async-jobs-and-events.md` | KEEP_WITH_MINOR_UPDATE | med | Canonical async doc, but still details relay internals; relay is decommissioned. | Reconcile relay wording; receive merged content from `pubsub-migration.md` (Batches 3–4). |
| `docs/dev/auth.md` | KEEP_WITH_MINOR_UPDATE | low | Accurate; `CSRF_MODE=report-only` is a **current** owner-gated state (not stale). | Confirm "report-only is current/owner-gated" phrasing (Batch 4). |
| `docs/dev/operating-manual.md` | KEEP_WITH_MINOR_UPDATE | med | Canonical engineering rules; a few stale lines (worker "runs domain-event relay"; `@runsheet/events` listed without dormant note). `Node 24` gql CLI note is current/correct. | Reconcile relay + `@runsheet/events` notes (Batch 4). |
| `docs/dev/dashboard-frontend-refactor-opportunities.md` (1230 ln) | DELETE | low | Pre-refactor opportunities list; superseded by shipped work. Git-recoverable. | Delete (Batch 2); fix README link. |
| `docs/dev/frontend-ui-migration-plan.md` (929 ln) | DELETE | low | Pre-implementation UI migration roadmap; work landed. | Delete (Batch 2); fix README link. |
| `docs/dev/ui-extraction-opportunities.md` (727 ln) | DELETE | low | Pre-refactor extraction list; superseded (Tier-1 expansion shipped). | Delete (Batch 2); fix README link. |
| `docs/dev/storybook-hardening-plan.md` (468 ln) | DELETE | low | Storybook hardening plan; remaining items are Phase-5 deferred elsewhere. | Delete (Batch 2); fix README link. |

### docs/refactor-plan/** — DELETE (group, 29)

| Path (group) | Classification | Risk | Reason | Recommended action |
|---|---|---|---|---|
| All 29: `summary, claude-{review,validation-matrix,missed-opportunities,prioritized-roadmap,post-implementation-review}, phase-{0-validation,3-decisions,4-hardening,5-future-work}, api, auth, ci-cd, dashboard, database, dead-code, dependency-review, documentation, infra, observability, packages, performance, root-tooling, security, testing, ui, validation, web, worker` | DELETE | low–med | Self-described "documentation-only" refactor audit + second-pass review. Work is verified-complete (validation folder + git log). Owner-gated follow-ups (CSRF enforce, rate-limit `trustProxy`, origin protection) live in specs/validation, not here. | Delete in Batch 1. **Dependency:** `docs/specs/validation/0000-final-roadmap-audit.md` links into this folder — see Protected notes. |

### docs/superpowers/** — DELETE (group, 3)

| Path (group) | Classification | Risk | Reason | Recommended action |
|---|---|---|---|---|
| `plans/2026-06-01-validation-dashboard-refactor.md` (all steps `[x]`), `plans/2026-05-25-create-event-design-fidelity.md`, `specs/2026-05-12-seeder-workspace-invitations-design.md` (self-marked "completed/historical"; `seeding.md` is current source) | DELETE | low | Completed agentic plans/specs; superseded by shipped code + `docs/dev/seeding.md`. | Delete in Batch 1. Spot-check `2026-05-25` against shipped create-event code before deleting (low risk). |

### Other historical / superseded — DELETE

| Path | Classification | Risk | Reason | Recommended action |
|---|---|---|---|---|
| `docs/pubsub-migration.md` | MERGE → DELETE | med | Content is the **current** async model + manual recovery runbook (valuable), but lives at an oddly-named top-level path. | Aggressive: merge into `docs/dev/async-jobs-and-events.md`, then delete (Batch 3). |
| `docs/tasks/status-audit.md` | DELETE | low | Explicitly **superseded** by `docs/specs/validation/` (per that folder's README); referenced only by the folder that supersedes it. Not a task file. | Delete (Batch 1). |
| `infra/docs/internal-api-and-ssr.md` | DELETE | low | Header: "Status: superseded by ADR 0010"; the SSR endpoint was never built. | Delete (Batch 2). |

### infra/** (rest) — KEEP

| Path (group) | Classification | Risk | Reason | Recommended action |
|---|---|---|---|---|
| `infra/README.md`, `infra/adr/*` (10) | KEEP | low | Current entrypoint + immutable decision history (ADR 0010 latest). | None. |
| `infra/docs/*` except `internal-api-and-ssr.md` (20) | KEEP / 1 KEEP_WITH_MINOR_UPDATE | low | Operational + architecture references, current. `pubsub-worker.md` → minor relay-status clarification. `implementation-roadmap.md` / `open-questions.md` still valid (Phase 7 in progress). | `overview.md` receives merged `hosting.md` content (Batch 5); `pubsub-worker.md` minor note (Batch 4). |
| `infra/bootstrap/README.md`, `infra/live/**/README.md` (6) | KEEP | low | Operational Terragrunt guides; match implemented stacks. | None. |
| `infra/modules/*/README.md` (16) | KEEP | low | All substantive usage docs (inputs/outputs); no stubs. | None. |

### packages/** — KEEP / GENERATED

| Path | Classification | Risk | Reason | Recommended action |
|---|---|---|---|---|
| `packages/pubsub/README.md` | KEEP_WITH_MINOR_UPDATE | low | Canonical package API ref; clarify relay is inactive (no producers), not deprecated. | Minor note (Batch 4). |
| `packages/ui/src/data-table/README.md` | KEEP | low | Architectural boundary doc; current. | None. |
| `packages/i18n2/project.inlang/README.md` | GENERATED | n/a | Inlang tool artifact (self-marked generated). | Exclude from sweep; never hand-edit. |
| `packages/i18n2/src/paraglide/README.md` | GENERATED | n/a | Paraglide compiler output ("auto-generated"). | Exclude from sweep. |

### Operational config + served artifacts — KEEP (out of prose scope)

| Path (group) | Classification | Risk | Reason | Recommended action |
|---|---|---|---|---|
| `.claude/agents/*` (17), `.claude/skills/*/SKILL.md` (8), `.claude/prompts/*` (1), `.agents/skills/*` (8) | KEEP | low | Operational agent/skill config with CI-enforced Codex twins (`pnpm ai:check`). Not prose docs. | None — but verify `runsheet-worker-async-implementer` does not overstate the relay (Batch 4). |
| `.design-sync/NOTES.md` | KEEP | low | Tracked operational notes for design-sync runs; current. | None. |
| `apps/web/public/llms.txt` | KEEP | low | Served `llms.txt` marketing artifact; updated with product, not docs sweep. | None. |

### Generated / untracked — out of scope (no action)

| Path (group) | Classification | Reason |
|---|---|---|
| `ds-bundle/**` (README + ~52 `*.prompt.md`) | GENERATED (untracked) | Gitignored (`.gitignore:50`); regenerated from `@runsheet/ui` by design-sync. Never hand-edit. |
| `.ds-sync/**`, `.design-sync/.cache/**` | GENERATED (untracked) | Gitignored (`.gitignore:49,53`). Tool cache/output. |

## Stale-reference findings

Scanned with `rg` over tracked Markdown. (Term list per the sweep brief.)

| Term / theme | Files (active docs that need action in **bold**) | Current / stale / forward-seam | Recommended action |
|---|---|---|---|
| **domain-event relay / `domain_events`** (relay is decommissioned, WP-01/WP-21) | **`docs/dev/operating-manual.md`**, **`docs/dev/async-jobs-and-events.md`**, **`packages/pubsub/README.md`** (clarify inactive), **`infra/docs/pubsub-worker.md`** (minor), **`.claude/agents/runsheet-worker-async-implementer.md`** (verify); already-correct: `README.md`, `docs/ai/ENTRYPOINTS.md`, `docs/ai/agents/*`, `docs/pubsub-migration.md`; to-be-deleted: `docs/refactor-plan/*` | Mixed: a few **stale**, most **current/compatibility** | Reconcile active docs to "relay decommissioned / scaffolding inactive" (Batch 4). |
| `CSRF_MODE` / `report-only` | `docs/dev/auth.md`, `docs/dev/operating-manual.md`, specs 0018/0020/0021 | **Current** (owner-gated state, enforce-flip pending) | No change beyond confirming wording labels it current/owner-gated (Batch 4). |
| `attendoor` rebrand | (none) | n/a | None — already clean. |
| `Node 24` gql.tada CLI crash | `docs/dev/operating-manual.md` | **Current** known limitation | Keep. |
| `push-only` / `no poller fallback` / outbox backstop | `docs/pubsub-migration.md`, `docs/dev/async-jobs-and-events.md`, `packages/pubsub/README.md` | **Current** | Keep; consolidate into async doc (Batch 3). |
| `status-audit` references | only within `docs/specs/validation/*` (which supersede it) | **Stale** target | Delete `docs/tasks/status-audit.md` (Batch 1). |
| `gql.tada` | `README.md`, `docs/ai/shared-agent-playbook.md`, many specs | **Current** | Keep. |
| `briefing_template_id`, `partner orders`, `external portal`, `event templates` | `docs/domains/{orders,templates,briefing-pages,items,guestlists}.md`, `docs/product/*` | **Forward-seam** (specs exist, code unbuilt) | Add status banners to the five domain docs (Batch 4). |

## Proposed canonical documentation structure (aggressive consolidation)

| Topic | Canonical home | Action |
|---|---|---|
| Onboarding / local development | `README.md` (entry) + **new** `docs/dev/local-development.md` | Create: consolidate quick-start + `seeding.md` + local-dev portions of `files.md` into one local-dev guide; keep `seeding.md`/`files.md` as deep-dives or fold fully. |
| Architecture overview | `docs/architecture/` + `infra/docs/overview.md` | Keep; merge `architecture/hosting.md` → `infra/docs/overview.md` (pointer left behind). |
| Deployment & operations | `infra/docs/{operations,cloud-run-deploy-runbook,releases-and-versioning,ci-cd}.md` | Keep; optionally fold runbook into `operations.md`. |
| Infrastructure | `infra/README.md` + `infra/docs/overview.md` | Keep. |
| Environment variables | **new** `docs/dev/environment-variables.md` | Create: single env reference (currently scattered across `README`, `infra/docs/environments.md`, `secrets-sops.md`). |
| Security (app) | **new** `docs/dev/security.md` (or a promoted section of `operating-manual.md`) | Create/promote: authz model, workspace isolation, CSRF, tokens, rate-limit; link specs 0021. |
| Async jobs / outbox / pubsub | `docs/dev/async-jobs-and-events.md` (canonical) | Merge `docs/pubsub-migration.md` in; cross-link `infra/docs/pubsub-worker.md` + `packages/pubsub/README.md`. |
| Email | section in `docs/dev/async-jobs-and-events.md` + specs 0010/0019 | Keep as-is; optional `docs/dev/email.md` later (low priority). |
| Billing | specs 0020/0022 (canonical); optional `docs/dev/billing.md` later | No immediate doc; flag as future. |
| Auth | `docs/dev/auth.md` + specs 0011/0012/0017/0018/0021/0023 | Keep. |
| Permissions / roles | `docs/domains/users-roles-and-permissions.md` + `docs/ai/CONVENTIONS.md` | Keep. |
| Event / attendee domain model | `docs/domains/**` | Keep (+ status banners). |
| Check-in / issuing | `docs/domains/{check-in,items}.md` + spec 0035 | Keep. |
| API conventions | `docs/dev/api-architecture.md` + `docs/ai/CONVENTIONS.md` | Keep. |
| Frontend conventions | `apps/dashboard/CLAUDE.md` + `packages/ui/CLAUDE.md` + `docs/architecture/frontend-apps.md` + `docs/designs/design-system.md` | Keep. |
| Database / migrations | section of `operating-manual.md` + `/runsheet-db-migration` skill | Keep; optional `packages/database/README.md` later. |
| Testing | **new** `docs/dev/testing.md` | Create: consolidate test commands, integration-test DB setup (`TEST_DATABASE_URL` / disposable PG), Storybook test runner. |
| Agent / Claude workflow | `docs/ai/ENTRYPOINTS.md` + `operating-manual.md` + `.claude/**` | Keep. |

## Recommended cleanup batches

Small, PR-safe, ordered so deletions precede consolidations and link-fixes come last.

### Batch 1 — Delete completed roadmap/refactor history
- **Files:** `docs/refactor-plan/**` (29), `docs/superpowers/**` (3), `docs/tasks/status-audit.md` (1).
- **Action:** delete (git-recoverable).
- **Reason:** verified-complete, superseded by shipped code + validation folder.
- **Risk:** low–med (inbound link from `docs/specs/validation/0000-final-roadmap-audit.md` into refactor-plan — accept dangling link in the generated/disposable validation folder, or handle validation in Phase F same effort).
- **Verify:** `rg -n "refactor-plan|superpowers|status-audit" --glob '*.md'` shows no remaining inbound links from KEEP docs.
- **Commit:** `docs: remove completed refactor-plan, superpowers, and status-audit history`

### Batch 2 — Delete superseded planning docs + fix README links
- **Files:** `docs/dev/{dashboard-frontend-refactor-opportunities,frontend-ui-migration-plan,ui-extraction-opportunities,storybook-hardening-plan}.md` (4), `infra/docs/internal-api-and-ssr.md` (1); edit `README.md` (+ any infra cross-refs).
- **Action:** delete + update inbound links.
- **Risk:** low–med (`README.md` links these).
- **Verify:** `rg -n "frontend-ui-migration-plan|ui-extraction-opportunities|storybook-hardening-plan|dashboard-frontend-refactor-opportunities|internal-api-and-ssr" --glob '*.md'` → empty.
- **Commit:** `docs: remove superseded planning docs and fix inbound links`

### Batch 3 — Consolidate async/pubsub docs
- **Files:** merge `docs/pubsub-migration.md` → `docs/dev/async-jobs-and-events.md`; delete `docs/pubsub-migration.md`; add cross-links from `infra/docs/pubsub-worker.md` + `packages/pubsub/README.md`.
- **Risk:** med (content merge — preserve the manual recovery runbook).
- **Verify:** `rg -n "pubsub-migration" --glob '*.md'` → empty; async doc retains runbook section.
- **Commit:** `docs: consolidate pubsub-migration into async-jobs-and-events`

### Batch 4 — Reconcile stale active docs + add domain status banners
- **Files:** `docs/dev/operating-manual.md`, `docs/dev/async-jobs-and-events.md`, `packages/pubsub/README.md`, `infra/docs/pubsub-worker.md`, `.claude/agents/runsheet-worker-async-implementer.md` (+ Codex twin via `pnpm ai:check`) — relay-decommissioned wording; `docs/dev/auth.md` — confirm CSRF report-only labeled current/owner-gated; `docs/domains/{orders,templates,reports,briefing-pages,items}.md` — add "Status: planned / not yet built" banners.
- **Risk:** low–med (content edits; one agent-config file has a CI-enforced twin).
- **Verify:** `rg -n "domain-event relay" docs/dev packages/pubsub infra/docs` shows only "decommissioned/inactive" phrasing; `pnpm ai:check` passes.
- **Commit:** `docs: reconcile relay-decommissioned wording and mark unshipped domains`

### Batch 5 — Create missing canonical docs + hosting merge
- **Files:** create `docs/dev/environment-variables.md`, `docs/dev/testing.md`, `docs/dev/security.md` (or promote section), `docs/dev/local-development.md`; merge `docs/architecture/hosting.md` → `infra/docs/overview.md` (leave pointer).
- **Risk:** med (new canonical docs; content authored from existing scattered sources — no invented behavior).
- **Verify:** new docs link only to existing, current sources; `docs/README.md` index updated.
- **Commit:** `docs: add canonical env/testing/security/local-dev guides and merge hosting`

### Batch 6 — Root onboarding + doc index refresh
- **Files:** `README.md`, `docs/README.md`.
- **Action:** update quick-start + index to reflect deletions/merges; preserve precedence hierarchy.
- **Risk:** low.
- **Verify:** all relative links resolve (`rg -n "\]\(.*\.md" docs/README.md` cross-checked against `git ls-files`).
- **Commit:** `docs: refresh onboarding and documentation index`

### Batch 7 — Junk + final link-check
- **Files:** `docs/designs/.DS_Store`, `docs/designs/attendees/.DS_Store` (delete; should also be gitignored), repo-wide Markdown link check.
- **Risk:** low.
- **Verify:** `git ls-files '*.DS_Store'` → empty; link-check passes.
- **Commit:** `chore(docs): remove stray .DS_Store and fix dangling links`

### Batch 8 (optional / future, owner-gated) — Protected docs (Phase F)
- See Protected docs notes. Not part of the immediate sweep.

## Protected docs notes

`docs/specs/`, `docs/tasks/`, `docs/designs/` are preserved by default. Narrow,
**optional/future** flags only:

- **`docs/specs/validation/` (41 files, generated 2026-06-17):** regenerable
  point-in-time snapshot ("all 35 specs validated"). Future option: delete (regenerate
  on demand) or keep as a frozen snapshot. **Owner-gated; default keep-for-now.**
  Note: if Batch 1 deletes `docs/refactor-plan/`, `0000-final-roadmap-audit.md`
  gains dangling links — acceptable for a disposable snapshot, or co-delete here.
- **`docs/specs/*.md` (37):** keep. Validation already reconciled status drift; no
  spec should be deleted. A few describe later-spec evolution — that's expected.
- **`docs/tasks/**` (28 completed task dirs):** completed implementation task files
  could be deleted/archived later for leanness (owner-gated, low priority). Keep now.
- **`docs/designs/**`:** mostly PNG/HTML design references — keep. Candidates for
  future pruning: `docs/designs/attendees/{component-inventory,storybook-notes}.html`
  may be superseded (the attendees Items tab was removed; allocation moved to
  Overview). Verify against current UI before any future removal.

## Do-not-touch / preserve list

- All `docs/specs/**`, `docs/tasks/**` (task files), `docs/designs/**` — protected.
- Generated/untracked: `ds-bundle/**`, `.ds-sync/**`, `.design-sync/.cache/**`,
  `packages/i18n2/**/{paraglide,project.inlang}/README.md` — never hand-edit.
- Operational config: `.claude/**`, `.agents/**` — edit only with the CI twin
  (`pnpm ai:check`); not part of the prose sweep except the one relay-wording fix.
- `apps/web/public/llms.txt` — served artifact; out of docs-sweep scope.
- Active engineering guides + ADRs + infra module READMEs — KEEP.

## Open questions for owner

1. **`docs/specs/validation/` snapshot:** delete (regenerable) or keep as a frozen
   record? (Affects whether Batch 1's deletion of `docs/refactor-plan/` should also
   co-delete `0000-final-roadmap-audit.md` to avoid dangling links.)
2. **Completed `docs/tasks/**` dirs:** prune for leanness now, or keep indefinitely?
3. **New canonical docs (Batch 5):** confirm the four targets
   (`environment-variables`, `testing`, `security`, `local-development`) and whether
   `security` should be a standalone doc or a promoted `operating-manual.md` section.
4. **Superseded design HTML** under `docs/designs/attendees/`: confirm removal is in
   scope for a future pass.

## Suggested next implementation prompt

> Execute the documentation cleanup defined in
> `docs/tasks/0000-documentation-sweep-plan.md`, one batch per PR/commit in order
> (Batches 1→7; Batch 8 only if the owner approves). Hard rules: rely on git history
> for deletions (no in-repo archive); do not touch `docs/specs/**`, `docs/tasks/**`
> (task files), or `docs/designs/**` except the explicitly listed items; never edit
> generated/gitignored artifacts; run `pnpm ai:check` after any `.claude/**` edit;
> after each batch run the batch's verification commands and a repo-wide Markdown
> link check; do not invent product behavior when authoring the new canonical docs —
> source only from existing current docs and code. Commit with the messages given in
> each batch; do not push or open PRs unless asked.
