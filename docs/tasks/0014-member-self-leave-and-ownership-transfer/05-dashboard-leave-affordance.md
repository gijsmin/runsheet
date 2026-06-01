# 05. Dashboard "Leave workspace" affordance

## Goal

Wire the "Leave workspace" button on the caller's row in the member
detail drawer per
[0014 §UI Notes](../../specs/0014-member-self-leave-and-ownership-transfer.md).

## Dependencies

- Task 02 (mutation).

## Scope

- Add gql.tada mutation document
  `apps/dashboard/src/graphql/mutations/leave-workspace.ts`.
- Add hook
  `apps/dashboard/src/modules/workspaces/members/api/use-leave-workspace.ts`.
- Update the member detail drawer self row in
  `apps/dashboard/src/modules/workspaces/members/components/member-detail-drawer.tsx`
  (or current equivalent) to render the Leave workspace affordance
  under the workspace role card.
- Add `leave-workspace-confirm-dialog.tsx` with the documented copy.
- Handle the `LAST_OWNER_PROTECTED` error code: disable the button
  with the documented helper copy.
- After success, refetch `AppBootstrapQuery` and navigate to
  `/workspaces` (or `/workspaces/new` if no other memberships
  remain).

## Non-scope

- UserMenu link — task 07.

## Implementation Notes

- The button uses the destructive variant; the dialog uses the
  destructive confirm dialog primitive.
- Focus management: focus returns to the triggering button on
  cancel.

## Likely Files / Modules

- `apps/dashboard/src/graphql/mutations/leave-workspace.ts` (new)
- `apps/dashboard/src/modules/workspaces/members/api/use-leave-workspace.ts`
  (new)
- `apps/dashboard/src/modules/workspaces/members/components/leave-workspace-confirm-dialog.tsx`
  (new)
- `apps/dashboard/src/modules/workspaces/members/components/member-detail-drawer.tsx`

## Acceptance Criteria

- Caller's drawer row shows the Leave workspace button.
- Last-Owner state disables the button with the helper copy.
- Confirm dialog with Cancel + destructive Confirm works as
  documented.
- After leave, the dashboard navigates appropriately.

## Test Expectations

- Pure-helper tests in task 09 for the leave-decision predicate.

## Permission / Security Notes

- Frontend permission guards are convenience only.

## Activity Logging Notes

- N/A in the dashboard.

## Handoff Notes

- Task 07 adds the matching UserMenu entry.
