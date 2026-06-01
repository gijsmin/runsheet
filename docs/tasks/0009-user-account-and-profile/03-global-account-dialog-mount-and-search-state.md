# 03. Global account dialog mount and search-state wiring

## Goal

Mount the account dialog globally inside the authenticated layout
(`apps/dashboard/src/routes/_app/route.tsx`) and add the
`accountDialogSearchSchema` so the URL controls open/closed state
across every authenticated page. Ship the pure-helper functions
(`openAccountDialog`, `closeAccountDialog`, `setAccountTab`) that
preserve unrelated search params and never rely on
`router.history.back()`.

## Context

[Spec 0009 §UI Notes — Mount point and search-param model](../../specs/0009-user-account-and-profile.md)
specifies a globally available dialog mounted from `_app/route.tsx`
and controlled by a single search param:

```
?account=profile | password | sessions | google | notifications
```

`_app/route.tsx` is the single authenticated layout in the dashboard
(verified: it covers `routes/_app/workspaces.index.tsx`,
`routes/_app/workspaces.new.tsx`,
`routes/_app/$workspaceSlug/route.tsx`, and every nested
authenticated route). Today it renders only `<Outlet />` — perfect
mount point. The unauthenticated `_auth/*` group must **not** mount
the dialog.

The repo already uses `validateSearch` per route (see
`routes/_app/$workspaceSlug/events/index.tsx`, `routes/index.tsx`,
`routes/_app/$workspaceSlug/settings/roles/.../*.tsx`). The account
dialog uses the same primitive at the `_app` level so child routes
inherit the validated `account` key.

## Dependencies

- 0002 dashboard shell.
- Task 02 (the `useUpdateMe` hook ships, though this task does not
  yet wire it).

## Scope

- Add an `account` key to `apps/dashboard/src/routes/_app/route.tsx`'s
  `validateSearch`. The validator accepts the five-string union and
  drops unknown values back to `undefined` so the URL behaves
  predictably:
  ```ts
  type AccountTab =
    | "profile"
    | "password"
    | "sessions"
    | "google"
    | "notifications";
  type AccountDialogSearch = { account?: AccountTab };
  ```
- Verify TanStack Router v1's behaviour for the `account` key when a
  child route defines its own `validateSearch`:
  - The expected behaviour is that adding `account` at `_app`
    causes the key to flow through child routes' validated
    searches without being stripped.
  - If a child route's `validateSearch` strips the unknown key,
    compose `accountDialogSearchSchema` into each affected child's
    `validateSearch` result (small repeating snippet that spreads
    the parent-validated `account` into the child's return value).
  - Document the chosen path in this file's "Implementation
    Notes" section after verification.
- Render `<AccountDialog />` alongside `<Outlet />` in
  `_app/route.tsx`. The dialog is open when `account` is set,
  closed when it is absent. The dialog component itself can be a
  stub in this task; visual content lands in task 04.
- Add `apps/dashboard/src/modules/account/lib/account-dialog-search.ts`
  with:
  - `accountDialogSearchSchema` (zod) — accepts an optional
    `account` of the union; unknown values coerce to `undefined`
    (the dialog will treat that as "closed", or — if explicitly
    opened by the user-menu trigger — default to `profile`).
  - `openAccountDialog(navigate, tab = "profile")` — sets `account`
    while preserving every other search param.
  - `closeAccountDialog(navigate)` — strips only the `account`
    key.
  - `setAccountTab(navigate, tab)` — replaces `account` with a new
    tab value while preserving every other search param.
  - All helpers use `navigate({ search: (prev) => …, replace: true })`
    so the current pathname and unrelated search params are
    preserved.
- Add `apps/dashboard/src/modules/account/components/account-dialog.tsx`
  as a stub that reads the `account` value from the layout's search,
  opens the `Dialog` primitive from
  `packages/ui/src/components/ui/dialog.tsx`, and renders a single
  placeholder so the end-to-end mount can be verified (visual fill
  comes in task 04).
- Pure-helper tests for `account-dialog-search.ts` land in task 11.

## Non-scope

- Dialog visual shell (left rail, tab nav, mobile pill row) — owned
  by task 04.
- Profile tab content — owned by task 05.
- Avatar control — owned by task 06.
- Placeholder tab panels — owned by task 07.
- User-menu trigger wiring — owned by task 08.

## Implementation Notes

- Per [operating-manual.md §9](../../dev/operating-manual.md), route
  files own URL hierarchy and search validation; module folders
  own components and hooks. The schema lives in the account module
  (`modules/account/lib/`); `_app/route.tsx` imports it.
- Use `navigate({ search: (prev) => …, replace: true })` for all
  open / switch-tab / close handlers. `replace: true` avoids
  polluting browser history with every tab switch.
- Do **not** call `router.history.back()` from the close handler. The
  dialog must close predictably whether the user opened it from a
  menu click, refreshed with the dialog open, or landed on a deep
  link.
- Reuse the existing `Dialog` primitive from
  `packages/ui/src/components/ui/dialog.tsx` (built on
  `@base-ui/react/dialog`); it already provides focus trap,
  Escape-to-close, and built-in `DialogClose` for the X button.
- After verifying TanStack inheritance, record the chosen approach
  (inherited vs per-route composition) here.

## Likely Files / Modules

- `apps/dashboard/src/routes/_app/route.tsx` (add `validateSearch`;
  mount `<AccountDialog />` alongside `<Outlet />`).
- `apps/dashboard/src/modules/account/lib/account-dialog-search.ts`
  (new).
- `apps/dashboard/src/modules/account/components/account-dialog.tsx`
  (new, stub).
- `apps/dashboard/src/modules/account/components/account-dialog.tsx`
  imports `Dialog` from `@runsheet/ui/components/ui/dialog`.
- (Optionally) `apps/dashboard/src/modules/account/api/use-viewer.ts`
  — a small selector over `useAppBootstrap()` returning the
  authenticated viewer for the dialog.

## Acceptance Criteria

- Visiting any authenticated URL with `?account=profile` opens the
  dialog over the underlying page (stub content is fine in this
  task).
- Removing the `account` key (X / Escape / backdrop /manual URL
  edit) closes the dialog while preserving the pathname and every
  other search param.
- Refresh while `?account=profile` is present re-opens the dialog
  on first paint.
- The dialog is **not** mounted on `_auth/*` pages (login,
  register, reset-password, forgot-password, invite).
- Visiting `/$workspaceSlug/events?q=foo&account=profile` and then
  closing keeps the URL at `/$workspaceSlug/events?q=foo`.
- Opening from `/workspaces/new` lands at
  `/workspaces/new?account=profile`; closing returns to
  `/workspaces/new`.
- The dialog mounts at `_app` level and is therefore available on
  `/workspaces`, `/workspaces/new`, `/$workspaceSlug/events`,
  `/$workspaceSlug/events/$eventId`, and any future authenticated
  page.
- TanStack search inheritance behaviour is documented in
  Implementation Notes; if per-route composition is required, the
  affected routes are listed.

## Test Expectations

- Pure-helper Vitest tests for `account-dialog-search.ts` (open,
  close, set-tab, invalid-coerce, preserve-other-params) live in
  task 11.
- Manual verification per the Acceptance Criteria via the preview
  workflow.

## Permission / Security Notes

- Authentication is enforced by the existing `_app` guard
  (`requireAuthenticatedRoute`); no new permission key.
- The dialog stub renders no sensitive data in this task.

## Activity Logging Notes

- N/A.

## Handoff Notes

- Task 04 fills the dialog visual shell.
- Task 08 wires the user-menu Account item to
  `openAccountDialog(navigate, "profile")`.
