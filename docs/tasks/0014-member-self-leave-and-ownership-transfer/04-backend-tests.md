# 04. Backend tests for both mutations

## Goal

Cover `leaveWorkspace` and `transferWorkspaceOwnership` with
integration tests per
[0014 §Test Plan](../../specs/0014-member-self-leave-and-ownership-transfer.md).

## Dependencies

- Tasks 02, 03.

## Scope

`leaveWorkspace`:

- Removes the caller's membership and records `workspace.member_left`
  with the cascaded count.
- Cascade-removes the caller's event memberships.
- Rejects with `LAST_OWNER_PROTECTED` when the caller is the only
  active Owner.
- Succeeds for an Admin caller; rejects for an unauthenticated caller.
- Does not revoke the caller's auth session.

`transferWorkspaceOwnership`:

- Swaps roles atomically and writes the three documented activity
  rows in one transaction.
- Rejects when caller is not Owner.
- Rejects when target is missing, removed, in a different workspace,
  or already Owner.
- Rejects when `demoteCallerToRoleId` is event-scope, deleted, or the
  Owner role.
- Workspace isolation: cannot operate on a membership in another
  workspace.

## Non-scope

- Dashboard tests — task 09.

## Implementation Notes

- Use `describeWithTestApp`.
- Seed multiple Owners to test the non-last-Owner leave path.

## Likely Files / Modules

- `apps/api/src/modules/workspaces/mutations/leave-workspace.integration.test.ts`
  (new)
- `apps/api/src/modules/workspaces/mutations/transfer-workspace-ownership.integration.test.ts`
  (new)

## Acceptance Criteria

- Every documented case passes.

## Test Expectations

- DB- and app-backed integration tests.

## Permission / Security Notes

- Tests verify last-Owner protection, Owner-target rule, and
  workspace isolation.

## Activity Logging Notes

- Tests verify the documented metadata shapes.

## Handoff Notes

- Closes the backend slice.
