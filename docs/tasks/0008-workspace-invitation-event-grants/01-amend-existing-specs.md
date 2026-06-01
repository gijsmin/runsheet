# 01. Amend existing specs to reflect invitation event grants

## Goal

Bring `docs/specs/0001-core-foundation.md` and
`docs/specs/0006-workspace-members-and-invitations.md` in line with the
shipped invitation event-grant behavior so subsequent tasks (and later
specs) have a single source of truth. Pure documentation amendments. No
code changes.

## Context

[0008-workspace-invitation-event-grants.md §Required Amendments to
Existing Specs](../../specs/0008-workspace-invitation-event-grants.md)
enumerates the exact amendments. Today 0001 and 0006 still say
"invitations carry only a workspace role", which contradicts the shipped
`InviteWorkspaceMemberInput.eventGrants` input and
`WorkspaceInvitation.eventGrants` field.

## Dependencies

- 0008 spec is approved.

## Scope

- Amend `docs/specs/0001-core-foundation.md`:
  - §Data Model Changes → `workspace_invitations`: add a documented row
    for the `event_grants` JSONB column with a link to 0008.
  - §Validation Rules → `inviteWorkspaceMember`: add one sentence
    pointing at 0008 for the optional `eventGrants` validation rules.
  - §State Transitions → Workspace invitation: add one sentence noting
    that accept also materializes attached event grants per 0008.
  - §Activity Log: amend the `workspace.member_invited` metadata note
    to reference the `event_grants` extension introduced by 0008.
- Amend `docs/specs/0006-workspace-members-and-invitations.md`:
  - Replace "An invitation only assigns a workspace role. Event
    memberships are granted separately when event-specific access is
    needed." with a sentence pointing at 0008.
  - Update the Invite dialog UI section to mention the new Event
    access section (no full UI duplication; cross-reference 0008).
  - Update the pending invitation drawer section to mention the
    "Will receive on accept" / "Will not apply" badges (cross-reference
    0008).

## Non-scope

- Code changes.
- Reordering the existing sections.
- Renaming or re-numbering activity types.
- Editing the activity domain doc — separate task; this one keeps
  scope to spec amendments only.

## Implementation Notes

- Keep amendments minimal: a few sentences and a cross-reference each.
  Do not rewrite the existing prose.
- Preserve the existing heading anchors so cross-spec links continue to
  resolve.

## Likely Files / Modules

- `docs/specs/0001-core-foundation.md`
- `docs/specs/0006-workspace-members-and-invitations.md`

## Acceptance Criteria

- 0001 no longer claims invitations carry only a workspace role; the
  relevant sections cross-reference 0008.
- 0006's Invite dialog and pending-invitation drawer sections
  cross-reference 0008 for the Event access UI.
- No prose changes outside the documented sections.
- `pnpm check` (Biome's repo-wide formatter check, used by the
  operating manual) reports no formatting issues introduced by the
  edits.

## Test Expectations

- No tests in this task.

## Permission / Security Notes

- N/A (documentation only).

## Activity Logging Notes

- N/A.

## Handoff Notes

- Task 02 implements the backend tightening that the amended specs now
  describe.
- Task 03 covers the activity-metadata extension referenced in the
  amended 0001 §Activity Log.
