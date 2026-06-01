# 10. Account Tab Nav Refactor

## Objective

Refactor account dialog tab navigation so the Notifications tab can
render real content without placeholder-specific coupling.

## Dependencies

- Task 07.

## Files Likely Touched

- `apps/dashboard/src/modules/account/components/account-dialog.tsx`
- `apps/dashboard/src/modules/account/components/account-tab-nav.tsx`
- `apps/dashboard/src/modules/account/components/account-tab-panel.tsx`
- `apps/dashboard/src/modules/account/components/tab-coming-soon.tsx`
- `apps/dashboard/src/modules/account/lib/account-dialog-search.ts`
- Existing account tab tests.

## Steps

1. Inspect the current `ACCOUNT_TABS` and `PLACEHOLDER_TABS` handling.
2. Replace placeholder-specific branching with a tab definition model
   that supports real and placeholder tabs.
3. Keep existing Profile, Password, Sessions, and Google behavior intact.
4. Keep `notifications` as a valid `account` search-param value.
5. Preserve close/open URL behavior.
6. Do not add notification-center routing.
7. Do not implement the Notifications tab content in this task.

## Tests

Run:

- `pnpm --filter @runsheet/dashboard test -- account-dialog-search`
- `pnpm --filter @runsheet/dashboard typecheck`

Required cases:

- `account=notifications` remains a valid tab.
- Invalid account tab still falls back according to current behavior.
- Search helper functions preserve unrelated search params.

## Acceptance Criteria

- Notifications tab can render real content in task 11.
- Existing account tabs are not regressed.
- No notification-center behavior is introduced.

## Non-Goals

- Email preference hooks.
- Notifications tab UI.
- Topbar bell cleanup.
