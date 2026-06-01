# 15. Manual QA

## Goal

Validate the end-to-end deactivation/restore experience in the
preview workflow against
[0015 §Test Plan and §Acceptance Criteria](../../specs/0015-workspace-deactivation-and-deletion.md).

## Dependencies

- Tasks 10–14 merged or under review on a single branch.

## Scope

Run the following manual flows against the preview environment.
Document outcomes (pass/fail + screenshot or note) in the
implementation handoff or a short manual-QA log.

### Happy path

1. Sign in as a workspace Owner.
2. Navigate to `/:workspaceSlug/settings` and open the Danger
   zone. Confirm "Deactivate workspace…" is enabled and uses the
   locked verb.
3. Click "Deactivate workspace…". The confirmation dialog opens.
   - Focus enters the typed-name input.
   - The destructive button is disabled.
   - Type the workspace name; confirm case-insensitive trim-
     tolerant match enables the button.
4. Click "Deactivate workspace". The mutation runs.
5. On success, the dashboard redirects to `/workspaces` with the
   inline success banner anchored to the closed workspace row.
6. Open the workspace switcher; confirm the closed workspace
   appears in the Closed group with a "Deactivated" badge.
7. Click the closed-group row; the restore surface opens at
   `/:workspaceSlug/closed`.
8. Click "Restore workspace"; the dashboard navigates to the
   workspace's events page; active events appear unchanged from
   before deactivation.

### Member-side experience

1. Sign in as an active non-Owner member of the workspace.
2. Confirm the Danger zone "Deactivate workspace" row is
   disabled, with helper copy "Only the workspace Owner can
   deactivate this workspace.".
3. Have the Owner deactivate the workspace.
4. The member refreshes the page. Confirm they land on
   `/workspaces`, the deactivated workspace is not present in
   their workspace list, and the switcher does not surface it.
5. Have the Owner restore the workspace. Confirm the member
   regains access on next page refresh without any further
   action.

### Cross-workspace and authorization

1. As a user who is not a member of the workspace, navigate to
   `/:workspaceSlug/closed`. Confirm a standard 404 is rendered
   without leaking workspace existence.
2. Have an Admin (active non-Owner) of the workspace navigate to
   `/:workspaceSlug/closed`. Confirm the same 404 — Admins are
   not the Owner-of-record.
3. Confirm the workspace slug is still globally reserved while
   deactivated by attempting to create a new workspace with the
   same slug (expect a slug-taken error from
   `createWorkspace`).

### External token surfaces

1. While the workspace is deactivated, attempt to accept a
   pre-existing invitation to that workspace. Confirm the
   invitation rejects with a clear "no longer accepting members"
   message and is marked revoked in the database.
2. If an order portal link exists for the workspace, open it.
   Confirm a generic closed-workspace response (no workspace
   name leaks).

### Email best-effort

1. Inspect the email outbox after deactivation. Confirm one
   `system.workspace_deactivated.*` row per active member except
   the deactivating Owner.
2. Confirm the rendered subject and body use the locked
   "Deactivate" wording and contain no hard-delete promise.

### Visual / a11y

1. Keyboard-navigate the deactivation dialog. Confirm tab order,
   Escape behavior, and focus return.
2. Use a screen reader to read the restore page; confirm the
   workspace name and state are announced.
3. Resize the browser to mobile widths. Confirm the dialog
   converts to a bottom sheet and the restore page card stacks
   full-width.

### No-hard-delete check

- Search visible copy across the Danger zone, the dialog, the
  workspaces list, the switcher, the restore page, and the
  notification email. Confirm no string promises permanent
  deletion, scheduled deletion, a grace period, or any future
  destructive cleanup.

## Non-scope

- Automated end-to-end tests (out of scope per the dashboard
  testing convention).
- Future hard-delete or retention behavior verification.

## Acceptance Criteria

- Every flow above passes against the preview build.
- No regressions in 0014 leave/transfer flows (sanity check by
  running through Leave workspace once on a non-deactivated
  workspace).

## Test Expectations

- This task is the verification gate before merging the feature
  to main.

## Permission / Security Notes

- Confirm that no cross-workspace data leaks via any of the
  flows above.

## Activity Logging Notes

- Spot-check the activity feed: the two new activity rows appear
  with the documented metadata shapes; no secret or PII is
  visible.

## Handoff Notes

- Once this task passes, the feature is ready to merge.
- Capture any leftover open questions surfaced during manual QA
  in a follow-up issue; do not block merge on cosmetic items
  unless they violate the spec acceptance criteria.
