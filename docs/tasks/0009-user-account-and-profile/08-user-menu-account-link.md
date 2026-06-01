# 08. UserMenu Account trigger

## Goal

Wire the existing "Account" menu item in
`apps/dashboard/src/components/shell/user-menu.tsx` to open the
account dialog **in place** by updating current-route search params
to `{ account: "profile" }`. Do not navigate to a separate
`/account` route — none exists.

## Context

Today `shell.userMenu.account` renders a `DropdownMenuItem` with no
`onSelect` or `to` prop, so clicking it does nothing. Task 03 added
the global dialog mount and the `openAccountDialog` helper that
preserves the pathname and unrelated search params; this task closes
the loop in the shell.

## Dependencies

- Task 03 (`openAccountDialog` helper exists and the dialog is
  globally mounted).

## Scope

- Replace the `DropdownMenuItem`'s no-op body with an `onSelect`
  handler that calls
  `openAccountDialog(navigate, "profile")` from task 03's helper.
  The handler runs on the **current route**, so the pathname and
  all unrelated search params are preserved while `account=profile`
  is added.
- Do **not** use a `<Link to="/account">…</Link>` — there is no
  `/account` route file.
- Keep the existing icon `aria-hidden="true"`.
- Keep the existing accessible label "Account" (i18n key
  `shell.userMenu.account`).
- Verify the menu closes on activation and focus returns to the
  trigger (per the existing `DropdownMenu` behaviour).

## Non-scope

- Other menu items.
- Adding a "Leave workspace" entry — owned by 0014 task 03.
- Building the dialog itself — owned by tasks 03 / 04 / 05 / 06 /
  07.

## Implementation Notes

- The shell uses `@runsheet/ui` `DropdownMenu` primitives.
  `DropdownMenuItem` accepts an `onSelect` callback that fires on
  click and on keyboard activation (Enter / Space). Use that
  rather than wrapping the item in a `Link`.
- `useNavigate()` from `@tanstack/react-router` gives the binding
  for the helper. Pass the current navigator so the search update
  happens on whatever route the user is currently viewing.
- The helper from task 03 handles the search-update plumbing;
  this task should not re-implement search merge logic.

## Likely Files / Modules

- `apps/dashboard/src/components/shell/user-menu.tsx`.

## Acceptance Criteria

- Clicking or activating the "Account" menu item opens the
  account dialog on the **current page** by adding
  `account=profile` to the URL search.
- The current pathname is unchanged after activation; unrelated
  search params (if any) are preserved.
- The menu item works whether or not the user has an active
  workspace.
- Keyboard activation (Enter / Space) works the same as click.
- The menu item retains its accessible label and icon
  affordances.
- No `<Link to="/account">` exists anywhere in the shell.

## Test Expectations

- None — verified manually via the preview workflow on each
  surface listed in the spec's acceptance criteria (workspaces
  selection, workspace creation, workspace events list, event
  detail).

## Permission / Security Notes

- N/A.

## Activity Logging Notes

- N/A.

## Handoff Notes

- Task 09 polishes i18n and accessibility across the surface.
