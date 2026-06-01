# 06. Seeded roles + activity types

Status: **complete** — seeded item role assignments, dashboard custom event-role
allowlisting, item activity type constants, and focused coverage are in place.

## Spec Section

[0027 §Permissions](../../specs/0027-items.md), §Activity Log.

## Goal

Wire the `item.*` permission keys from Task 02 into seeded roles and dashboard
role editing; add the five new activity types.

## Dependencies

- 02 (validation package keys).

## Scope

- Verify `apps/api/src/core/permissions/permissions.constants.ts` already has
  the six `item.*` catalog entries from Task 02.
- Role assignment in `apps/api/src/core/permissions/roles.constants.ts` per Task 01 decision:
  - Owner/Admin workspace roles receive item keys through `PERMISSION_KEYS`.
  - Event Manager receives all six item keys.
  - Event Viewer receives `item.view`.
  - Workspace Event Creator, workspace/event Guestlist Manager, Check-in Staff,
    and workspace Viewer receive no item-definition management keys in `0027`.
- `apps/api/src/core/activity/types.ts` — add `item.created`, `item.updated`, `item.archived`, `item.restored`, `item.reordered`.
- Verify `apps/api/src/core/activity/metadata.ts` denylist still passes for planned metadata shapes.
- Update seed data to include the new keys on the appropriate roles.
- `apps/dashboard/src/modules/workspaces/roles/lib/scope-aware-key-filter.ts`
  — include the six `item.*` keys in the event-role permission allowlist so
  custom event roles can be granted item-definition permissions.
- Update docs aligned in Task 01 if activity or permission naming changed during
  implementation review.

## Non-scope

- Resolver code (Task 05).
- Dashboard UI (Tasks 07–08).

## Implementation Notes

- Keys must match spelling in `OPERATIONAL_EVENT_PERMISSION_KEYS` and the API
  catalog (Task 02).
- Activity types are typed unions — adding values forces exhaustiveness.
- Seed must remain idempotent.

## Likely Files / Modules

- `apps/api/src/core/permissions/permissions.constants.ts`.
- `apps/api/src/core/permissions/roles.constants.ts`.
- `apps/api/src/core/activity/types.ts`.
- Seed data.

## Acceptance Criteria

- [x] Six permission keys verified in catalog + seeded roles.
- [x] Dashboard role editor includes the item keys for custom event roles.
- [x] Five activity types in `core/activity/types.ts`.
- [x] Seed remains idempotent via existing repair/upsert behavior, with focused
  seed-role item-permission coverage added.
- [x] `pnpm typecheck` clean.

## Test Expectations

- [x] Integration test coverage added for seeded role assignment exactly
  matching Task 01:
  Event Manager has all six keys, Event Viewer has only `item.view` among item
  keys, Guestlist Manager and Check-in Staff have no item-definition management
  keys.
- [x] Dashboard pure/helper test for the event-role permission allowlist including
  all six `item.*` keys and excluding future item-use keys such as
  `item.activity.view`.
- [x] Activity metadata denylist tests cover the planned `item.updated` and
  `item.reordered` metadata shapes.
- [x] Backend role-permission validation tests cover custom event-role acceptance
  of the six definition keys and rejection of future item-use keys.

## Validation Performed

- [x] `pnpm exec biome check --write apps/api/src/core/permissions/roles.constants.ts apps/api/src/core/permissions/permissions.constants.test.ts apps/api/src/modules/seed-data/system/roles.integration.test.ts apps/api/src/core/activity/types.ts apps/api/src/core/activity/types.test.ts apps/api/src/core/activity/metadata.ts apps/api/src/core/activity/metadata.test.ts apps/api/src/modules/workspaces/roles/permissions.test.ts apps/dashboard/src/modules/workspaces/roles/lib/scope-aware-key-filter.ts apps/dashboard/src/modules/workspaces/roles/lib/scope-aware-key-filter.test.ts`
- [x] `pnpm --filter @runsheet/api test -- src/core/permissions/permissions.constants.test.ts src/core/activity/types.test.ts src/core/activity/metadata.test.ts src/modules/workspaces/roles/permissions.test.ts`
- [x] `pnpm --filter @runsheet/dashboard test -- src/modules/workspaces/roles/lib/scope-aware-key-filter.test.ts`
- [x] `pnpm --filter @runsheet/validation test`
- [x] `pnpm --filter @runsheet/api typecheck`
- [x] `pnpm typecheck`
- [x] `pnpm verify:fast`
- [x] `pnpm test`
- [ ] `pnpm --filter @runsheet/api test:integration -- src/modules/seed-data/system/roles.integration.test.ts` could not complete in this shell because the local PostgreSQL user cannot create the per-worker test database (`permission denied to create database`).

## Permission / Security Notes

- `item.delete` (hard delete) is NOT added as MVP permission.
- All keys event-scoped.
- No item plan gate, feature gate, entitlement helper, or
  `FEATURE_NOT_AVAILABLE` branch was added.

## Activity Logging Notes

- `item.created`: target type `item`, target id = item id, summary = item name,
  no required metadata.
- `item.updated`: target type `item`, target id = item id, summary = item name.
  Do not store raw free-text `name` or `description` values in metadata; use
  `{ name: { changed: true } }` / `{ description: { changed: true } }`. Safe
  bounded fields (`category`, `applies_to_mode`, `color`, `icon`) use scalar
  deltas as `{ field: { from, to } }`; `quantity_limit` uses
  `{ quantity_limit: { from, to } }`; date-link diff metadata
  `{ added: [eventDateIds], removed: [eventDateIds] }` at top level — no
  `changes` wrapper; guestlist-target diff metadata uses
  `{ guestlists: { added: [guestlistIds], removed: [guestlistIds] } }`.
- `item.archived` / `item.restored`: target type `item`, target id = item id,
  summary = item name, no required metadata.
- `item.reordered`: target type `event`, target id = event id, summary
  `Items reordered`, metadata `{ ordered_ids: [itemIds] }`.

## Handoff Notes

- Task 08 references these keys in dashboard permission-gating.
- Task 09 integration tests assert activity rows.
