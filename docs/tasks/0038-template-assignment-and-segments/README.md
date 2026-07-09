# 0038 — Template Assignment, Guestlists, and Segments — Tasks

Status: **planned (tasks created)**. **0038A (tasks 01–08) is independently buildable** after spec
approval. **Task 09 is the segment validation gate.** **Tasks 10–11 are BLOCKED** until task 09 records
explicit owner decisions for **OQ-B**.

## Spec

[`docs/specs/0038-template-assignment-and-guestlist-segment-matching.md`](../../specs/0038-template-assignment-and-guestlist-segment-matching.md)
— reconciled to merged 0037 code (seam `resolveBriefingTemplateForAttendee`, existing render-time
evaluator `evaluate-condition.ts`, partial-unique-index uniqueness, `docs/domains/` paths).

## Overview

Templates are matched to viewers only by `guestlists.briefing_template_id`. 0038 adds
`template_assignments` (the **only** source of truth) + a precedence resolver, **migrates and removes**
the legacy column (clean refactor — backfill existing values into guestlist-level assignments, then drop
the column + FK in the same 0038A pass; **no** dual-read / dual-write / compat field / fallback /
divergence / column-rollback), and introduces an optional, **validation-pending** per-guestlist
`segment` concept. It **upgrades** 0037's resolution by replacing **only the body** of the single seam —
the external endpoint, render model, and `apps/external` are unchanged in 0038A.

## Staged map

```
0038A  assignments, no segments; legacy column removed (tasks 01–08)
  │
  ▼
task 09  SEGMENT VALIDATION GATE (OQ-B)   ← hard stop
  │
  ▼
0038B  segments + attendees.segment_id (task 10, BLOCKED)
  │
  ▼
0038C  segment-aware assignment + condition source (task 11, BLOCKED)
```

> The legacy `guestlists.briefing_template_id` column is removed **in 0038A** — there is no deferred
> cleanup phase.

## Gates (hard)

- **OQ-A — event-default exposure (does not block 0038A).** 0038A ships the event-default *slot* + the
  `disabled` opt-out, but event-default is **mechanically off for briefing**: the resolver's
  `includeEventDefault` flag **defaults to `false`**, the briefing seam never enables it, and the
  dashboard event-default row is **disabled + explained** (no global toggle). Enabling inherit-by-default
  is a **separate later owner-approved change** — never ship automatic external exposure.
- **OQ-B — segment validation (blocks 10–11).**
  > **Segment gate rule (verbatim):** *Tasks 10 and 11 MUST NOT be started, implemented, estimated as
  > implementation-ready, or partially coded until task 09 records explicit owner decisions for OQ-B.*

## Task order

| # | Task file | Layer | Scope | Sub | Deps |
|---|---|---|---|---|---|
| 01 | [01-spec-reconciliation-and-domain-docs.md](01-spec-reconciliation-and-domain-docs.md) | docs | Domain-doc reconciliation targets (column removed) | 0038A | — |
| 02 | [02-assignment-data-model-and-clean-migration.md](02-assignment-data-model-and-clean-migration.md) | db | `template_assignments` + `assignment_mode`; backfill + **drop legacy column + FK** | 0038A | 01 |
| 03 | [03-assignment-repositories-and-resolver.md](03-assignment-repositories-and-resolver.md) | backend | Slot repo + generic `resolveTemplate` (**no legacy fallback**) | 0038A | 02 |
| 04 | [04-remove-guestlist-briefing-template-column-and-usages.md](04-remove-guestlist-briefing-template-column-and-usages.md) | backend + gql + fe | **Remove** `briefing_template_id` / `briefingTemplateId` + all usages | 0038A | 02, 03, 05, 06 |
| 05 | [05-briefing-seam-swap.md](05-briefing-seam-swap.md) | backend | Seam body delegates to `resolveTemplate`; source logging (no fallback) | 0038A | 03 |
| 06 | [06-assignment-api-and-permissions.md](06-assignment-api-and-permissions.md) | backend + gql | `set/clear/list` gated by `event.templates.manage`; activity | 0038A | 02, 03 |
| 07 | [07-dashboard-assignment-ui-and-archive-impact.md](07-dashboard-assignment-ui-and-archive-impact.md) | frontend | Assignment matrix (old selector removed) + disabled event-default row + archive-impact | 0038A | 06 |
| 08 | [08-seed-data-and-tests.md](08-seed-data-and-tests.md) | all | Seed assignments directly + unit/integration (backfill, no-legacy, isolation, search) | 0038A | 02–07 |
| 09 | [09-segments-validation-gate.md](09-segments-validation-gate.md) | decision | Answer OQ-B; record in Approval Record | gate | — |
| 10 | [10-segments-model-and-crud-blocked.md](10-segments-model-and-crud-blocked.md) | **BLOCKED** | `segments` + `attendees.segment_id` + CRUD | 0038B | 09 |
| 11 | [11-segment-aware-assignment-and-conditions-blocked.md](11-segment-aware-assignment-and-conditions-blocked.md) | **BLOCKED** | segment precedence + condition source | 0038C | 09, 10 |

## Dependency graph

```
01 ─► 02 ─► 03 ─┬─► 05 ─┐
                ├─► 06 ─┴─► 04 ─► 08
                        └─► 07 ─► 08

09 (gate) ─► 10 ─► 11        (BLOCKED until 09 records OQ-B)
```

> 04 (remove column + usages) runs **after** 05 (seam off the column) and 06 (assignment API replaces
> the field), and **lands together with** 02's drop migration so the build stays green.

## Suggested sequence (0038A)

1. **01** Record domain-doc reconciliation targets (column removed; applied with the implementation).
2. **02** `template_assignments` + enum + **backfill + drop column** — backfill/drop SQL authored by the user.
3. **03** Slot repo + generic `resolveTemplate` (no legacy fallback; event-default excluded by default).
4. **05 / 06** Seam swap (off the column) **and** assignment API/permissions/activity (parallel after 03).
5. **04** Remove `briefing_template_id` + all usages (after 02/03/05/06; lands with 02's migration).
6. **07** Dashboard matrix + archive-impact (after 06; old guestlist selector removed in 04).
7. **08** Seed assignments directly + full unit/integration suite (after 02–07).

## Guardrails / safety (global — repeated per task)

- **No event-default external exposure by default** (OQ-A mechanically off).
- **Remove `guestlists.briefing_template_id`** (column + FK) in 0038A after backfill — clean refactor;
  **no** dual-read, dual-write, computed compat field, `FEATURE_LEGACY_FALLBACK`, divergence check, or
  app-level column-rollback.
- **Do NOT implement segments before OQ-B** (tasks 10–11 blocked).
- **Never expose `access_key`** in GraphQL/exports/logs (0037 invariant; 0038 touches nothing here).
- **No order/partner targets** in `template_assignments` v1.
- **No `briefing_pages` table.**
- **Keep the 0037 contract stable** — seam signature + `ResolveTemplateResult` shape, the external
  endpoint, render model, and `apps/external` are unchanged in 0038A.
- **Migrations are write-fenced** — schema via `drizzle-kit generate`; the **backfill + column-drop SQL
  body is authored/approved by the user**; never hand-edit `migrations/**`.
- **Rollback = git/db rollback** during active development, not an app-level compatibility mechanism.
- **Workspace isolation** on every new row and read.

## Cross-spec dependencies

- **0031 (Templates):** owns `templates`, `template_type` (`briefing_page|order_page|attendee_email|order_email`), `template_status` (`active|archived`), `event.templates.manage`, and the validation catalogs (`condition-catalog.ts`, `evaluate-condition.ts` lives in the 0037 briefing renderer).
- **0026 (Guestlists):** owns `guestlists.briefing_template_id` (**removed** in 0038A; values backfilled into assignments) + `guestlist.custom_fields.view/manage` (the mirror for `guestlist.segments.*` in 0038B).
- **0037 (Briefing):** owns the single seam `resolveBriefingTemplateForAttendee` and the render-time evaluator `evaluate-condition.ts`. 0038 swaps only the seam body and (0038C) adds one evaluator branch.
- **0029 (Attendees):** owns the attendee create/update + change-guestlist path (extended in 0038B for `segment_id`).
- **0032/0033 (Partner orders):** order/partner targets — **excluded** from `template_assignments` v1 (OQ-J; resolved in `0032` via a direct `orders.portal_template_id` selector).

## Verification commands

> This task set is **docs-only**; the commands below are for the **future implementation** passes, recorded here, **not run** during task authoring.

```bash
pnpm db:generate && pnpm db:check        # schema DDL (backfill + drop SQL authored by user)
pnpm codegen && pnpm codegen:check       # GraphQL types in sync
pnpm typecheck && pnpm lint
pnpm test                                # unit
TEST_DATABASE_URL=postgres://…:55432/… pnpm test:integration
pnpm verify                              # full gate
# post-0038A removal proof:
grep -rn "briefing_template_id\|briefingTemplateId\|FEATURE_LEGACY_FALLBACK\|legacy_column" packages apps  # expect: migration/backfill history only
pnpm run all:fix                         # then commit (per-phase workflow)
```

## Completion checklist (0038A)

- [ ] Domain-doc reconciliation targets recorded (01); applied with the implementation (column removed).
- [ ] `template_assignments` + `assignment_mode` + 3 partial unique indexes + 2 CHECKs; backfill into assignments; **`guestlists.briefing_template_id` column + FK dropped** (02).
- [ ] Slot repo + generic `resolveTemplate` (workspace-scoped, `disabled` stop, unusable fall-through, `includeEventDefault=false`, source logging, **no legacy fallback**) (03).
- [ ] `briefing_template_id` / `briefingTemplateId` **removed** from schema, repo, GraphQL, mapper, mutations, dashboard, tests — no compat field; build green (04).
- [ ] Seam body delegates to `resolveTemplate`; signature/return stable; `index.ts`/endpoint/render/external untouched; **no legacy fallback** (05).
- [ ] `setTemplateAssignment`/`clearTemplateAssignment`/list gated by `event.templates.manage`; `template.assignment_set/cleared` activity; no order/partner target (06).
- [ ] Assignment matrix: per-guestlist set/clear/disable; **event-default row disabled + explained**; resolved/inherited display; archive-impact warning; old guestlist selector gone (07).
- [ ] Seed assignments directly + unit/integration green: backfill→column-removed, no legacy fallback, workspace isolation, seam-preserves-0037, event-default-excluded, activity, no raw-key, search/removal clean (08).

## Definition of done (0038A)

- [ ] `pnpm verify` green; integration green with `TEST_DATABASE_URL`.
- [ ] `guestlists.briefing_template_id` is **removed** (column + FK); a repo-wide search finds **no live `briefing_template_id`/`briefingTemplateId`/`FEATURE_LEGACY_FALLBACK`/`legacy_column`** usage (migration/backfill history excepted).
- [ ] `resolveBriefingTemplateForAttendee` delegates to `resolveTemplate(...)`; resolution uses `template_assignments` only (no fallback).
- [ ] Event-default briefing exposure is **off** with no toggle that could accidentally enable it.
- [ ] 0037 external surface behavior is unchanged (resolution now via `template_assignments`).
- [ ] `pnpm db:seed` / `db:reset` produces attendees whose `/b/{accessKey}` briefing renders (seeder creates guestlist-level `briefing_page` assignments directly — no `briefing_template_id`).
- [ ] No segment schema/UI shipped; tasks 10–11 remain blocked on OQ-B.
