# 11. Notifications Tab UI

## Objective

Replace the Notifications `TabComingSoon` placeholder with the real
transactional email preference UI.

## Dependencies

- Task 09.
- Task 10.

## Files Likely Touched

- `apps/dashboard/src/modules/account/components/notifications-tab.tsx` (new or existing)
- `apps/dashboard/src/modules/account/components/account-dialog.tsx`
- `apps/dashboard/src/modules/account/api/use-email-preferences.ts`
- `apps/dashboard/src/modules/account/api/use-update-email-preferences.ts`
- `apps/dashboard/src/modules/account/lib/email-preferences-state.ts`
- `packages/i18n/src/locales/en/account.ts` only for missing keys found
  during implementation.

## Steps

1. Render loading skeleton while preferences load.
2. Render an error state with retry when query fails.
3. Group or order rows by catalog category using returned data and i18n
   labels.
4. Render mandatory rows as enabled, disabled, and pinned on.
5. Render configurable rows as toggles.
6. Use optimistic autosave for configurable toggles.
7. Disable only the row whose mutation is pending.
8. Prevent concurrent toggles for the same row.
9. Roll back the row and show a toast on mutation error.
10. Reconcile with the returned full catalog on success.
11. Do not send mutation entries for mandatory rows.
12. Preserve keyboard and screen-reader accessibility for labels,
    toggles, disabled state, loading state, and error feedback.
13. Do not add an inbox, notification center, polling, unread state, or
    badges.

## Tests

Pure helper tests are preferred by dashboard conventions. Run:

- `pnpm --filter @runsheet/dashboard test -- email-preferences`
- `pnpm --filter @runsheet/dashboard typecheck`

Required helper cases when extracted:

- Optimistic toggle changes local row state.
- Error rollback restores previous row state.
- Returned full catalog reconciles local state.
- Mandatory rows are excluded from mutation payloads.

Manual UI behavior is covered in task 16.

## Acceptance Criteria

- Notifications tab is no longer a placeholder.
- Mandatory rows are visibly pinned on and disabled.
- Configurable rows autosave with row-level pending state.
- Errors roll back and notify the user.
- No notification-center scope leaks into the UI.

## Non-Goals

- Backend API implementation.
- Topbar bell cleanup.
- Render/component tests beyond existing repo conventions.
