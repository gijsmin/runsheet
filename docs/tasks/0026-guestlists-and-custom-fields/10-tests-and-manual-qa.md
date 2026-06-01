# 10. Tests + manual QA

## Spec Section

[0026 §Test Plan](../../specs/0026-guestlists-and-custom-fields.md).

## Goal

Backend integration tests cover uniqueness, permissions, ownership chain, plan-gate, feature gate, and activity rows. Dashboard logic-only unit tests cover the pure helpers. Manual QA checklist for the UI surfaces.

## Dependencies

- 05 (resolvers), 06 (permissions/activity), 08 + 09 (UI).

## Scope

### Backend integration (`*.integration.test.ts`)

- Guestlist CRUD: create/update/archive/restore with per-event uniqueness on name/slug/code_prefix (collisions rejected); workspace isolation (same name/slug allowed in different events; never cross-workspace).
- Custom field CRUD: create/update/archive/restore; key frozen on update; type immutable; unique key per guestlist; options validation (select requires options), stable option-value generation, duplicate handling, rename/remove/reorder behavior, and default-value validation.
- Lifecycle/idempotency: archive already archived and restore already active return the current row without duplicate activity; archived/deleted rows are excluded from active lists and reorders.
- Reorder: exact active-sibling set required; duplicate, missing, unknown, foreign, archived, or deleted ids return `INVALID_INPUT`; unchanged order is a no-op without activity.
- Permission enforcement: each mutation rejected without the required event-scoped key (table-test across all keys).
- Ownership chain: custom-field operations verify field → guestlist → event → workspace.
- Plan limit: repo-backed `canCreateGuestlist` enforced; over-limit returns `PLAN_LIMIT_EXCEEDED` with documented details; archived/deleted guestlists do not consume the limit.
- Feature gate: `hasFeature("customFields")` enforced for custom-field mutations and returns `FEATURE_NOT_AVAILABLE` with documented details; custom-field reads remain available when permitted.
- Activity rows: correct `guestlist.*` and `custom_field.*` types/metadata recorded; metadata denylist passes.

### Dashboard logic-only (`*.test.ts`)

- `sort-guestlists.ts`, `options-reducer.ts`, display-prefix suggestion helper,
  slug/detail dirty-state helpers, option label duplicate validation, default
  value validation, and type-locked-after-create helper. No JSX/render tests.

### Manual QA checklist

- Compare the dashboard against
  `docs/designs/event-settings-guestlists/guestlists.png`,
  `custom-fields.png`, `edit-custom-field.png`, `edit-slug.png`,
  `archived.png`, `limit-reached.png`, and `view-only.png`.
- Create guestlists at the plan limit (5 of 5 usage and upgrade prompt appear;
  New guestlist is disabled).
- Edit slug through the advanced/edit slug flow and verify URL slug errors are
  product-facing.
- Edit Display prefix and verify the warning appears only after the value
  changes.
- Configure each of the nine field types.
- Required/Pinned toggles independent.
- Field keys, option stable values, portal-editable controls, and raw IDs are
  not visible.
- Options stable on rename while the UI shows option labels only.
- dnd-kit reorder works for guestlists, custom fields, and select/multi-select
  options; Move up / Move down fallback actions work.
- Options duplicate/default/reorder validation.
- Archive/restore guestlist + custom field.
- Permission, custom-fields feature downgrade, archived guestlist, view-only,
  and archived-event read-only behavior.

## Non-scope

- Application behavior changes. If a helper seam is missing, add it in the owning
  implementation task before this test task rather than hiding implementation
  changes inside test work.

## Implementation Notes

- Use `describeWithTestApp` / `describeRepository` / `describeSeededRepository` helpers per operating manual §13.
- Prefer extracting business logic into pure functions and testing them directly; reserve integration tests for permission/ownership/uniqueness/concurrency.

## Likely Files / Modules

- Co-located `*.integration.test.ts` beside each resolver file.
- Co-located `*.test.ts` beside each pure helper file.
- `apps/api/test/helpers/guestlists.ts` (shared GraphQL helpers if needed).

## Acceptance Criteria

- All backend integration tests pass with `pnpm test:integration`.
- All dashboard unit tests pass with `pnpm test`.
- Manual QA checklist executed and signed off.

## Test Expectations

- This task IS the tests.

## Permission / Security Notes

- Tests must explicitly cover unauthorized access (no key, wrong workspace, wrong event) — never assume happy-path coverage is enough.

## Activity Logging Notes

- Tests assert canonical type strings + metadata shape; metadata denylist verified by the canonical writer.

## Handoff Notes

- Task 11 runs the final verify sweep.

## Implementation Status

- Validation/unit coverage was added for guestlist/color/code-prefix rules,
  custom-field key generation, option value generation, default-value
  validation, seeded permission constants, event nav gating, dashboard helper
  behavior, billing count behavior, and API error/status mapping.
- DB/API integration test files were added for repository and GraphQL flows.
  `pnpm test:integration` could not complete in this environment. The original
  worktree failed with `permission denied to create database` for
  `CREATE DATABASE "ado_test_db_1"`; the clean verification worktree failed
  resolving `postgres16.orb.local` with `getaddrinfo EAI_AGAIN`.
- Manual QA has not been performed and is intentionally not marked complete.
