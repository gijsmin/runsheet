# 06. Dashboard "Transfer ownership" affordance

## Goal

Wire the "Transfer ownership" kebab + destructive confirm dialog on
a non-Owner active member's row in the member detail drawer per
[0014 §UI Notes](../../specs/0014-member-self-leave-and-ownership-transfer.md).

## Dependencies

- Task 03 (mutation).

## Scope

- Add gql.tada mutation document
  `apps/dashboard/src/graphql/mutations/transfer-workspace-ownership.ts`.
- Add hook
  `apps/dashboard/src/modules/workspaces/members/api/use-transfer-workspace-ownership.ts`.
- Update the member detail drawer:
  - Owner viewers see a "Transfer ownership" kebab item on non-Owner
    active rows.
- Add `transfer-ownership-confirm-dialog.tsx`:
  - Title `members.detail.transferOwnership.dialog.title`.
  - Body referencing the target and the chosen new caller role.
  - Role select (workspace-scope, non-Owner, non-deleted), default
    Admin.
  - Confirm button uses destructive style.
- After success, refetch `AppBootstrapQuery` and the members list.

## Non-scope

- Backend changes — task 03.

## Implementation Notes

- Reuse the existing workspace-role options query used by the role
  select elsewhere in 0006/0007.

## Likely Files / Modules

- `apps/dashboard/src/graphql/mutations/transfer-workspace-ownership.ts`
  (new)
- `apps/dashboard/src/modules/workspaces/members/api/use-transfer-workspace-ownership.ts`
  (new)
- `apps/dashboard/src/modules/workspaces/members/components/transfer-ownership-confirm-dialog.tsx`
  (new)
- `apps/dashboard/src/modules/workspaces/members/components/member-detail-drawer.tsx`

## Acceptance Criteria

- The kebab item is visible only when the caller is Owner and the
  target is an active non-Owner.
- The dialog opens with the documented copy and role select.
- Confirm fires `transferWorkspaceOwnership` and the dashboard
  refreshes bootstrap + members.

## Test Expectations

- Pure-helper test in task 09 for the transfer-payload helper.

## Permission / Security Notes

- Frontend gating is convenience only; the backend re-checks
  Owner-target.

## Activity Logging Notes

- N/A in the dashboard.

## Handoff Notes

- Task 08 lands i18n + accessibility polish.
