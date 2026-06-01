# 08. Dashboard tests for invitation event grants

## Goal

Cover the pure logic introduced by tasks 04–06 with Vitest unit tests
per
[apps/dashboard/CLAUDE.md](../../../apps/dashboard/CLAUDE.md) and
[operating-manual.md §13](../../dev/operating-manual.md). No JSX
rendering tests; no React Testing Library; no jsdom; no MSW; no
`*.test.tsx`. Pure `.test.ts` helpers only.

## Context

Tasks 04, 05, and 06 each introduced small pure helpers next to the
component. This task verifies the helpers in `*.test.ts` files
co-located beside the helper. Where a task already added its own
co-located test, this task confirms coverage and adds gap cases — it
does not duplicate.

## Dependencies

- Tasks 04, 05, 06.

## Scope

Cover the following helpers (paths use the canonical
`invitations/` and `access/` locations, not `members/`).

### From task 04 — Invite dialog and shared building blocks

- `apps/dashboard/src/modules/workspaces/invitations/lib/invite-event-grant-draft.test.ts`
  - Add row → draft contains the new entry.
  - Remove row by index → draft no longer contains the entry.
  - Duplicate detection on `(eventId, roleId)` returns the right
    boolean.
  - Role-change updates only the targeted row; other rows unchanged.
- `apps/dashboard/src/modules/workspaces/invitations/lib/invite-event-grant-payload.test.ts`
  - All-events branch (caller picked a role with workspace-wide event
    permissions) → returns `eventGrants: undefined`.
  - Empty draft → returns `eventGrants: []` if the mutation requires
    an array, or `undefined` if optional (match the validated
    schema's expectation; document the chosen contract in the test).
  - Populated draft → returns deduped `{ eventId, roleId }[]` in
    input order.
- `apps/dashboard/src/modules/workspaces/access/lib/all-events-collapse.test.ts`
  - Role with at least one operational event permission → predicate
    returns true.
  - Role with no operational event permissions → predicate returns
    false.
  - Edge case: empty permissions array → false.
- `apps/dashboard/src/modules/workspaces/invitations/lib/invite-error-map.test.ts`
  (extension of the existing test file)
  - Each new event-grant error code maps to a known
    `members.eventAccess.errors.*` key.
  - Each error's level (`row` vs `form`) matches the spec.
  - Unknown error codes fall back to the generic destructive toast
    key.
  - Preserves all existing invite-error mappings unchanged.
- `packages/validation/src/operational-event-permissions.test.ts` (or
  whichever package the shared list lives in)
  - List matches the documented backend operational event keys in
    [docs/domains/users-roles-and-permissions.md](../../domains/users-roles-and-permissions.md).
  - The list is sorted/deduped (or document the chosen invariant).

### From task 05 — Drawer stale-grant classification

- `apps/dashboard/src/modules/workspaces/invitations/lib/classify-invitation-event-grant.test.ts`
  - Valid grant (event active, role active) → `'valid'`.
  - Deleted event (`event.deletedAt !== null`) →
    `'stale-event-deleted'`.
  - Archived event (`event.status === 'archived'`) →
    `'stale-event-archived'`.
  - Deleted role (`role.deletedAt !== null`) →
    `'stale-role-deleted'`.
  - Precedence: when multiple conditions are true (e.g. deleted event
    + deleted role), the classifier returns the documented priority
    (event-deleted > event-archived > role-deleted).

### From task 06 — Inline-edit consistency

- `apps/dashboard/src/modules/workspaces/invitations/lib/build-grant-replacement-payload.test.ts`
  - Add a grant → output contains existing valid grants + the new
    grant; stale grants pass through unchanged.
  - Remove a grant → output contains all current grants except the
    removed one (matched by `(eventId, roleId)`).
  - Update a grant's role → output contains the same `eventId` with
    the new `roleId`; ordering matches input order; no duplicates.
  - Stale grants pass through when not the target of the change.
  - Removing a stale grant produces a payload that no longer contains
    it.

## Non-scope

- Backend tests — owned by task 07.
- JSX rendering / accessibility audits — verified manually via the
  preview workflow per the dashboard testing rules.

## Forbidden patterns

- `*.test.tsx`
- React Testing Library
- jsdom
- MSW
- Rendering the dialog or drawer in tests
- Snapshot tests of JSX
- Route integration tests

## Implementation Notes

- Use `*.test.ts` only.
- Each helper under test should be a pure function with no React
  state, routing, or side effects.
- Snapshot tests are acceptable for the error-map (small) but prefer
  direct equality assertions for stability.
- Where a helper depends on validation-package types, import the
  types via `@runsheet/validation` to keep the test free of
  duplicated type definitions.

## Likely Files / Modules

- The `*.test.ts` paths listed in §Scope, co-located beside the
  helpers.

## Acceptance Criteria

- Every documented test case has a passing assertion.
- `pnpm --filter @runsheet/dashboard test` passes.
- `pnpm --filter @runsheet/dashboard typecheck` passes.
- No new `*.test.tsx`, RTL, jsdom, or MSW dependencies are
  introduced. No package.json devDependency additions for these
  tools.
- The dashboard test suite contains zero JSX-rendered or
  component-rendered tests for this slice.

## Test Expectations

- Pure helpers only, `.test.ts` files.

## Permission / Security Notes

- N/A — pure logic.

## Activity Logging Notes

- N/A.

## Handoff Notes

- This task closes the 0008 task batch.
