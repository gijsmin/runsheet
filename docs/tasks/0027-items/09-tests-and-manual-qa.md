# 09. Tests + manual QA

Status: **API verification green; manual QA blocked** — API resolver
integration coverage, database repository coverage, dashboard pure-helper
coverage, and full API integration are green in this checkout. Manual browser QA
is still blocked because no browser binary is available in the current remote
environment, and Playwright cannot install Chromium for this Ubuntu release.
The root aggregate `pnpm test:integration` command is also not marked green
because package-level integration jobs share the same test database concurrently
and can interfere outside the API package.

## Spec Section

[0027 §Test Plan](../../specs/0027-items.md).

## Goal

Backend integration tests cover uniqueness, applies-to refinement, permissions, ownership chain, activity rows. Dashboard logic-only unit tests cover pure helpers. Manual QA for UI.

## Dependencies

- 05, 06, 08.

## Scope

### Backend integration (`*.integration.test.ts`)

- Create/update/archive/restore with per-event name uniqueness (collisions rejected); workspace isolation.
- `appliesToMode = SPECIFIC_DATES` requires ≥1 valid same-event date; missing,
  invalid, duplicate, cross-event, wrong-workspace, same-workspace wrong-event,
  and deleted date refs rejected.
- `appliesToMode = NOT_DATE_SPECIFIC` rejects accidental date refs.
- `Item.dates` returns selected dates for `SPECIFIC_DATES` and `[]` for
  `NOT_DATE_SPECIFIC`; clients use `appliesToMode` for the summary.
- `guestlistIds` omitted or empty means all non-deleted guestlists; non-empty
  lists target only selected same-event guestlists. Missing, invalid,
  duplicate, deleted, cross-event, wrong-workspace, and same-workspace
  wrong-event guestlist refs are rejected.
- `quantityLimit` accepts null/unlimited and positive integers; zero, negative,
  decimal, and non-numeric values are rejected.
- Color/icon validation: nullable/empty normalization, accepted patterns,
  uppercase color normalization, max lengths, and invalid input rejection.
- `Event.items(filter:)` returns active items by default and can return archived
  items when requested.
- Patch update semantics: omitted fields preserve values, explicit null clears
  nullable fields, date scope is replaced only when `appliesToMode` is supplied,
  and no-op updates write no rows/activity.
- Event-date removal: dates referenced by any item, including archived or
  soft-deleted item definitions with remaining `item_dates` rows, are rejected
  with `INVALID_INPUT`; unreferenced dates continue through existing event-date
  removal behavior.
- Guestlist removal/hard-delete: guestlists referenced by any item, including
  archived or soft-deleted item definitions with remaining `item_guestlists`
  rows, are rejected; normal guestlist archive preserves item targeting.
- Date-link diff on update: added/removed sets recorded in activity metadata.
- Guestlist-target diff on update: added/removed sets recorded in activity
  metadata.
- Reorder updates `sort_order`, records `item.reordered`, requires
  `item.reorder`, and rejects duplicate, missing, foreign, archived, or deleted
  item IDs; empty input is rejected; unchanged reorder input performs no write
  and records no activity.
- Archive/restore invalid transitions reject with `INVALID_INPUT` and record no
  activity.
- Permission enforcement: `item(id)` and `Event.items` rejected without
  `item.view`; each mutation rejected without the required key.
- Archived/deleted event mutations rejected because the event is not editable.
- Ownership chain: item → event → workspace.
- Ownership-chain negative cases: item ID from another workspace, item ID from
  another event, event date from another event, event date from the same
  workspace but wrong event, and denormalized workspace-id mismatches treated as
  integrity failures rather than authorization shortcuts.
- Activity rows recorded with required types/metadata: create/archive/restore
  target the item with no required metadata; update records changed flags for
  free-text fields, scalar deltas for safe bounded fields including
  `quantity_limit`, date-link diff, and guestlist-target diff; reorder targets
  the event and records `ordered_ids`.
- No item plan/entitlement gate: an otherwise authorized over-limit workspace
  can still create/update/archive/restore/reorder items.

### Dashboard logic-only (`*.test.ts`)

- `sort-items.ts`, `applies-to-helpers.ts`, date-selection reducer,
  guestlist-targeting reducer, quantity-limit helper.
- Permission-affordance helper and active-only reorder list shaping if extracted
  as pure logic.

### Manual QA checklist

- Create items per category.
- Set finite item limits and clear back to unlimited.
- Target all guestlists and selected guestlists; verify the picker is scoped to
  the current event.
- Toggle applies-to between specific_dates and not_date_specific.
- Archive/restore an item.
- Reorder active items and confirm archived items are excluded from ordering.
- Archived filter behavior.
- Access-denied route state when the viewer lacks `item.view`.
- Loading, empty, and mutation-error states.
- Cache refresh after create/update/archive/restore/reorder.
- Applies-to date picker scoping to the parent event dates.
- Permission-gated affordances.
- Archived-event read-only.
- Mobile stacked-card layout and touch-target sanity.

## Non-scope

- Feature expansion beyond test/verification fixes.

## Implementation Notes

- Use `describeWithTestApp` / `describeRepository` helpers.
- Extract testable logic into pure functions; reserve integration tests for permissions/uniqueness/ownership.
- Task 02 owns most validation-schema unit tests; add remaining backend
  helper tests here only when implementation introduces helper logic outside
  validation.

## Likely Files / Modules

- Co-located `*.integration.test.ts` + `*.test.ts`.

## Acceptance Criteria

- [x] API resolver integration coverage added for Items lifecycle,
  permissions, targeting, default/archived item listing, event-date blocking,
  no-op activity suppression, invalid transitions, activity metadata,
  archived/deleted-event writes, ownership-chain mismatch, no-plan-gate smoke,
  and validation failures.
- [x] Existing database repository integration coverage covers event ownership,
  sort/reorder exact-set behavior, quantity limits, date links, guestlist links,
  and referenced-date/guestlist hard-delete blocking.
- [x] Dashboard helper tests cover sorting, active-only reorder shaping,
  applies-to summaries/reducer, guestlist targeting summaries/reducer,
  quantity-limit parsing, and permission affordances.
- [x] Full API integration is locally green after using a Postgres role with
  database-create privileges.
- [ ] Root aggregate `pnpm test:integration` is not locally green in this
  checkout because package-level integration jobs share one test database and
  can interfere concurrently; the observed failure was a workspace foreign-key
  miss in the events package after another package integration job changed the
  shared database state.
- [ ] Manual checklist signed off in a browser-backed QA environment.

## Test Expectations

- This task IS the tests.

## Permission / Security Notes

- Tests explicitly cover unauthorized access (no key, wrong workspace, wrong event).

## Activity Logging Notes

- Tests assert canonical type strings + metadata shape; denylist verified.

## Handoff Notes

- Task 10 runs final verify.

## Manual QA Sign-off

Blocked in this remote environment: no system browser binary is installed, and
`playwright install chromium` reports that Chromium is unsupported on
`ubuntu26.04-x64`. A browser-capable QA environment still needs to run the
manual checks below.

- [ ] Create items per category.
- [ ] Set finite item limits and clear back to unlimited.
- [ ] Target all guestlists and selected guestlists; verify the picker is scoped
  to the current event.
- [ ] Toggle applies-to between specific_dates and not_date_specific.
- [ ] Archive/restore an item.
- [ ] Reorder active items and confirm archived items are excluded from ordering.
- [ ] Archived filter behavior.
- [ ] Access-denied route state when the viewer lacks `item.view`.
- [ ] Loading, empty, and mutation-error states.
- [ ] Cache refresh after create/update/archive/restore/reorder.
- [ ] Applies-to date picker scoping to the parent event dates.
- [ ] Permission-gated affordances.
- [ ] Archived-event read-only.
- [ ] Mobile stacked-card layout and touch-target sanity.

## Validation Performed

- [x] `pnpm exec biome check --write apps/api/src/modules/items/items.integration.test.ts`
- [x] `pnpm exec biome check --write apps/api/src/modules/items/items.integration.test.ts apps/api/src/core/permissions/stacked-roles.integration.test.ts apps/api/src/modules/workspaces/roles/custom-event-roles.integration.test.ts apps/api/src/modules/guestlists/guestlists.integration.test.ts packages/billing/src/over-limit/limit-usage-read-model.ts`
- [x] `pnpm --filter @runsheet/api typecheck`
- [x] `pnpm --filter @runsheet/database test -- src/repositories/items.repo.integration.test.ts`
- [x] `pnpm --filter @runsheet/dashboard test -- src/modules/items/lib src/lib/permissions.test.ts`
- [x] `pnpm --filter @runsheet/api test -- src/modules/items/items.integration.test.ts`
  (unit-test config completed; integration file is covered by typecheck but must
  run under `test:integration` in a DB role that can create test databases).
- [x] `cd apps/api && pnpm exec vitest run --config vitest.integration.config.ts src/modules/items/items.integration.test.ts`
  passed for the focused Items integration file after the local test DB role was
  granted database-create privileges.
- [x] `cd apps/api && pnpm exec vitest run --config vitest.integration.config.ts src/modules/items/items.integration.test.ts src/core/permissions/stacked-roles.integration.test.ts src/modules/workspaces/roles/custom-event-roles.integration.test.ts src/modules/guestlists/guestlists.integration.test.ts src/modules/billing/read-model.integration.test.ts`
  passed for the focused verification-fix set.
- [x] `pnpm --filter @runsheet/api test:integration` passed.
- [x] `pnpm codegen:check` passed.
- [x] `pnpm typecheck` passed.
- [x] `pnpm test` passed.
- [x] `pnpm verify:fast` passed.
- [ ] `pnpm test:integration` at the repository root is not green in this
  checkout because concurrently running package-level integration jobs share the
  same test database and can interfere with each other.
- [ ] Manual browser QA is blocked in this remote environment because no browser
  binary is installed and Playwright cannot install Chromium for
  `ubuntu26.04-x64`.

## Implementation Status

- Added `apps/api/src/modules/items/items.integration.test.ts` for resolver
  lifecycle, targeting, permissions, archived/deleted-event writes, event-date
  removal preflight, no-op/invalid-transition behavior, no-plan-gate behavior,
  ownership-chain integrity checks, and activity metadata expectations.
- Fixed the Items integration fixture to use a Pro workspace for the invalid
  cross-event reference case so the assertion reaches Items validation instead
  of the unrelated free-plan event limit.
- Fixed stale integration-test expectations for event settings permissions and
  guestlist helper timezone validation that were exposed by the full API
  integration suite.
- Fixed the billing over-limit read model so `largestEventName` remains `null`
  when no event has any guestlists.
- Manual QA remains an external handoff item because this environment cannot
  launch a browser-backed dashboard QA session.
