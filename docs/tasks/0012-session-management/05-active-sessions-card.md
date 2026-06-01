# 05. Active sessions card in the account dialog Sessions tab

## Goal

Render the Active sessions card in the global account dialog Sessions tab opened
with `?account=sessions`, per
[0012 §UI Notes](../../specs/0012-session-management.md).

## Dependencies

- Task 04.
- 0009 account dialog.

## Scope

- Implement `apps/dashboard/src/modules/account/components/active-sessions-card.tsx`:
  - Header `account.sessions.title`.
  - Helper copy `account.sessions.helper`.
  - Per-row layout: device label (parsed from UA), subtext (full IP +
    "Signed in {relative}"), "This device" pill on the current row,
    Revoke button on non-current rows, "Sign out of this device" on the
    current row.
  - Footer: "Sign out of all other devices" button.
- Implement the two confirm dialogs:
  - `apps/dashboard/src/modules/account/components/sign-out-of-this-device-dialog.tsx`.
  - `apps/dashboard/src/modules/account/components/sign-out-all-others-dialog.tsx`.
- Both confirm dialogs are neutral confirm dialogs (not destructive
  red) per the spec.
- When `signedOutCurrent === true` from `revokeSession`, run the
  existing `useLogout` hook + navigate to `/login`.

## Non-scope

- i18n strings — task 06.

## Implementation Notes

- Render newest first, matching the resolver order.
- Avoid duplicating UA-parsing logic in the dashboard; expose a small
  `formatDeviceLabel(userAgent)` helper that mirrors the backend
  `parseUserAgent` for display only.

## Likely Files / Modules

- `apps/dashboard/src/modules/account/components/active-sessions-card.tsx`
  (new)
- `apps/dashboard/src/modules/account/components/sign-out-of-this-device-dialog.tsx`
  (new)
- `apps/dashboard/src/modules/account/components/sign-out-all-others-dialog.tsx`
  (new)
- `apps/dashboard/src/modules/account/lib/format-device-label.ts` (new)
- `apps/dashboard/src/modules/account/components/account-tab-panel.tsx` or the
  local account-dialog tab composition file that owns the Sessions placeholder

## Acceptance Criteria

- The card renders the documented per-row UI.
- The current row shows "This device" and a "Sign out of this device"
  affordance with confirm dialog.
- "Sign out of all other devices" footer confirms and revokes via the
  mutation.
- Signing out of the current device clears cookies, logs out the
  dashboard, and navigates to `/login`.

## Test Expectations

- Pure-helper tests for `formatDeviceLabel` in task 08.

## Permission / Security Notes

- The card respects backend authorization (caller-scoped).

## Activity Logging Notes

- N/A.

## Handoff Notes

- Task 06 lands i18n + accessibility.
