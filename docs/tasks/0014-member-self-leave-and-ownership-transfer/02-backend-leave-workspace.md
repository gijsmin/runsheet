# 02. Backend `leaveWorkspace` mutation

## Goal

Implement `leaveWorkspace(workspaceId)` per
[0014 §API or Handler Changes](../../specs/0014-member-self-leave-and-ownership-transfer.md).

## Dependencies

- 0001 (workspace memberships, last-Owner protection helper).

## Scope

- SDL: extend `apps/api/schema/workspace.schema.graphql` with the
  mutation. Run `pnpm codegen`.
- Resolver:
  `apps/api/src/modules/workspaces/mutations/leave-workspace.ts`:
  1. `requireAuth(ctx)`.
  2. Resolve the caller's active workspace membership; reject
     `FORBIDDEN` if none.
  3. Last-Owner protection: count active Owner memberships; reject
     `LAST_OWNER_PROTECTED` when the caller is the only active Owner.
  4. Inside a transaction:
     - Set `workspace_memberships.status = 'removed'`,
       `removed_at = now()`.
     - Cascade-remove the caller's `event_memberships` rows.
     - Record `workspace.member_left` with metadata
       `{ cascaded_event_memberships: <count> }`.
  5. Return `{ success: true }`.
- Use the activity helper at
  `apps/api/src/modules/workspaces/members/activity.ts` (or its
  current location) and extend it with `recordWorkspaceMemberLeft`.

## Non-scope

- Transfer ownership — task 03.
- Dashboard wiring — tasks 05 + 07.

## Implementation Notes

- Reuse the same last-Owner protection helper used by
  `removeWorkspaceMember`.
- Per [operating-manual.md §4](../../dev/operating-manual.md), use the
  transaction's `repos` and write activity inside the transaction.
- Do not revoke the caller's auth session; the dashboard handles
  navigation.

## Likely Files / Modules

- `apps/api/schema/workspace.schema.graphql`
- `apps/api/src/modules/workspaces/mutations/leave-workspace.ts` (new)
- `apps/api/src/modules/workspaces/members/activity.ts`
- `apps/api/src/modules/workspaces/resolvers.ts`

## Acceptance Criteria

- Mutation rejects when the caller is the only active Owner.
- Mutation cascade-removes event memberships.
- Activity row exists with the documented metadata shape.

## Test Expectations

- Integration coverage lives in task 04.

## Permission / Security Notes

- The mutation is caller-scoped; no client-supplied membership id is
  trusted.

## Activity Logging Notes

- `workspace.member_left` per spec.

## Handoff Notes

- Task 05 wires the dashboard affordance.
