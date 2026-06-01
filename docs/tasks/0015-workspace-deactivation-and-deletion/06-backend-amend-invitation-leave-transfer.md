# 06. Backend amendments — invitation, leave, transfer

## Goal

Ensure existing mutations from
[0006](../../specs/0006-workspace-members-and-invitations.md) and
[0014](../../specs/0014-member-self-leave-and-ownership-transfer.md)
reject coherently on a deactivated workspace per
[0015 §Token/Code Handling and §Decisions Applied (D12)](../../specs/0015-workspace-deactivation-and-deletion.md).

## Dependencies

- Task 03 (central guard).

## Scope

- `acceptWorkspaceInvitation`
  (`apps/api/src/modules/workspaces/mutations/accept-workspace-invitation.ts`
  or current location):
  - Inside the accept transaction, re-check the target workspace's
    `deactivated_at`. If non-null, reject the mutation with
    `INVALID_INPUT` (or the existing canonical "invitation cannot
    be accepted" code) and a stable message that maps to
    `"This workspace is no longer accepting members."`.
  - Mark the invitation row as revoked using the existing
    revocation pattern, with `revocation_reason = 'workspace_deactivated'`.
    (Reuse whatever column 0006 already tracks for revocation; if
    no `revocation_reason` column exists, add the value to the
    existing revocation status field or extend the metadata
    object documented in 0006 — coordinate with 0006's existing
    convention.)
  - This is an explicit in-transaction check because
    `acceptWorkspaceInvitation` runs without the central
    `requireWorkspacePermission` helper (the caller is not yet a
    member). The central guard does not cover it.
- `leaveWorkspace` and `transferWorkspaceOwnership` (both in
  `apps/api/src/modules/workspaces/mutations/`):
  - No code change required. They already call
    `requireWorkspacePermission`. Once task 03 lands, both
    mutations reject by default on deactivated workspaces with
    `NOT_FOUND`. Confirm via a smoke check that neither mutation
    passes `allowDeactivated: true`.
- Note in code (a short JSDoc comment above each of the three
  mutations is sufficient) that deactivated-workspace rejection is
  enforced via the central guard (leave/transfer) or via the
  explicit in-transaction re-check (invitation accept).

## Non-scope

- Portal links, briefing pages, and other external token-bearing
  surfaces. Those surfaces are amended in their own specs/tasks
  (the spec lists the expected behavior; the actual wiring belongs
  to the owning spec's task directory, not 0015a). If those
  amendments do not already exist when this task lands, file
  follow-up tickets — do not implement them here.
- 0014 affordance UI behavior beyond what the central guard now
  rejects.
- Tests (task 08).

## Implementation Notes

- The invitation-accept in-transaction check is the load-bearing
  one. A race exists between `requireWorkspacePermission` (which is
  not called by accept) and the deactivation transaction; the
  in-transaction re-check inside the accept's row-lock window
  closes that race.
- If the invitation revocation needs additional metadata (e.g. a
  reason key), add it via the existing 0006 revocation pattern,
  not via a new schema.
- Do not change SDL for `leaveWorkspace` /
  `transferWorkspaceOwnership`. Error codes flow through the
  existing surfaces.

## Likely Files / Modules

- `apps/api/src/modules/workspaces/mutations/accept-workspace-invitation.ts`
- `apps/api/src/modules/workspaces/mutations/leave-workspace.ts`
- `apps/api/src/modules/workspaces/mutations/transfer-workspace-ownership.ts`

## Acceptance Criteria

- `acceptWorkspaceInvitation` rejects on deactivated workspace
  inside its accept transaction and marks the invitation revoked
  with reason `workspace_deactivated`.
- `leaveWorkspace` rejects on deactivated workspace via the
  central guard.
- `transferWorkspaceOwnership` rejects on deactivated workspace
  via the central guard.
- No mutation in 0014 passes `allowDeactivated: true` to the
  central helper.

## Test Expectations

- Integration coverage lives in task 08:
  - Invitation accept rejects on deactivated workspace and revokes
    the invitation with the documented reason.
  - Leave and transfer mutations both reject on deactivated
    workspace.

## Permission / Security Notes

- Invitation accept reads workspace state directly; the
  in-transaction re-check avoids a race window where the workspace
  flips to deactivated between the bearer-token validation and the
  membership insert.

## Activity Logging Notes

- No new activity types are added by this task. Existing
  invitation-revoked / leave / transfer activity entries continue
  to fire from the existing mutations; this task only adds the
  deactivation rejection path on accept.
- If 0006 already records `workspace.invitation_revoked` (or
  equivalent) on revocation, ensure that row is written when the
  invitation is auto-revoked by this path.

## Handoff Notes

- Task 08 covers tests including the explicit accept-rejection
  case.
