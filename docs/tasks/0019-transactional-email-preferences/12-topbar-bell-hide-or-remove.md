# 12. Topbar Bell Hide Or Remove

## Objective

Remove the misleading inert topbar notification entry point until a
future in-app notification-center spec exists.

## Dependencies

- Task 07.

## Files Likely Touched

- `apps/dashboard/src/components/shell/dashboard-topbar.tsx`
- `packages/i18n/src/locales/en/shell.ts`
- Any reusable notification primitives only if `rg` proves they are
  unused.

## Steps

1. Remove or hide the topbar bell button.
2. Remove unused icon imports.
3. Search for `shell.topbar.openNotifications`.
4. Remove the i18n key only if no references remain.
5. Search for reusable notification components/primitives before
   deleting anything beyond the button.
6. Do not add notification-center routing or handlers.
7. Do not add badges, polling, unread state, or dropdown content.

## Tests

Run:

- `pnpm --filter @runsheet/dashboard typecheck`
- `pnpm lint`

## Acceptance Criteria

- The topbar no longer shows an inert notification bell.
- No unused imports remain.
- No reusable shared primitives are deleted while still referenced.
- No notification-center behavior is introduced.

## Non-Goals

- Notifications tab UI.
- In-app notification center.
- Activity log changes.
