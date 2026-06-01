# 08. Backend tests

## Goal

Integration coverage for the deactivation flow per
[0015 §Test Plan](../../specs/0015-workspace-deactivation-and-deletion.md).

## Dependencies

- Tasks 03–07.

## Scope

Add backend integration tests under
`apps/api/src/modules/workspaces/<concern>/` following the
convention in
[operating-manual.md §13](../../dev/operating-manual.md) (use
`*.integration.test.ts` for DB-backed tests; reuse shared helpers
in `apps/api/test/**`).

Required cases:

- **`deactivateWorkspace`**
  - Owner caller, happy path: row updated, `workspace.deactivated`
    activity row created in same transaction, outbox rows enqueued
    for every active member except the deactivating Owner.
  - Unauthenticated caller → `UNAUTHENTICATED`.
  - Active non-Owner member → `FORBIDDEN`.
  - Non-member / cross-workspace `workspaceId` → `NOT_FOUND`.
  - Second call on the same workspace → `WORKSPACE_ALREADY_DEACTIVATED`.
  - Event statuses are unchanged after deactivation.
  - Outbox enqueue failure (simulate via a transient repo error)
    does not roll the deactivation back; the
    `workspace.deactivated` row still commits.
  - Activity metadata excludes tokens, hashes, IP/UA, email
    addresses; respects the denylist enforced by the existing
    test helper.

- **`restoreWorkspace`**
  - Owner caller against a deactivated workspace: columns cleared,
    `workspace.restored` activity row created.
  - Non-Owner caller → `FORBIDDEN`.
  - Call against an active workspace → `WORKSPACE_NOT_DEACTIVATED`.

- **`restorableWorkspace` query**
  - Returns the workspace row for the Owner-of-record of a
    deactivated workspace.
  - Returns null for the same Owner against an active workspace.
  - Returns null for a non-Owner active member of a deactivated
    workspace (the central guard rejects them first via
    `NOT_FOUND`; the query exposes that as null at the resolver
    level).
  - Cross-workspace `workspaceId` → `NOT_FOUND` from the central
    guard.

- **Central guard**
  - `updateWorkspace` against a deactivated workspace returns
    `NOT_FOUND` (or the existing equivalent) from the central
    guard.
  - `inviteWorkspaceMember` against a deactivated workspace
    rejects via the central guard.
  - A representative event mutation (e.g. `updateEvent`) against
    an event in a deactivated workspace also rejects via the
    central guard.
  - Two consecutive calls with `allowDeactivated: true` only come
    from `restoreWorkspace` and `restorableWorkspace` (smoke test
    against the resolver registry, if grep-based test patterns are
    in use; otherwise omit).

- **Cross-spec amendments**
  - `acceptWorkspaceInvitation` on a deactivated workspace
    rejects inside its accept transaction and marks the invitation
    revoked with reason `workspace_deactivated`.
  - `leaveWorkspace` rejects on a deactivated workspace via the
    central guard.
  - `transferWorkspaceOwnership` rejects on a deactivated
    workspace via the central guard.

## Non-scope

- Dashboard tests (task 14).
- Manual QA (task 15).
- Tests for any future hard-delete behavior (out of scope; not part of this
  task directory).

## Implementation Notes

- Reuse existing test fixtures from
  `apps/api/src/modules/workspaces/members/...integration.test.ts`
  and 0014's test helpers for the Owner-of-workspace setup pattern.
- Use the shared `expectNoSensitiveActivityMetadata` helper (or its
  current name) for activity metadata denylist coverage.
- For the outbox enqueue failure case, mock the outbox repo's
  enqueue method to throw; verify the deactivation commits and the
  activity row is present.
- Keep tests deterministic: the conditional update returns no row
  on race, not on transient errors.

## Likely Files / Modules

- `apps/api/src/modules/workspaces/mutations/__tests__/deactivate-workspace.integration.test.ts` (new)
- `apps/api/src/modules/workspaces/mutations/__tests__/restore-workspace.integration.test.ts` (new)
- `apps/api/src/modules/workspaces/queries/__tests__/restorable-workspace.integration.test.ts` (new)
- `apps/api/src/modules/workspaces/members/__tests__/central-guard-deactivation.integration.test.ts` (new) — covers the central-guard cases against representative mutations
- `apps/api/src/modules/workspaces/invitations/__tests__/accept-deactivation.integration.test.ts` (new)
- Optionally extend existing `apps/api/src/modules/workspaces/members/ownership-flows.integration.test.ts` with the leave/transfer rejection cases instead of a new file
- `apps/api/test/helpers/...` — reuse only; do not introduce new test infrastructure

## Acceptance Criteria

- All cases above are covered.
- All tests pass locally and in CI.
- Activity-metadata denylist invariant is enforced for the two new
  activity types.

## Test Expectations

- This is the test task. No follow-up coverage is owed elsewhere
  for backend behavior.

## Permission / Security Notes

- Error codes match the spec (`NOT_FOUND` vs `FORBIDDEN` parity
  with 0014).
- Cross-workspace enumeration is not possible via either mutation
  or query response shape.

## Activity Logging Notes

- Tests assert the two new activity rows are present, in-
  transaction, with the documented metadata shapes.

## Handoff Notes

- Dashboard work begins with task 09 once these tests pass.
