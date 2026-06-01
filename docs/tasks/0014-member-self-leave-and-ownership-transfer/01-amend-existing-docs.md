# 01. Amend existing docs

## Goal

Update existing canonical docs to list the new activity types and
point at 0014 for the explicit transfer flow.

## Dependencies

- 0014 spec approved.

## Scope

- Amend `docs/domains/activity.md` §Workspace Activity catalog:
  - Add `workspace.member_left` with metadata
    `{ cascaded_event_memberships: <int> }`.
  - Add `workspace.ownership_transferred` with metadata
    `{ from_membership_id, to_membership_id, demoted_to_role_id }`.
- Amend `docs/domains/workspaces.md` §Removing Members:
  - Add one sentence noting that members may also remove themselves
    via `leaveWorkspace`, with last-Owner protection.
- Amend `docs/domains/users-roles-and-permissions.md` §Owner:
  - Replace "Ownership transfer should be explicit." with a sentence
    pointing at 0014 and the dedicated mutation.
- Amend `docs/specs/0006-workspace-members-and-invitations.md`:
  - In Non-Goals / Open Questions, point at 0014 for the explicit
    transfer flow and self-leave behavior.
  - Update the Remove member section to mention the Leave button
    replacement on self rows.

## Non-scope

- Code changes.

## Implementation Notes

- Keep amendments minimal: a few sentences and cross-references.

## Likely Files / Modules

- `docs/domains/activity.md`
- `docs/domains/workspaces.md`
- `docs/domains/users-roles-and-permissions.md`
- `docs/specs/0006-workspace-members-and-invitations.md`

## Acceptance Criteria

- The activity domain doc lists both new types.
- The workspaces and users-roles-and-permissions docs reference 0014
  rather than describing transfer as future.
- 0006 cross-references 0014 instead of marking the flow as deferred.

## Test Expectations

- None.

## Permission / Security Notes

- N/A (docs only).

## Activity Logging Notes

- N/A in this task (the wiring lives in tasks 02 + 03).

## Handoff Notes

- Tasks 02 and 03 implement the backend.
