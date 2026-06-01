# 03. Backend `transferWorkspaceOwnership` mutation

## Goal

Implement `transferWorkspaceOwnership(workspaceId, input)` per
[0014 §API or Handler Changes](../../specs/0014-member-self-leave-and-ownership-transfer.md).

## Dependencies

- 0001.

## Scope

- SDL additions per spec; run `pnpm codegen`:

  ```graphql
  input TransferWorkspaceOwnershipInput {
    targetMembershipId: ID!
    demoteCallerToRoleId: ID!
  }

  type TransferWorkspaceOwnershipPayload {
    workspace: Workspace!
    previousOwner: WorkspaceMember!
    newOwner: WorkspaceMember!
  }

  extend type Mutation {
    transferWorkspaceOwnership(
      workspaceId: ID!
      input: TransferWorkspaceOwnershipInput!
    ): TransferWorkspaceOwnershipPayload!
  }
  ```

- Resolver:
  `apps/api/src/modules/workspaces/mutations/transfer-workspace-ownership.ts`:
  1. `requireAuth(ctx)`.
  2. Resolve caller membership; require
     `workspace.members.update`.
  3. Owner-target check on the caller (the caller must be Owner).
  4. Load the target membership; reject `NOT_FOUND` / `INVALID_INPUT`
     per spec.
  5. Load `demoteCallerToRoleId`; reject when missing, deleted,
     `scope = 'event'`, or the Owner system workspace role.
  6. Inside a transaction:
     - Update target's `role_id` to the Owner system workspace role.
     - Update caller's `role_id` to `demoteCallerToRoleId`.
     - Record `workspace.member_role_changed` for the target.
     - Record `workspace.member_role_changed` for the caller.
     - Record `workspace.ownership_transferred` for the workspace
       (target: workspace).
  7. Return the updated workspace + both memberships.

## Non-scope

- Dashboard wiring — task 06.

## Implementation Notes

- The two role-change activity rows mirror the existing
  `updateWorkspaceMemberRole` helper; reuse it.
- `recordWorkspaceOwnershipTransferred` is a new helper alongside
  the existing activity helpers.

## Likely Files / Modules

- `apps/api/schema/workspace.schema.graphql`
- `apps/api/src/modules/workspaces/mutations/transfer-workspace-ownership.ts`
  (new)
- `apps/api/src/modules/workspaces/members/activity.ts`
- `apps/api/src/modules/workspaces/resolvers.ts`

## Acceptance Criteria

- The mutation atomically swaps roles and writes the three activity
  rows.
- Rejects Owner caller demoting to the Owner role itself.
- Rejects when the target is missing, removed, or in a different
  workspace.

## Test Expectations

- Integration coverage in task 04.

## Permission / Security Notes

- Caller-must-be-Owner constraint is enforced server-side.
- Workspace isolation is enforced through the resolver's workspace
  resolution step.

## Activity Logging Notes

- The three documented activity rows per spec.

## Handoff Notes

- Task 06 wires the dashboard affordance.
