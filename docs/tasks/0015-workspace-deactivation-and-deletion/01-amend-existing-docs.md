# 01. Amend existing docs

## Goal

Update existing canonical docs to reflect the locked deactivation
flow so the implementation tasks that follow can cite already-
aligned sources of truth.

## Dependencies

- 0015 spec approved.

## Scope

- Amend [docs/specs/0001-core-foundation.md §Non-Goals](../../specs/0001-core-foundation.md):
  qualify the exclusion of workspace `status`/disabling so the two
  new timestamp/FK columns introduced in task 02 are permitted.
  Make explicit that no `workspaces.status` enum is introduced; the
  permitted primitive is `workspaces.deactivated_at` plus
  `workspaces.deactivated_by`.
- Amend [docs/specs/0005-workspace-settings.md](../../specs/0005-workspace-settings.md):
  in §Decisions Applied, §UI Notes (Danger zone destructive action
  list), and §Open Questions, replace the disabled "Delete
  workspace" placeholder description with the active "Deactivate
  workspace" flow. Cross-reference 0015 and the
  `workspaceSettings.dangerZone` i18n keys updated in task 13.
- Amend [docs/specs/0006-workspace-members-and-invitations.md](../../specs/0006-workspace-members-and-invitations.md):
  document that `acceptWorkspaceInvitation` rejects on a
  deactivated workspace inside its accept transaction, marking the
  invitation revoked with reason `workspace_deactivated`.
- Amend [docs/specs/0014-member-self-leave-and-ownership-transfer.md](../../specs/0014-member-self-leave-and-ownership-transfer.md):
  document that `leaveWorkspace` and `transferWorkspaceOwnership`
  reject on deactivated workspaces through the central guard
  (no per-mutation ad-hoc check is required because the central
  helper now performs the deactivation check by default).
- Amend [docs/domains/workspaces.md §Workspace Deactivation](../../domains/workspaces.md):
  replace the future-capability framing with the locked primitive
  (`deactivated_at` plus nullable `deactivated_by`) and a forward
  reference to 0015. Also add a one-sentence note in §Workspace
  Record clarifying that `status` is not introduced; the lifecycle is
  captured by the new nullable columns.
- Amend [docs/domains/activity.md §Workspace Activity](../../domains/activity.md):
  add `workspace.deactivated` and `workspace.restored` to the
  canonical catalog with the documented metadata shapes:
  - `workspace.deactivated` metadata: `{}`.
  - `workspace.restored` metadata:
    `{ previously_deactivated_at: string, previously_deactivated_by: uuid | null }`.

## Non-scope

- Code changes.
- Permission catalog updates (live in task 03/04).
- Activity type registry updates in `apps/api/src/core/activity/types.ts`
  (live in task 04/05).
- i18n key changes (live in task 13).
- Creation of any future hard-delete or retention doc.

## Implementation Notes

- Keep amendments minimal: a few sentences and cross-references per
  doc; do not duplicate spec content.
- Reuse phrasing from 0014's amendments task
  (`docs/tasks/0014-member-self-leave-and-ownership-transfer/01-amend-existing-docs.md`)
  as a style guide.
- Do not promise hard deletion anywhere; phrasing should be
  conservative ("no data is removed; the workspace can be restored
  at any time").
- Where existing docs reference future hard-delete surface, keep that
  reference explicitly out of scope and do not create a successor
  spec or task directory.

## Likely Files / Modules

- `docs/specs/0001-core-foundation.md`
- `docs/specs/0005-workspace-settings.md`
- `docs/specs/0006-workspace-members-and-invitations.md`
- `docs/specs/0014-member-self-leave-and-ownership-transfer.md`
- `docs/domains/workspaces.md`
- `docs/domains/activity.md`

## Acceptance Criteria

- 0001 §Non-Goals no longer excludes the lifecycle primitive used by
  0015.
- 0005 documents an active Deactivate workspace flow in the Danger
  zone, with cross-references to 0015.
- 0006 documents that invitation accept rejects on deactivated
  workspace.
- 0014 documents that leave/transfer reject on deactivated workspace.
- workspaces.md describes the chosen primitive and references 0015.
- activity.md lists both new types with the documented metadata
  shapes.
- No code or schema is touched in this task.

## Test Expectations

- None.

## Permission / Security Notes

- N/A (docs only).

## Activity Logging Notes

- The new types are described in activity.md as part of this task;
  the registry update (`apps/api/src/core/activity/types.ts`) is
  task 04 / 05.

## Handoff Notes

- Task 02 ships the schema migration once the docs amendments
  merge.
- Task 13 updates the i18n bundle once the spec amendments lock
  the visible copy direction (D14 = "Deactivate").
