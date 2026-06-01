# 04. Account dialog shell and tab routing

## Goal

Implement the dialog visual shell (top bar + left rail with identity
block and tab nav on desktop, horizontal pill row on mobile) and
wire the active tab to the `account` search param from task 03.
Disabled tab items must still switch the right pane to a "Coming
soon" placeholder when activated.

## Context

[Spec 0009 §UI Notes — Dialog shell](../../specs/0009-user-account-and-profile.md)
specifies a desktop layout with a left rail (identity block + tab
nav) and a right pane that scrolls independently, and a mobile
layout where the left rail collapses to a horizontally-scrolling
pill row.

Five tabs: Profile (the only one with real content in 0009),
Password, Sessions, Google account, Notifications. The four non-
Profile tabs are **selectable placeholder tabs** — they carry a
visible "Coming soon" badge, remain fully clickable and
keyboard-activatable, and switch the right pane to the placeholder.
They do **not** carry `aria-disabled` or HTML `disabled` (the
shipped `TabsTrigger` treats `aria-disabled` as non-interactive,
which would contradict the selectable behaviour).

## Dependencies

- Task 03 (the dialog is already mounted and the search-param
  helpers exist).

## Scope

- Implement `apps/dashboard/src/modules/account/components/account-dialog.tsx`
  by composing the `Dialog` primitive from
  `@runsheet/ui/components/ui/dialog`:
  - `DialogOverlay` (backdrop).
  - `DialogContent` (centered popup, sized for the settings hub —
    wider than the default `sm:max-w-md`).
  - Top bar with title `account.shellTitle` / "Account" and an
    explicit close button using `DialogClose` (label
    `account.close`).
  - Below the top bar: a two-pane container that switches between
    desktop and mobile layouts via Tailwind responsive classes (no
    new viewport hook; use container queries or breakpoint
    utilities consistent with the rest of the dashboard).
- Add `apps/dashboard/src/modules/account/components/account-dialog-identity.tsx`
  — top of the desktop left rail; avatar + display name + email
  drawn from the viewer (via `useViewer` from task 02 or directly
  from `useAppBootstrap`). Hidden on mobile.
- Add `apps/dashboard/src/modules/account/components/account-tab-nav.tsx`
  — five tab items. All five route via `setAccountTab(router, …)`
  when activated. The four non-Profile items carry a visible
  "Coming soon" `Badge` next to the label; they are not
  `aria-disabled` and not HTML `disabled`. Standard tablist
  arrow-key navigation cycles all five.
  - Use the `Tabs` primitive from
    `packages/ui/src/components/ui/tabs.tsx`. Desktop uses
    `orientation="vertical"` with the default variant; mobile uses
    `orientation="horizontal"` with `variant="pill"` (see
    `packages/ui/CLAUDE.md` for operator-app pill tabs).
- Add `apps/dashboard/src/modules/account/components/account-tab-panel.tsx`
  — right pane. Reads the active tab from the layout's search and
  renders:
  - `<ProfileTab />` (task 05) when `account === "profile"` (the
    default).
  - `<TabComingSoon kind={…} />` (task 07) for the other four
    tabs.
- Close handler: X button + Escape (handled by the dialog
  primitive) + backdrop click all call `closeAccountDialog` from
  task 03's helper. The dialog primitive's `onOpenChange` is the
  hook for X + Escape + backdrop in `@base-ui/react/dialog`; map
  the close transition to `closeAccountDialog(navigate)`.
- Apply the design's visual tokens: shadcn-named utilities first
  (`bg-popover`, `text-foreground`, `border-border`), v2.5-only
  utilities (`bg-sb-bg`, `text-text-2`) only when the operator-app
  intent has no shadcn equivalent (see
  `packages/ui/CLAUDE.md`).

## Non-scope

- Profile tab content — owned by task 05.
- Avatar control — owned by task 06.
- Placeholder tab panels — owned by task 07 (this task imports
  them; their copy and component land there).
- User-menu trigger — owned by task 08.
- i18n keys and accessibility polish pass — task 09 (this task
  references the keys but task 09 lands them).

## Implementation Notes

- The dialog renders inside `_app/route.tsx`'s `<Outlet />`
  siblings (already mounted in task 03). This task swaps the stub
  in task 03 for the real shell.
- Mobile breakpoint: use the dashboard's standard `md:` Tailwind
  threshold so the layout matches other dashboard surfaces. On
  small viewports, hide the identity block, replace the left rail
  with a horizontal pill row at the top of the dialog content, and
  let the right pane fill the remaining height.
- Placeholder tab affordance: render a small "Coming soon"
  `Badge` next to the label. Do **not** use `aria-disabled` and
  do **not** use the HTML `disabled` attribute. Both would make
  the trigger non-interactive in the shipped `TabsTrigger`
  (`aria-disabled:pointer-events-none`), defeating the purpose
  of switching the right pane.

## Likely Files / Modules

- `apps/dashboard/src/modules/account/components/account-dialog.tsx`
  (extend from stub).
- `apps/dashboard/src/modules/account/components/account-dialog-identity.tsx`
  (new).
- `apps/dashboard/src/modules/account/components/account-tab-nav.tsx`
  (new).
- `apps/dashboard/src/modules/account/components/account-tab-panel.tsx`
  (new).

## Acceptance Criteria

- The dialog renders on every authenticated page when
  `?account=…` is set.
- Tab nav switches the active tab via the URL (the URL updates;
  the right pane swaps content; the dialog stays open).
- Desktop renders the left rail (identity block + tab nav) and the
  right pane side-by-side.
- Mobile renders the horizontal pill row at the top with the
  right pane below, no page overflow, and the dialog content
  scrolls inside the dialog (not the page).
- Placeholder tabs carry a visible "Coming soon" Badge, are
  fully clickable and keyboard-activatable, are included in
  tablist arrow-key navigation, and switch the right pane to
  their "Coming soon" placeholder via `setAccountTab`.
- X button, Escape key, and backdrop click all close the dialog by
  stripping only the `account` key from the current route's
  search.

## Test Expectations

- N/A in this task — visual shell verified manually via the
  preview workflow.

## Permission / Security Notes

- N/A.

## Activity Logging Notes

- N/A.

## Handoff Notes

- Task 05 mounts the Profile tab content inside the right pane
  for `account === "profile"`.
- Task 07 provides the `TabComingSoon` component imported by the
  tab panel for the four disabled tabs.
