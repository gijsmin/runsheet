# 04. Member-mutation enforcement

## Goal

Wire `canInviteWorkspaceUser` enforcement into the two membership-adding
mutations: `inviteWorkspaceMember` and `acceptWorkspaceInvitation`.
Use the workspace-scoped advisory-lock pattern from
[0014-member-self-leave-and-ownership-transfer.md](../../specs/0014-member-self-leave-and-ownership-transfer.md)
to make the check race-safe.

## Dependencies

- Task 02 (entitlements helpers).
- Task 03 (recompute helper).

## Scope

### `inviteWorkspaceMember`

In `apps/api/src/modules/workspaces/members/mutations/invite-workspace-member.ts`:

Inside the existing transaction (after permission checks, before
the invitation insert):

```ts
await repos.workspaceMemberships.lockWorkspaceMemberships(workspaceId);
const result = await canInviteWorkspaceUser(repos, workspaceId);
if (!result.ok) {
  throw new GraphQLError("Plan limit reached", {
    extensions: {
      code: "PLAN_LIMIT_EXCEEDED",
      resource: "workspace_users",
      current: result.current,
      limit: result.limit,
    },
  });
}
// ... existing invitation insert ...
await repos.workspaceBilling.recomputeOverLimit(workspaceId);
```

The advisory lock prevents concurrent invites from both passing the
check. The recompute call updates the flag after the successful
insert (which may have pushed the count to the limit).

### `acceptWorkspaceInvitation`

Same pattern. Inside the existing accept transaction:

```ts
await repos.workspaceMemberships.lockWorkspaceMemberships(workspaceId);
const result = await canInviteWorkspaceUser(repos, workspaceId);
if (!result.ok) {
  throw new GraphQLError("Plan limit reached", {
    extensions: {
      code: "PLAN_LIMIT_EXCEEDED",
      resource: "workspace_users",
      current: result.current,
      limit: result.limit,
    },
  });
}
// ... existing acceptance insert ...
await repos.workspaceBilling.recomputeOverLimit(workspaceId);
```

The acceptance path is the second admin-add path; both must enforce.

### `removeWorkspaceMember` + `leaveWorkspace`

These DECREASE admin count, so they cannot violate the limit.
However, they must trigger `recomputeOverLimit` so the flag can
flip back to false if the workspace was previously over-limit.
Wire the recompute call inside the existing transaction.

### Error mapping

The GraphQLError extensions:

- `code: "PLAN_LIMIT_EXCEEDED"`
- `resource: "workspace_users"` (matches the catalog labels for i18n
  lookup)
- `current`: int
- `limit`: int

The dashboard error-mapping helper (task 08) consumes these.

## Non-scope

- Event-mode mutations (task 05).
- Frontend wiring (task 08).
- Tests (task 07).

## Implementation Notes

- The advisory lock function `lockWorkspaceMemberships` already
  exists per 0014; reuse it.
- Two concurrent `inviteWorkspaceMember` calls on a workspace with
  N-1 of N admins would both pass without the lock; only one
  passes with the lock.
- The check + insert + recompute must all live in the same
  transaction so the count doesn't race with another mutation.
- Locking is per-workspace, not global; concurrency on different
  workspaces remains parallel.

## Likely Files / Modules

- `apps/api/src/modules/workspaces/members/mutations/invite-workspace-member.ts`
- `apps/api/src/modules/workspaces/invitations/mutations/accept-workspace-invitation.ts`
- `apps/api/src/modules/workspaces/members/mutations/remove-workspace-member.ts`
- `apps/api/src/modules/workspaces/members/mutations/leave-workspace.ts`

## Acceptance Criteria

- `inviteWorkspaceMember` rejects with `PLAN_LIMIT_EXCEEDED` when
  the workspace is at the workspace-user limit.
- `acceptWorkspaceInvitation` rejects similarly.
- Concurrent invite calls: only one succeeds (lock test).
- `removeWorkspaceMember` and `leaveWorkspace` call
  `recomputeOverLimit` and flip `over_limit` back to false when
  applicable.
- Error response includes the documented extensions.

## Test Expectations

- Backend integration tests in task 07:
  - Free workspace with 1 admin invites another → rejected.
  - Two concurrent invites with 0 admins → only one succeeds.
  - Remove an admin from an over-limit workspace → flag flips
    false (when applicable).

## Permission / Security Notes

- The existing permission check (`workspace.members.invite`,
  `workspace.members.remove`) is unchanged.
- The plan-limit check runs AFTER the permission check.

## Activity Logging Notes

- N/A in this task. The existing invitation / membership activity
  rows from 0006 / 0014 are unchanged.

## Handoff Notes

- Task 05 wires event-mode mutations similarly.
- Task 08 surfaces the error response in the dashboard.
