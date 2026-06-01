# 07. UserMenu "Leave workspace" entry

## Goal

Add a "Leave workspace" menu item to the sidebar `UserMenu` between
"Account" and "Sign out", visible only when an active workspace
context exists.

## Dependencies

- Task 05.

## Scope

- Update `apps/dashboard/src/components/shell/user-menu.tsx` to insert
  the new menu item. Clicking opens the same destructive confirm
  dialog used in the drawer.
- The item is hidden when the user is on `/account` or on
  `/workspaces` (no active workspace).

## Non-scope

- The dialog itself — task 05.

## Implementation Notes

- The dialog component is reusable; render it in the shell when the
  user opens the menu item.

## Likely Files / Modules

- `apps/dashboard/src/components/shell/user-menu.tsx`

## Acceptance Criteria

- Menu item visible only when an active workspace context exists.
- Clicking opens the confirm dialog and after confirm navigates per
  task 05.

## Test Expectations

- None — manual verification.

## Permission / Security Notes

- N/A.

## Activity Logging Notes

- N/A.

## Handoff Notes

- Task 08 lands i18n + accessibility polish.
