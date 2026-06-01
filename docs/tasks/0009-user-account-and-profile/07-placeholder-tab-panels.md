# 07. Placeholder tab panels (Password, Sessions, Google account, Notifications)

## Goal

Render the four "Coming soon" right-pane panels and the disabled
tab nav items for Password, Sessions, Google account, and
Notifications. The panels are fully passive: no mutations, no
navigation, no fetches.

## Context

[Spec 0009 §UI Notes — Coming-soon tabs](../../specs/0009-user-account-and-profile.md)
specifies an identical placeholder pattern for four tabs that are
**not** owned by 0009:

- Password is owned by [0011-password-reset-and-password-change.md](../../specs/0011-password-reset-and-password-change.md).
- Sessions is owned by [0012-session-management.md](../../specs/0012-session-management.md).
- Google account and Notifications have no owning spec yet
  (deferred).

When 0011 / 0012 / future specs ship, they replace each placeholder
with real content in place — no new route, no restructured shell.

## Dependencies

- Task 04 (the tab panel imports the placeholder when the active
  tab is one of these four).

## Scope

- Implement
  `apps/dashboard/src/modules/account/components/tab-coming-soon.tsx`
  — a single shared component that accepts:
  - `kind`: `"password" | "sessions" | "google" | "notifications"`.
  - Renders the design-derived header (tab name + the per-tab
    subtitle below) and a centered placeholder body.
- The component is mounted from `<AccountTabPanel>` (task 04)
  whenever the active tab is one of the four disabled values.
- Subtitle copy (matches the design screens):
  - Password (`account.tabs.password.subtitle`): "Change the
    password you use to sign in. You'll stay signed in on this
    device."
  - Sessions (`account.tabs.sessions.subtitle`): "Manage devices
    currently signed in to your Runsheet account."
  - Google account (`account.tabs.google.subtitle`): "Use Google
    to sign in to Runsheet faster, and optionally connect your
    Google Calendar."
  - Notifications (`account.tabs.notifications.subtitle`):
    "Choose which emails Runsheet sends you about your events
    and account."
- Body copy: a generic placeholder block keyed by
  `account.placeholders.comingSoon.title` and
  `account.placeholders.comingSoon.body`.
- Tab nav items for these four tabs (in task 04's `AccountTabNav`)
  carry a visible "Coming soon" `Badge` next to the label. They
  are NOT `aria-disabled` and NOT HTML `disabled`. They participate
  in tablist arrow-key navigation like any other tab. Selecting
  one calls `setAccountTab(router, kind)` so the right pane
  updates to the placeholder.

## Non-scope

- Real content for any of the four tabs — owned by 0011, 0012, and
  the (future) Google account / Notifications specs.
- Tab nav implementation — owned by task 04 (this task documents
  the disabled-affordance expectations but does not own the markup).

## Implementation Notes

- The placeholder body is purely presentational. Do **not** add
  fetches, mutations, or hidden hooks behind the placeholder.
- Reuse the dashboard's standard typography classes
  (`text-foreground`, `text-muted-foreground`) and Tailwind layout
  utilities. No new tokens.

## Likely Files / Modules

- `apps/dashboard/src/modules/account/components/tab-coming-soon.tsx`
  (new).

## Acceptance Criteria

- Each disabled tab opens its placeholder when activated.
- None of the four placeholders navigates to a different route.
- None of the four placeholders fires a mutation or starts a
  fetch.
- The tab nav items for the four placeholders carry a visible
  "Coming soon" Badge next to the label; they are selectable
  (no `aria-disabled`, no HTML `disabled`).
- Each placeholder header matches the design-derived subtitle
  copy listed above.

## Test Expectations

- None — purely presentational.

## Permission / Security Notes

- N/A.

## Activity Logging Notes

- N/A.

## Handoff Notes

- When 0011 ships, the Password placeholder is replaced by real
  change-password content in place. The disabled tab nav item
  becomes enabled.
- When 0012 ships, the Sessions placeholder is replaced
  similarly.
- Future Google account / Notifications specs replace their
  respective placeholders without restructuring the dialog or
  introducing new routes.
