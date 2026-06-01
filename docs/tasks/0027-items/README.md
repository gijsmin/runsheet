# 0027 Items Tasks

Status: **approved — Tasks 01-08 complete; Task 09 API verification is green,
but manual browser QA and root aggregate integration remain blocked in this
checkout**.

## Spec

[docs/specs/0027-items.md](../../specs/0027-items.md)
— Status: **approved**.

_New spec inserted between Guestlists (`0026`) and Create Event v13 (`0028`) so the Create Event flow has a real items data model to consume._

> **Implementation gate:** The amended `2026-05-24` scope is approved and the
> Task 02 validation follow-up for `quantityLimit` and `guestlistIds` is
> complete. Task 03 also depends on the `0026` guestlist schema/SDL/repository
> baseline because `0027` now persists `item_guestlists` and exposes
> `targetGuestlists`; that baseline exists in the current repository.

## Approval Record

- Previous reviewer approval: the human reviewer explicitly approved promotion after
  final approval-blocker resolution.
- Approval date/time: `2026-05-23T21:05:24Z`
- Amendment re-approval date/time: `2026-05-24T07:30:17Z`
- Canonical spec path: `docs/specs/0027-items.md`
- Current status: `approved`
- Amendment: `2026-05-24` clarification adds nullable item-wide
  `quantityLimit` / `quantity_limit` and optional same-event guestlist
  targeting via `guestlistIds` / `item_guestlists`.
- Next task file: `docs/tasks/0027-items/09-tests-and-manual-qa.md` (complete
  the remaining manual-QA and root integration gates), then
  `docs/tasks/0027-items/10-verification-and-cleanup.md`.

## Implementation Deviations

None for completed Tasks 01-08.

## Resolved Task 01 decisions

- [x] Description field remains in MVP as nullable trimmed text with a 500-char
  limit; it is edited in the drawer/detail surface and not required as a list
  column.
- [x] Seeded role assignment is locked: Owner/Admin receive item keys through
  the catalog; Event Manager receives all item-definition keys; Event Viewer
  receives `item.view`; Guestlist Manager and Check-in Staff receive no
  item-definition management keys in `0027`.
- [x] Standalone Items GraphQL uses `eventDateIds` only. `eventDateIndices` is
  reserved for `0028`'s nested create-event setup input and is resolved to
  concrete event-date IDs before repository calls.
- [x] Reorder uses a dedicated `item.reorder` permission and records
  `item.reordered`.
- [x] `0027` introduces no item plan limit, plan feature, entitlement helper, or
  `FEATURE_NOT_AVAILABLE` behavior.
- [x] Domain/product docs now distinguish `0027` item definitions from future
  assigned-item, downloadable, allocation, approval, issuing, portal, briefing,
  check-in, and reporting behavior.
- [x] Event-date removal behavior is locked: referenced dates cannot be removed
  while any `item_dates` row links to them, including rows for archived or
  soft-deleted item definitions.
- [x] Sort/reorder lifecycle is locked: create/restore append to the active
  list, archive does not renumber, unchanged reorder is a no-op with no
  activity.
- [x] Exact color validation mirrors `0026`; item icon validation is item-only.
- [x] Dashboard reorder UI ships in `0027`, gated by `item.reorder`.
- [x] Required item activity metadata shapes are explicit.
- [x] `0028` owns `eventDateIndices` index-to-ID mapping before item repository
  calls.
- [x] Related domain/task docs no longer contain implementation-blocking
  contradictions for `0027`.
- [x] Re-approval recorded for the `2026-05-24` amendment adding item-wide
  quantity limits and guestlist targeting.

## Overview

Spec 0027 introduces:

- Three new tables (`items`, `item_dates`, `item_guestlists`) + five item enums
  (`item_category`, `item_applies_to_mode`, `item_assignment_scope`,
  `item_quantity_limit_mode`, `item_status`) under
  `packages/database/src/schema/` and `…/enums/`.
- New repository factories `items.repo.ts`, `item-dates.repo.ts`,
  `item-guestlists.repo.ts` with
  batch lookups for DataLoaders.
- New API module `apps/api/src/modules/items/` with one resolver per file:
  create/update/archive/restore/reorder.
- New SDL types/inputs/queries/mutations under `apps/api/schema/item.schema.graphql`.
- New permission keys (`item.view`, `item.create`, `item.update`,
  `item.archive`, `item.restore`, `item.reorder`).
- New activity types (`item.created`, `item.updated`, `item.archived`,
  `item.restored`, `item.reordered`).
- Dashboard Settings → Items split surface under
  `apps/dashboard/src/modules/items/`, mounted at
  `events/$eventSlug/settings/items`, replacing the old table + drawer.

## Task Order

| # | Task file | Purpose | Dependencies |
|---|-----------|---------|--------------|
| 01 | [01-spec-finalization.md](01-spec-finalization.md) | Resolved approval-gate decisions and promoted the source spec to `approved` | — |
| 02 | [02-validation-and-enums.md](02-validation-and-enums.md) | Three new enums + Zod schemas, including `quantityLimit` and `guestlistIds`, plus permission catalog / `OPERATIONAL_EVENT_PERMISSION_KEYS` entries | 01 |
| 03 | [03-schema-and-repositories.md](03-schema-and-repositories.md) | `items` + `item_dates` + `item_guestlists` Drizzle tables + repo factories + generated migration | 02, `0026` guestlist schema baseline |
| 04 | [04-graphql-sdl-and-codegen.md](04-graphql-sdl-and-codegen.md) | New SDL types/inputs/queries/mutations + `pnpm codegen` | 02, 03 |
| 06 | [06-permissions-and-activity.md](06-permissions-and-activity.md) | Seeded role assignment, dashboard role-permission allowlist, and five new activity types | 02 |
| 05 | [05-resolvers-and-dataloaders.md](05-resolvers-and-dataloaders.md) | One resolver per file under `apps/api/src/modules/items/{queries,mutations}/`; DataLoaders for items-by-event, item-dates-by-item, and item-guestlists-by-item | 03, 04, 06 |
| 07 | [07-dashboard-gql-and-hooks.md](07-dashboard-gql-and-hooks.md) | gql.tada documents + hooks under `apps/dashboard/src/modules/items/api/` | 04 |
| 08 | [08-dashboard-list-and-drawer.md](08-dashboard-list-and-drawer.md) | Settings → Items split list/detail editor matching the checked-in design | 07 |
| 09 | [09-tests-and-manual-qa.md](09-tests-and-manual-qa.md) | Backend integration tests (uniqueness, applies-to refinement, permissions, ownership, activity); dashboard logic-only unit tests; manual QA | 05, 06, 08 |
| 10 | [10-verification-and-cleanup.md](10-verification-and-cleanup.md) | Final gate sweep | 01–09 |

## Dependency Graph

```
01 spec finalization
   └── 02 validation + enums
         ├── 03 schema + repositories
         │     └── 04 SDL + codegen
         │           ├── 05 resolvers + DataLoaders
         │           │     └── 09 tests + QA
         │           └── 07 dashboard gql + hooks
         │                 └── 08 list + drawer
         │                       └── 09 tests + QA
         └── 06 permissions + activity
               └── 05 resolvers + DataLoaders
                     └── 09 tests + QA
                           └── 10 verification + cleanup
```

## Suggested Implementation Sequence

1. **01** is complete (docs/spec approval only).
2. **02** is complete for the amended scope (enums, validation schemas,
   `quantityLimit`, `guestlistIds`, and permission catalog keys).
3. **03** is complete: schema + repos + migration.
4. **04** is complete: SDL + codegen.
5. **06** is complete: permissions, seeded roles, activity type constants, and
   dashboard role-permission allowlisting.
6. **05** is complete: item resolvers + DataLoaders against the final
   keys/types.
7. **07** is complete: gql documents, event item loading, and mutation hooks.
8. **08** is complete: dashboard split list/detail editor.
9. **09** has automated coverage and full API integration in place. Manual
   browser QA remains blocked by the current remote environment's missing
   browser binary, and the root aggregate `pnpm test:integration` command has a
   package-level shared-database concurrency blocker documented in Task 09.
10. Land **10** after Task 09's remaining manual-QA/root-integration gates are
   completed.

Total: 10 tasks. PR cadence: ~4 PRs.

## Cross-Spec Dependencies

- **0024 (Event dashboard shell):** provides the event route context and the placeholder Items nav entry that this spec replaces.
- **0026 (Guestlists & custom fields):** required before the amended
  guestlist-targeting part of Task 03/04 because `item_guestlists` references
  guestlists and `Item.targetGuestlists` returns `Guestlist`.
- **0028 (Create Event v13):** depends on this spec for the items data model
  and repository contract used transactionally inside `createEventWithSetup`.
  The transactional invocation reuses `itemsRepo.create`,
  `itemDatesRepo.create`, and `itemGuestlistsRepo.replaceForItem` directly (not
  via the SDL boundary).

## Out of Scope

- Per-date quantity limits, used/remaining counts, allocation enforcement, and
  item consumption.
- Required/optional, printable, pickup/voucher/external-code flags, pricing.
- Check-in behavior, briefing visibility rules.
- Bundling/composite items, templates of items.
- Order portal exposure, item-attendee assignment (later specs).
- Hard delete `item.delete`.
- Downloadable item file kinds, generated PDFs, download routes, raw file URLs,
  storage keys, assignment, issuing, and portal behavior.

## Risks / sequencing notes

- `docs/specs/0027-items.md` is approved after the `2026-05-24` amendment.
- Task 03 must coordinate with `0026` so the guestlists table, SDL type, and
  repository contract continue to exist before `item_guestlists` and
  `targetGuestlists` integration lands.
- `item_dates` ownership must be checked through item → event and event_date →
  event. Denormalized `workspace_id` is useful for queries but must not be the
  sole authorization source.
- The `eventDateIndices` shape is only meaningful inside `0028`'s
  create-event-with-setup transaction; standalone GraphQL must not accept an
  index input it cannot resolve safely.
- `0028` depends on the repository/create-time item contract; changing it after
  0028 starts will cause avoidable churn.

## Final validation commands

Run the relevant focused commands during implementation:

```bash
pnpm db:generate
pnpm db:check
pnpm codegen
pnpm codegen:check
pnpm typecheck
pnpm test
pnpm test:integration
pnpm verify
```

For this planning artifact, validate the task/spec shape with:

```bash
git status --short --branch
test -f docs/specs/0027-items.md
test -d docs/tasks/0027-items
test -f docs/tasks/0027-items/README.md
test -f docs/tasks/0027-items/01-spec-finalization.md
test ! -f docs/tasks/0027-items.md
```

## Completion Checklist

- [x] All open questions in `0027` resolved (description field, role assignment, `eventDateIds`/`eventDateIndices` shape).
- [x] Reorder authorization and plan-gate/no-plan-gate decisions documented.
- [x] Domain docs distinguish this item-definition slice from future assigned-item/download/issuing behavior.
- [x] Approval blockers resolved and source spec promoted to `approved`.
- [x] Three item enum value arrays/types exist and are re-exported from
  `packages/database/src/enums/`.
- [x] Item validation schemas and `item.*` permission catalog /
  `OPERATIONAL_EVENT_PERMISSION_KEYS` entries are implemented with unit tests.
- [x] Task 02 validation follow-up for `quantityLimit` and `guestlistIds` is
  implemented and tested.
- [x] `items` + `item_dates` + `item_guestlists` tables exist via generated
  migrations; re-exported.
- [x] Repository factories with `listByEventIds`, item-date, and
  item-guestlist batch helpers.
- [x] New SDL types/inputs/queries/mutations exist; `pnpm codegen` clean.
- [x] One resolver per file; all five mutations + items-on-event field implemented.
- [x] DataLoaders `items-by-event`, `item-dates-by-item`, and
  `item-guestlists-by-item` under `apps/api/src/core/graphql/loaders/`.
- [x] All six `item.*` permission keys are assigned to seeded roles.
- [x] All five new activity types in `core/activity/types.ts`.
- [x] Dashboard gql documents + hooks.
- [x] Dashboard list + drawer wired under `events/$eventSlug/items/...`.
- [x] Backend integration tests cover per-event name uniqueness, applies-to-mode refinement (specific_dates needs ≥1 valid same-event date; not_date_specific rejects accidental dates), permission enforcement, ownership chain, activity rows.
- [x] Dashboard `*.test.ts` cover applies-to helpers, date-selection reducer.
- [ ] `pnpm codegen` / `codegen:check` clean; `pnpm typecheck`, unit + integration, and `pnpm verify` pass.

## Definition of Done

- [x] Amended source spec `docs/specs/0027-items.md` is re-approved.
- [x] All Task 01 decisions are reflected consistently in spec, domain docs,
  permissions, activity docs, and downstream task files.
- [ ] Backend schema, repositories, SDL, resolvers, DataLoaders, permissions,
  activity, dashboard documents/hooks, and UI are implemented only for the
  definition-only MVP scope.
- [ ] Every behavior listed in the spec Test Plan has corresponding unit,
  integration, dashboard helper, or manual QA coverage.
- [ ] Generated artifacts and migrations are produced by repo commands and not
  hand-edited.
- [ ] Final validation commands pass, or any environment blocker is documented
  with exact command output and unaffected gates.
