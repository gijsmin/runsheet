# 0009 User Account & Profile Tasks

## Spec

[docs/specs/0009-user-account-and-profile.md](../../specs/0009-user-account-and-profile.md) — Status: shipped.

> Audit (2026-05-21): `updateMe` mutation, global account dialog,
> Profile tab with name/avatar/language/timezone, sidebar wiring, and
> backend/dashboard tests are all landed. Status column below has been
> bulk-updated from `todo` to `shipped`.

## Overview

Spec 0009 introduces a **globally available account dialog** mounted in
the authenticated layout (`apps/dashboard/src/routes/_app/route.tsx`)
and controlled by a single URL search param (`?account=…`). The dialog
opens over any authenticated page (workspaces selection, workspace
creation, all `/$workspaceSlug/*` pages, and future authenticated
pages), and closing strips only the `account` key while preserving the
pathname and unrelated search params.

The dialog has a five-tab shell — Profile, Password, Sessions, Google
account, Notifications — but only **Profile** has real content in
0009. The other four tabs are disabled "Coming soon" placeholders that
0011, 0012, and future specs will fill in place without restructuring
the hub or adding a new route.

The spec introduces **one new GraphQL mutation** (`updateMe`),
**reuses** the 0004 file flow for avatar attach / replace / unlink,
adds **no new permission keys**, writes **no activity rows**, and
ships **no database migration**. The sidebar "Account" menu item
gains a real handler (in-place search-param trigger; no
navigation to `/account`).

## Task Order

| # | Task file | Purpose | Dependencies | Status |
|---|-----------|---------|--------------|--------|
| 01 | [01-backend-update-me-mutation.md](01-backend-update-me-mutation.md) | Add SDL + resolver for `updateMe(input)`. Validation (max 120 chars per `registerInputSchema`), trim, whitespace coercion. | 0001 user model | shipped |
| 02 | [02-dashboard-graphql-documents-and-hooks.md](02-dashboard-graphql-documents-and-hooks.md) | gql.tada `UpdateMeMutation` document + `useUpdateMe` hook. Reads use the existing `UserFieldsFragment` over `me` from `AppBootstrapQuery`; no new query document. | 01 | shipped |
| 03 | [03-global-account-dialog-mount-and-search-state.md](03-global-account-dialog-mount-and-search-state.md) | Mount `<AccountDialog />` globally in `_app/route.tsx`; add `accountDialogSearchSchema` to that route's `validateSearch`; ship pure-helper open/close/set-tab functions that preserve other search params. | 0002 shell, 02 | shipped |
| 04 | [04-account-dialog-shell-and-tab-routing.md](04-account-dialog-shell-and-tab-routing.md) | Dialog visual shell (left rail + identity block + tab nav + tab panel on desktop, horizontal pill row on mobile). X / Escape / backdrop close. Disabled tabs surface their "Coming soon" panel. | 03 | shipped |
| 05 | [05-profile-tab-content.md](05-profile-tab-content.md) | Profile tab content: avatar control + first/last name autosave + read-only email field. Refetch `AppBootstrapQuery` on save. | 04, 02 | shipped |
| 06 | [06-avatar-control.md](06-avatar-control.md) | Avatar attach / replace / unlink via the existing 0004 file flow. Updated copy ("Upload new" / "Remove"). Remove-confirm dialog. | 05, 0004 file flow | shipped |
| 07 | [07-placeholder-tab-panels.md](07-placeholder-tab-panels.md) | Shared `TabComingSoon` component + the four placeholder panels (Password, Sessions, Google account, Notifications). Disabled tab nav items. | 04 | shipped |
| 08 | [08-user-menu-account-link.md](08-user-menu-account-link.md) | Wire the `shell.userMenu.account` menu item to open the dialog in place by updating current-route search to `account=profile`. No `<Link to="/account">`. | 03 | shipped |
| 09 | [09-i18n-accessibility-polish.md](09-i18n-accessibility-polish.md) | `account.*` namespace in the flat `packages/i18n/src/locales/en.ts`. Accessibility (dialog focus trap, tablist semantics, mobile pill row), keyboard, mobile polish. | 04, 05, 06, 07, 08 | shipped |
| 10 | [10-backend-tests.md](10-backend-tests.md) | Backend integration tests for `updateMe` (validation, length 120, whitespace, unauthenticated, isolation, no activity rows). | 01 | shipped |
| 11 | [11-dashboard-tests.md](11-dashboard-tests.md) | Dashboard pure-helper tests: `account-dialog-search` (open/close/preserve-other-params/invalid-coerce), `profile-autosave`, `account-error-map`, optional avatar-extension validator. | 03, 05, 06 | shipped |

## Dependency Graph

```
01 backend-update-me-mutation
   └── 02 dashboard-graphql-documents-and-hooks
         └── 03 global-account-dialog-mount-and-search-state
               └── 04 account-dialog-shell-and-tab-routing
                     ├── 05 profile-tab-content
                     │     └── 06 avatar-control
                     ├── 07 placeholder-tab-panels
                     └── 08 user-menu-account-link
04..08 ──> 09 i18n-accessibility-polish
01     ──> 10 backend-tests
03,05,06 ──> 11 dashboard-tests
```

## Suggested Implementation Sequence

1. Land 01 (backend) and 10 (its tests) in a single PR.
2. Land 02 alone (gql.tada document + hook).
3. Land 03 alone (global mount + search-state helpers — adds a small
   `<AccountDialog />` stub so the mount can be verified end-to-end).
4. Land 04 alone (dialog visual shell + tab routing).
5. Land 05 + 06 in one PR (Profile tab + Avatar control).
6. Land 07 alone (placeholder tab panels).
7. Land 08 alone (user-menu trigger).
8. Land 09 + 11 together (i18n / a11y / mobile polish + pure-helper
   tests).

## Cross-Spec Dependencies

- **Depends on 0001 core foundation** for the `users` table fields.
- **Depends on 0002 dashboard shell** for the `_app` route group and
  the existing UserMenu.
- **Depends on 0004 files and media** for the avatar upload + link +
  unlink flow (`setUserAvatar` mutation, `useFileUpload` hook).

## Cross-Spec Coordination Notes

- **0011 password reset & password change** — when 0011 ships, it
  fills the Password tab panel inside the existing global account
  dialog. It should **not** introduce a new `/account/security` (or
  similar) child route. The disabled tab nav item for "Password"
  becomes enabled, and the placeholder panel is replaced by the
  real change-password content. Coordinate updates to 0011's spec /
  task plan when 0011 is next validated.
- **0012 session management** — when 0012 ships, it fills the
  Sessions tab panel in the same dialog. Same: no new child route.
- **Future Google account / Notifications specs** — when those
  specs ship, they fill the Google account and Notifications tab
  panels respectively, again without new routes.

These are coordination notes only; the actual updates happen during
0011 / 0012 / future spec validation passes.

## Completion Checklist

- [ ] All eleven task files reflect the approved spec text without
  inventing behavior.
- [ ] `updateMe` validates name lengths (max 120, matching
  `registerInputSchema`) and trims / coerces whitespace to null.
- [ ] The account dialog mounts globally from
  `_app/route.tsx` and opens over `/workspaces`,
  `/workspaces/new`, `/$workspaceSlug/events`, and
  `/$workspaceSlug/events/$eventId`.
- [ ] No `/account` page route is created.
- [ ] The dialog opens via `?account=…` search-param presence and
  closes by stripping only the `account` key (pathname + other
  search params preserved).
- [ ] First/last name autosave on blur/Enter; no Save button; user-
  menu chip reflects the new name after save.
- [ ] Avatar attach / replace / unlink works through the existing
  0004 flow; updated copy ("Upload new" / "Remove").
- [ ] Email row is read-only, focusable, copyable, no badge, no
  helper.
- [ ] Password, Sessions, Google account, and Notifications tabs
  are disabled in the nav (`aria-disabled="true"`) and render the
  "Coming soon" placeholder when activated.
- [ ] The UserMenu Account item opens the dialog in place; no
  navigation to `/account`.
- [ ] i18n keys live under `account.*` in
  `packages/i18n/src/locales/en.ts`.
- [ ] No new permission keys are introduced; no new activity types
  fire.
- [ ] Backend tests cover the `updateMe` mutation rules at the new
  120-character ceiling.
- [ ] Dashboard pure-helper tests cover the search-param helpers,
  autosave decisions, whitespace coercion, and error mapping.
- [ ] README dependency graph and sequence remain accurate.
