# 06. Permissions catalog + activity types

## Spec Section

[0026 §Permissions](../../specs/0026-guestlists-and-custom-fields.md),
§Activity Log.

## Goal

Add the eight new `guestlist.*` permission keys to the API catalog and seeded
roles; add the ten new guestlist/custom-field activity types to
`core/activity/types.ts`.

## Dependencies

- 02 (validation package keys already in `OPERATIONAL_EVENT_PERMISSION_KEYS`).

## Scope

- `apps/api/src/core/permissions/permissions.constants.ts` — add the eight keys (`guestlist.view`, `guestlist.create`, `guestlist.update`, `guestlist.archive`, `guestlist.restore`, `guestlist.reorder`, `guestlist.custom_fields.view`, `guestlist.custom_fields.manage`) to the catalog with descriptions.
- `apps/api/src/core/permissions/roles.constants.ts` — assign keys to seeded roles per the spec:
  - Owner/Admin workspace roles receive the new keys through the operational event permission catalog and therefore grant all-event access.
  - Event Manager event role receives all eight keys.
  - Guestlist Manager event role receives `event.view`, `event.activity.view`, and all eight keys.
  - Viewer event role receives `event.view`, `event.activity.view`, `guestlist.view`, and `guestlist.custom_fields.view`.
  - Check-in Staff event role receives no guestlist definition/configuration keys in this spec.
- `apps/api/src/core/activity/types.ts` — add ten new canonical type strings (`guestlist.created`, `guestlist.updated`, `guestlist.archived`, `guestlist.restored`, `guestlist.reordered`, `custom_field.created`, `custom_field.updated`, `custom_field.archived`, `custom_field.restored`, `custom_field.reordered`).
- Verify activity metadata denylist (`apps/api/src/core/activity/metadata.ts`) still passes for the planned metadata shapes (no secrets / tokens / file storage keys).
- Update seed data only through the canonical role constants path if seeding derives from it; rerun the system-role seed locally to confirm idempotency.

## Non-scope

- Resolver code (Task 05).
- Dashboard UI (Tasks 07–09).

## Implementation Notes

- The eight key strings must match the validation package union added in Task 02 exactly.
- Do not add `guestlist.activity.view`; use existing `event.activity.view`.
- Do not add standalone `custom_field.*` permissions in this spec.
- Activity types are typed unions; adding values forces all `recordActivity` call sites to be exhaustive — verify with `pnpm typecheck`.
- Seed must remain idempotent; do not reset existing memberships or duplicate role assignments.

## Likely Files / Modules

- `apps/api/src/core/permissions/permissions.constants.ts`.
- `apps/api/src/core/permissions/roles.constants.ts`.
- `apps/api/src/core/activity/types.ts`.

## Acceptance Criteria

- Eight permission keys in catalog with descriptions; assigned to the documented seeded roles.
- Ten activity types in `core/activity/types.ts`.
- Seed runs idempotently and produces roles with the new keys.
- `pnpm typecheck` clean.

## Test Expectations

- Integration test verifying seeded Event Manager and Guestlist Manager event roles have the configured keys after seed; Viewer has only read keys; Check-in Staff has none of the new keys.
- Activity type union exhaustiveness checked by `pnpm typecheck`.

## Permission / Security Notes

- `guestlist.delete` (hard delete) is NOT added as an MVP product permission per spec.
- All keys are event-scoped (evaluated via workspace-role ∪ event-membership union).
- Activity feed visibility remains gated by `event.activity.view`.

## Activity Logging Notes

- Metadata denylist must still pass: never include tokens, hashes, password fields, file storage keys, raw secrets.

## Handoff Notes

- Tasks 08/09 reference these keys in dashboard permission-gating helpers.
- Task 10 integration tests assert activity rows with these type strings.
