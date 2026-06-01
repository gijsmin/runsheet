# User Account & Profile

## Status

shipped

## Audit notes (2026-05-21)

- Final status: `shipped`.
- Evidence: `users` schema adds `language` and `timezone`
  (`apps/api/src/db/schema/users.ts`); `updateMe` mutation at
  [apps/api/src/modules/users/mutations/update-me.ts](../../apps/api/src/modules/users/mutations/update-me.ts)
  validates trim + IANA timezone with integration coverage at
  `update-me.integration.test.ts`; GraphQL SDL adds `Language` enum,
  `updateMe`, `User.language`, `User.timezone`, `User.emailVerifiedAt`;
  account dialog mounted globally in
  `apps/dashboard/src/routes/_app/route.tsx`; account module under
  [apps/dashboard/src/modules/account/](../../apps/dashboard/src/modules/account)
  ships `account-dialog.tsx`, profile-tab.tsx`, name-fields.tsx`,
  `language-field.tsx`, `timezone-field.tsx`, `email-field.tsx`,
  `avatar-control.tsx` with helper tests
  (`account-dialog-search.test.ts`, `profile-autosave.test.ts`,
  `account-error-map.test.ts`,
  `avatar-file-validation.test.ts`).
- Remaining gaps: none material. Password and Sessions tabs are filled
  by 0011 and 0012 respectively.

## Context

Today every workspace member is a `User`
(`apps/api/src/db/schema/users.ts`) with fields `email`, `firstName`,
`lastName`, `avatarFileId`, plus auth identities. The shell renders
`UserMenu` with an "Account" dropdown item
(`apps/dashboard/src/components/shell/user-menu.tsx` — copy key
`shell.userMenu.account`), but the menu item has no target. There is no
backend mutation for updating the user's first/last name, the
`setUserAvatar` mutation is wired in
[0004-files-and-media.md](0004-files-and-media.md) but has no consumer
in the dashboard, and there is no place for a signed-in user to manage
their personal profile separately from a specific workspace.

The final account designs at
[docs/designs/account/](../designs/account/) commit to a **centered
settings dialog with a backdrop and an "X" close affordance** rather
than a full page route. On desktop the dialog uses a left-rail tab nav
(Profile, Password, Sessions, Google account, Notifications) with an
identity block at the top of the rail; on mobile the rail collapses to a
horizontally-scrolling pill row.

This spec defines the global user-account surface — name, avatar, and
read-only email — that is reachable from **any authenticated page**.
The dialog is mounted in the authenticated layout
(`apps/dashboard/src/routes/_app/route.tsx`) and its open/closed state
lives in a single URL search param (`?account=…`) so deep links and
refreshes work, and so closing keeps the user on the same underlying
page without relying on browser history.

Email-address changes and credential-related actions
(password reset/change, session management) are owned by separate
specs:

- Email change is intentionally out of scope here because it touches
  auth identity and may require email verification + session
  invalidation. Tracked as an open question and slated for a future
  spec.
- Password reset and password change are owned by
  [0011-password-reset-and-password-change.md](0011-password-reset-and-password-change.md).
- Session management (logout-all, active sessions) is owned by
  [0012-session-management.md](0012-session-management.md).
- Email-verification status (the green "Verified" badge visible in the
  Profile-tab design) is deferred to
  [0017-email-verification.md](0017-email-verification.md), which adds
  the `users.email_verified_at` database column and `emailVerifiedAt`
  GraphQL field, the verification flow, and the badge without adding
  login gating in MVP. 0009 does **not** render the badge.

Affected personas: every authenticated user (workspace member or not).
External partner contacts have no Runsheet account and never reach
this surface.

## Goals

- Provide a **globally available account dialog** mountable from any
  authenticated page (`/workspaces`, `/workspaces/new`,
  `/$workspaceSlug/events`, `/$workspaceSlug/events/$eventId`, and any
  future authenticated dashboard page), controlled by a single URL
  search param so refresh, deep linking, and "close keeps me on the
  underlying page" all work without a separate route.
- Wire the existing "Account" menu item in `UserMenu` to open the
  dialog **in place** by updating current-route search params (no
  navigation to `/account`).
- Let the user edit `firstName`, `lastName`, and replace/remove their
  `avatar` using the existing 0004 file flow.
- Show derived identity info (email) as read-only metadata inside the
  Profile tab.
- Let the user pick a preferred **interface language** (`Language`
  enum; only `EN` shipped in MVP) and a preferred **timezone** (IANA
  string) on the Profile tab. The fields persist on the `users`
  table and ride through the same `updateMe` mutation as the name
  fields. Stored values are also returned in the viewer (`me`) read
  path so downstream surfaces can use them.
- Provide a **stable tab shell** (Profile, Password, Sessions, Google
  account, Notifications) so 0011, 0012, and future specs can land
  their tab content without restructuring the hub or adding a new
  route. In 0009, only Profile has real content; the other four tabs
  render as disabled "Coming soon" placeholders.
- Introduce a backend `updateMe` mutation that updates only fields
  owned by this spec (`firstName`, `lastName`).
- Provide locale strings under a new `account.*` namespace in
  `@runsheet/i18n`.

## Non-Goals / Out of Scope

- **A standalone `/account` page route.** The account hub is
  dialog-only and globally mounted; no route file is created at
  `routes/_app/account.tsx` or `routes/_app/account/`.
- **Email-address change.** Touches auth identity and requires a
  separate verification flow. Tracked in Open Questions; not
  implemented here.
- **Email-verification status / "Verified" badge.** Deferred to
  [0017-email-verification.md](0017-email-verification.md). 0009
  renders no badge and no verification-related copy.
- **Password change / forgot password.** Owned by
  [0011-password-reset-and-password-change.md](0011-password-reset-and-password-change.md).
- **Active session management / logout-all.** Owned by
  [0012-session-management.md](0012-session-management.md).
- **Google account / SSO connection.** Future. The design's "Google
  account" tab is a placeholder only in 0009.
- **Notification preferences.** Future. The design's "Notifications"
  tab is a placeholder only in 0009.
- **Localized translations beyond `EN`.** The `Language` enum
  ships with `EN` only; the `nl.ts` locale file is not added in
  0009 (no localized copy yet). The column exists so future locales
  can be added without a migration.
- **Two-factor authentication.** Future. Listed in
  [docs/domains/users-roles-and-permissions.md §Open Questions](../domains/users-roles-and-permissions.md).
- **Cross-workspace member directory.** Out of scope.
- **Workspace memberships list inside the account hub.** Designs do
  not include one; workspace switching remains owned by the existing
  shell switcher.
- **Account deletion.** Not in MVP; needs a deactivation/retention
  product decision similar to workspace deletion. Tracked separately.
- **A new permission key for self-account management.** The mutation
  is scoped to the authenticated caller's own user id. No new
  permission catalog entry is introduced.

## Product Docs Consulted

- [docs/README.md](../README.md)
- [docs/product/mvp.md](../product/mvp.md) §Authentication
- [docs/product/glossary.md](../product/glossary.md) — user, workspace
  membership
- [docs/product/core-flows.md](../product/core-flows.md) §Flow 1:
  Workspace Setup (avatar upload step)
- [docs/designs/account/](../designs/account/) — Profile, Password,
  Sessions, Google account, Notifications dialog screens (desktop +
  mobile)

## Domain Docs Consulted

- [docs/domains/users-roles-and-permissions.md](../domains/users-roles-and-permissions.md)
  §User, §User Record, §User Registration, §Open Questions
- [docs/domains/files.md](../domains/files.md) §User-Scoped Files,
  §User-Avatar Access Rules
- [docs/domains/activity.md](../domains/activity.md) §Workspace
  Boundary (and the deferred user-avatar activity note in §File
  Activity)
- [docs/ai/CONVENTIONS.md](../ai/CONVENTIONS.md)
- [docs/dev/operating-manual.md](../dev/operating-manual.md) §4, §5,
  §8, §9
- [docs/dev/auth.md](../dev/auth.md)

## Decisions Applied

- **Global modal mounted in the authenticated layout.** The dialog is
  rendered from `apps/dashboard/src/routes/_app/route.tsx` alongside
  its `<Outlet />`. Every authenticated page (workspaces selection,
  workspace creation, all `/$workspaceSlug/*` pages, and any future
  authenticated dashboard page) inherits the dialog automatically.
  The unauthenticated `_auth/*` group does **not** mount the dialog.
- **Search-param controlled open state.** The dialog open/closed
  state lives in the URL as a single search param:
  ```
  ?account=profile | password | sessions | google | notifications
  ```
  Presence of `account` opens the dialog; the value selects the
  active tab. Absence closes the dialog. Unknown values coerce to
  `profile` (the dialog opens on Profile and the URL is replaced).
- **Close behaviour removes only the `account` key.** Closing the
  dialog strips the `account` search param while keeping the pathname
  and all other search params untouched. `router.history.back()` is
  **not** used as the primary close mechanism — the dialog must close
  predictably whether the user opened it from a menu click, refreshed
  with the dialog open, or landed on a deep link.
- **No `/account` route.** The account hub is dialog-only. No new
  route file is created at `routes/_app/account.tsx` or
  `routes/_app/account/`. The hub becomes globally available solely
  by being mounted in the authenticated layout.
- **Tab shell with five tabs; only Profile is implemented in 0009.**
  Tabs are Profile (default), Password, Sessions, Google account,
  Notifications. The four non-Profile tabs are **selectable
  placeholder tabs**: they carry a visible "Coming soon" badge,
  remain fully keyboard- and click-activatable, and switch the right
  pane to a "Coming soon" placeholder when activated. They do
  **not** carry `aria-disabled` (the shipped `TabsTrigger` treats
  `aria-disabled` as non-interactive, which contradicts the
  selectable behaviour), they do **not** open child routes, and they
  do not fire mutations. When 0011 and 0012 ship, they fill the
  Password and Sessions tab panels in place. Future specs fill
  Google and Notifications similarly. No new route files are
  required.
- **Workspaces section removed.** Designs do not include a workspace
  memberships list inside the account hub. Workspace switching
  remains owned by the existing shell switcher.
- **Email is read-only and renders without a verified badge in
  0009.** [0017-email-verification.md](0017-email-verification.md)
  adds the `users.email_verified_at` database column and
  `emailVerifiedAt` GraphQL field, the verification flow, and the badge
  without adding login gating in MVP. 0009 does not render the badge or
  a "Email changes coming soon" helper.
- **Reuse the existing 0004 file flow.** Avatar attach, replace, and
  unlink go through `createFileUpload` → presigned PUT →
  `completeFileUpload` → `setUserAvatar`. This spec does not
  introduce a new mutation for the avatar; it consumes the existing
  one.
- **Add `updateMe` mutation.** A single mutation accepts
  `{ firstName?: String, lastName?: String, language?: Language,
  timezone?: String }`. The mutation operates on `ctx.user.id`; no
  permission key is needed beyond an authenticated session. Empty
  trims are treated as null-set (clearing the field). `language` is
  the new `Language` enum (only `EN` in MVP); `timezone` is an
  IANA string validated by `Intl.DateTimeFormat` resolver-side.
- **No new activity row in MVP for user profile updates.** Activity
  is workspace-scoped per
  [docs/domains/activity.md](../domains/activity.md); user profile
  changes happen outside any workspace and the current
  `activity_log.workspace_id` column is `NOT NULL`. We mirror the
  same deferral that 0004 applied to `user_avatar` file activity.
  If the product later introduces a user-scoped activity log surface,
  profile updates record there.
- **Sidebar Account link opens the dialog in place.** The
  `UserMenu` "Account" item calls a search-param helper that sets
  `account=profile` on the current route, preserving pathname and
  other search params. The item is **not** a `<Link to="/account">`.
- **i18n keys under the new `account.*` namespace.**

## Data Model Changes

One additive migration: two new columns on `users`.

- `users.language` — new `user_language` Postgres enum (values:
  `'en'` only in MVP). Column is `NOT NULL DEFAULT 'en'`. Existing
  rows backfill to `'en'`. The repo is in active development; no
  per-row migration data is needed.
- `users.timezone` — `TEXT`, nullable, no default. Stores an IANA
  timezone name (e.g. `Europe/Amsterdam`). Resolver validates via
  `Intl.DateTimeFormat`; client picks via the shipped Combobox
  primitive populated from `Intl.supportedValuesOf("timeZone")`.

No other tables, indexes, or constraints change. The
`emailVerifiedAt` column referenced by
[0017-email-verification.md](0017-email-verification.md) is **not**
added here.

## API or Handler Changes

A single new mutation. After editing SDL, run `pnpm codegen`.

### Schema additions

```graphql
enum Language {
  EN
}

extend type User {
  language: Language!
  timezone: String
}

input UpdateMeInput {
  firstName: String
  lastName: String
  language: Language
  timezone: String
}

extend type Mutation {
  updateMe(input: UpdateMeInput!): User!
}
```

- `firstName`, `lastName`, and `timezone` are nullable. A null value
  clears the field. Whitespace-only values are normalized to null.
  Trim before persisting.
- `language` cannot be cleared — it is `NOT NULL` in the database
  and the column always carries a valid enum value. Omitting it
  leaves the existing value alone; passing `EN` sets it to `EN`.
- Validation:
  - `firstName` length after trim: 0–120 chars (aligned with the
    existing `registerInputSchema` convention in
    `packages/validation/src/index.ts`).
  - `lastName` length after trim: 0–120 chars.
  - The combined trimmed length of `firstName` + `lastName` may be
    zero (a user can choose to render as their email only).
  - `language`: must be a member of the `Language` enum (only `EN`
    in MVP).
  - `timezone`: trimmed; 0–64 chars; resolver-side check via
    `Intl.DateTimeFormat` rejects unknown IANA names with
    `INVALID_INPUT`.
- Authorization: `requireAuth(ctx)` only. No workspace check; the
  mutation targets `ctx.user.id` exclusively.
- The handler uses the existing auth guards (`requireAuth`) and calls
  `ctx.repos.users.updateFields(ctx.user.id, patch)` (or the existing
  equivalent; introduce a small repo method if one does not yet
  exist) following the style of
  `apps/api/src/db/repositories/users.repo.ts` `setAvatarFileId`.
- The resolver returns the refreshed `User` row through the existing
  `toUser` mapper.

### `setUserAvatar` reuse

No SDL change. The existing
[`setUserAvatar(fileId: ID): User!`](0004-files-and-media.md) mutation
is consumed by the dashboard:

- Attach / replace: call `createFileUpload({ kind: USER_AVATAR })`,
  presigned PUT, `completeFileUpload(fileId)`, then
  `setUserAvatar(fileId)`.
- Unlink: call `setUserAvatar(fileId: null)`.
- Delete-on-server is owned by the 0004 cleanup flow and is not part
  of this spec.

### Dashboard GraphQL documents

Under `apps/dashboard/src/graphql/` per
[operating-manual.md §9](../dev/operating-manual.md):

- `mutations/update-me.ts` — wraps `updateMe`. This is the only new
  GraphQL document introduced by 0009.
- Reads use the existing `UserFieldsFragment`
  (`apps/dashboard/src/graphql/fragments/user.ts`) over the `me`
  field on `AppBootstrapQuery`. No new account query document is
  required.
- Avatar upload reuses the 0004 hooks; no new mutation documents are
  introduced for the avatar.

Hooks live under `apps/dashboard/src/modules/account/api/`. Components
import hooks only.

## Permissions

Backend authorization is mandatory. Frontend permission checks are
convenience only.

| Action | Permission key | Scope | Notes |
|---|---|---|---|
| Open account dialog | authenticated session | global | controlled by route guard on `_app/*` |
| Update `firstName` / `lastName` | authenticated session | global | targets caller's own user id only |
| Attach / replace / remove avatar | authenticated session | global | rides on `setUserAvatar` (0004); caller-scoped |

No new permission catalog entries are introduced. Permissions
documented in
[docs/domains/workspaces.md §Permissions](../domains/workspaces.md) and
[docs/domains/users-roles-and-permissions.md §Suggested Permission Groups](../domains/users-roles-and-permissions.md)
are unaffected.

Self-lockout considerations: the mutation cannot remove the caller's
session or workspace memberships. Future email-change work will need
to revisit this; the current spec is safe by construction.

## Activity Log

No new activity types in MVP. Per
[docs/domains/activity.md §File Activity](../domains/activity.md) the
user-avatar generic activity is deferred until activity supports
workspace-less rows. The same constraint applies to user profile
updates.

If a later spec introduces a workspace-less activity surface, both
profile updates and avatar mutations can begin writing entries. Until
then:

- `updateMe` records no activity row.
- The 0004 file mutations also do not record activity for
  `user_avatar` files (already deferred there).

This is intentional and consistent. Any future user-scoped activity
spec must update both surfaces in one pass.

## File Handling, If Relevant

User avatar handling is owned by
[0004-files-and-media.md](0004-files-and-media.md). This spec consumes
that flow:

- File kind: `user_avatar`.
- Ownership scope: user-scoped (`files.user_id = users.id`,
  `workspace_id IS NULL`, `event_id IS NULL`).
- Linking foreign key: `users.avatar_file_id`.
- Replace: a new presigned PUT upload + `setUserAvatar(newFileId)`.
- Unlink: `setUserAvatar(null)` clears `users.avatar_file_id`. The
  underlying file row is not hard-deleted by this action; cleanup is
  the 0004 deferred concern.

The account dialog does not introduce a new file kind, ownership
scope, or linking column.

The 0004 backend file upload only enforces MIME (PNG / JPEG / WebP),
magic-byte detection, file name length, and size (`FILE_MAX_BYTES`,
currently 5 MB). It does **not** enforce image dimensions. User-facing
helper copy must therefore reflect only enforced constraints; see
§UI Notes → Profile tab content for the documented helper string.

## Token/Code Handling, If Relevant

Not applicable. This spec does not introduce token-based credentials.

## Validation Rules

Reuse:

- Existing user record constraints (email shape, etc.) — not editable
  here.
- New `updateMe` rules:
  - `firstName`: nullable; trimmed; 0–120 characters;
    whitespace-only coerces to null.
  - `lastName`: nullable; trimmed; 0–120 characters; whitespace-only
    coerces to null.
  - `language`: `Language` enum (only `EN` in MVP); cannot be
    cleared.
  - `timezone`: nullable; trimmed; 0–64 characters; resolver
    rejects unknown IANA names with `INVALID_INPUT`.
- Avatar upload rules (MIME allow-list `image/png`, `image/jpeg`,
  `image/webp`; magic-byte detection; global `FILE_MAX_BYTES`) are
  enforced by 0004.

Client-side validation lives in `@runsheet/validation`
(`updateMeInputSchema`, mirroring the
`registerInputSchema.firstName/lastName` rules). The backend remains
authoritative.

## State Transitions

Not applicable. The mutation patches fields on the existing `users`
row; there are no lifecycle state transitions in this spec.

## UI Notes

### Mount point and search-param model

- The account dialog is rendered from
  `apps/dashboard/src/routes/_app/route.tsx`, **alongside** its
  `<Outlet />`. Every authenticated child route inherits the dialog.
- The dialog's open/closed state lives in a single search param on
  the current route:
  ```
  ?account=profile | password | sessions | google | notifications
  ```
  Presence of `account` opens the dialog. Absence closes it. The
  value selects the active tab.
- The `account` key is validated at the `_app/route.tsx` level so it
  flows through child routes' search schemas without being stripped.
  The implementer must confirm TanStack Router v1's inheritance
  behaviour during task 03 and document the fallback (per-route
  composition) if not automatic.

### Open from anywhere

- The user-menu Account item updates the **current route**'s search
  to set `account=profile` while preserving the pathname and all
  unrelated search params:
  ```ts
  navigate({
    search: (prev) => ({ ...prev, account: "profile" }),
    replace: true,
  });
  ```
- Any future trigger (e.g., a "Profile" link elsewhere) uses the
  same helper.
- Examples:
  - From `/workspaces/foo/events`, click → URL becomes
    `/workspaces/foo/events?account=profile`.
  - From `/workspaces/foo/events/123`, click → URL becomes
    `/workspaces/foo/events/123?account=profile`.
  - From `/workspaces/new`, click → URL becomes
    `/workspaces/new?account=profile`.
  - From `/workspaces`, click → URL becomes
    `/workspaces?account=profile`.

### Close from anywhere

- The dialog's X button, the Escape key, and a backdrop click all
  strip only the `account` key from the current route's search:
  ```ts
  navigate({
    search: ({ account, ...rest }) => rest,
    replace: true,
  });
  ```
- Closing does **not** call `router.history.back()` and does **not**
  navigate to a different pathname.
- Refresh-with-param-open closes correctly the same way (X / Esc /
  backdrop / manual URL edit).

### Refresh / deep link

- Loading `/$workspaceSlug/events?account=profile` (or any other
  authenticated URL with the param) opens the dialog over that
  underlying page on first paint.
- The dialog never owns the route. The underlying page remains
  active and re-renders normally if the dialog closes.

### Dialog shell (desktop)

- Top bar: title "Account" + close (×) button. The close button
  carries an accessible label keyed by `account.close`.
- Left rail (~240px):
  - **Identity block** at the top: avatar + display name + email.
  - **Tab nav** below the identity block. Five items:
    Profile (active by default), Password, Sessions, Google account,
    Notifications. The four non-Profile items are selectable
    placeholder tabs with a visible "Coming soon" badge — they are
    not `aria-disabled` and not HTML `disabled`.
- Right pane: scrolls independently. Renders the active tab's
  content.

### Dialog shell (mobile)

- The left rail collapses; the tab nav becomes a horizontally
  scrolling pill row beneath the "Account" top bar.
- The identity block is hidden on mobile (already shown in the user
  menu).
- No sticky save footer; the dialog content scrolls inside the
  dialog.

### Profile tab content

- Header: title "Profile" + subtitle `account.profile.subtitle`
  ("Manage your personal account details.").
- Avatar row:
  - ~96px `EntityAvatar` with initials fallback (two letters when
    both names exist, one otherwise).
  - "Upload new" button (`account.profile.avatar.uploadButton`) →
    OS file picker → 0004 upload flow → `setUserAvatar(fileId)`.
  - "Remove" button (`account.profile.avatar.removeButton`),
    visible only when `user.avatar` is set → neutral confirm dialog
    ("Remove your photo? You can upload a new one anytime.") →
    `setUserAvatar(null)`.
  - Helper text (`account.profile.avatar.helper`):
    "PNG, JPG, or WebP. Max 4 MB."
    (See Open Questions on the 4 MB vs 5 MB backend ceiling.)
- First name + Last name inputs in a two-column row on desktop,
  stacked on mobile.
  - Both inputs autosave on blur or Enter when the trimmed value
    differs from the saved value, following the workspace settings
    autosave pattern (0005). No Save button.
  - Helper copy under each input names the 120-character limit.
- Email address: read-only `Input` with label
  `account.profile.email.label` ("Email address"). No badge, no
  helper, no copy button. The read-only field uses `readOnly` (not
  `disabled`) so it stays focusable and copyable.
- Language: shared `Select` primitive bound to `Language` enum.
  Only `English` (`EN`) ships in MVP. Autosaves on change. Label
  `account.profile.language.label`, helper
  `account.profile.language.helper`.
- Timezone: shared `Combobox` primitive populated from
  `Intl.supportedValuesOf("timeZone")` with a small fallback list
  for older runtimes. Type-ahead search. Clearing via the
  combobox's clear affordance writes `null`. Autosaves on
  selection. Label `account.profile.timezone.label`, helper
  `account.profile.timezone.helper`.

### Coming-soon tabs (Password, Sessions, Google account, Notifications)

- Each renders an identical pattern via a shared
  `TabComingSoon` component:
  - Header: tab name + the design-derived subtitle for that tab:
    - Password: "Change the password you use to sign in. You'll
      stay signed in on this device."
      (`account.tabs.password.subtitle`)
    - Sessions: "Manage devices currently signed in to your
      Runsheet account."
      (`account.tabs.sessions.subtitle`)
    - Google account: "Use Google to sign in to Runsheet faster,
      and optionally connect your Google Calendar."
      (`account.tabs.google.subtitle`)
    - Notifications: "Choose which emails Runsheet sends you
      about your events and account."
      (`account.tabs.notifications.subtitle`)
  - Body: centered placeholder block with
    `account.placeholders.comingSoon.title` and
    `account.placeholders.comingSoon.body`.
- Tab nav items for these four tabs are **selectable** (no
  `aria-disabled`, no HTML `disabled`) and carry a visible
  "Coming soon" badge. Selecting them switches the right pane to
  the placeholder and updates `account=…` in the URL like any
  other tab.

### Loading, empty, error

- **Loading**: skeleton block inside the right pane while the
  viewer data resolves (the viewer comes from `AppBootstrapQuery`
  in the typical case, so this is typically resolved by dialog-open
  time).
- **Error**: page-level `AlertMessage` (with retry) inside the
  right pane when the viewer query fails. Mutation errors render as
  destructive toasts; field-scoped validation errors render inline.
- **Empty**: none — the Profile tab always has the viewer's
  identity available.

### Destructive actions

- Remove avatar: neutral confirm dialog with copy
  `account.profile.avatar.removeConfirm.body` ("Remove your photo?
  You can upload a new one anytime."). Confirm fires
  `setUserAvatar(null)`.

### Sidebar Account link

- `UserMenu` "Account" item calls the search-param helper to set
  `account=profile` on the current route (preserves pathname and
  unrelated search params). It is **not** a `<Link to="/account">`
  (no such route exists).
- The item is visible regardless of workspace state.

### Keyboard and focus

- The dialog uses `@runsheet/ui` `Dialog`
  (`packages/ui/src/components/ui/dialog.tsx`, built on
  `@base-ui/react/dialog`). The primitive provides focus trap,
  Escape-to-close, and focus restoration on close.
- Tab nav uses the `tabs.tsx` primitive (which provides
  `role="tablist"` and `aria-selected` semantics via Base UI).
  Placeholder tabs are interactive like the Profile tab — they
  carry no `aria-disabled` and no HTML `disabled`. Their
  "Coming soon" state is conveyed by a visible `Badge` next to
  the label.
- Tab order follows visual order; focus enters at the first
  focusable element in the active tab.
- Enter while focused in an editable Profile field commits that
  field if it has a valid changed value. Escape inside an input
  restores the last saved value; Escape outside any input closes the
  dialog.
- The remove-avatar dialog uses the same `@runsheet/ui` `Dialog`
  primitive with focus trap and Escape-to-close.
- Focus returns to the user-menu trigger when the dialog closes
  (where browser support allows).

### Accessibility

- Each tab panel is wrapped in `<section>` with `aria-labelledby`
  pointing at its header.
- Inputs use the shared `Field` / `Label` components.
- Toasts use `role="status"` for non-destructive and `role="alert"`
  for destructive outcomes.

### i18n

- New namespace: `account.*` (see task 09 for the full key list).
- Reused namespaces: `common.*`, `errors.*`, `shell.*` (for the
  menu link copy already present).

## Test Plan

Backend coverage (`apps/api/src/modules/users/`):

- `updateMe` accepts trimmed `firstName` / `lastName` and persists
  them.
- Whitespace-only values coerce to null.
- Length > 120 is rejected with `INVALID_INPUT`.
- Unauthenticated callers receive `UNAUTHENTICATED`.
- Workspace isolation: the mutation operates on `ctx.user.id` only,
  ignoring any client-supplied id.
- No activity rows are written in this spec.

Dashboard pure-helper unit tests (`apps/dashboard/src/modules/account/lib/`):

- `account-dialog-search`: opening sets `account=profile` and
  preserves other search params; closing strips only the `account`
  key; `setAccountTab` replaces the tab value while preserving
  unrelated params; invalid `account` values from URL coerce to
  `profile`.
- `profile-autosave`: unchanged trimmed value does not queue
  autosave; valid changed field returns the single-field `updateMe`
  payload; whitespace-only inputs map to null.
- `account-error-map`: known error codes map to specific
  `account.errors.*` keys; unknown errors fall back to a generic
  destructive toast key.

Manual preview checklist:

- Open the dialog from `/workspaces`, `/workspaces/new`,
  `/$workspaceSlug/events`, and `/$workspaceSlug/events/$eventId`.
  In each case the underlying page stays mounted and visible
  beneath the backdrop.
- Close the dialog via X, Escape, and backdrop click. In each case
  the URL strips only the `account` key; the pathname and other
  search params are preserved.
- Manually edit the URL to remove the `account` key — the dialog
  closes; manually add `?account=profile` — the dialog opens.
- Refresh while `?account=profile` is present — the dialog re-opens
  on first paint over the underlying page.
- Browser back from a state with `?account=profile` returns to the
  previous URL without breaking the underlying page.
- Edit first name; the field commits on blur and the user-menu chip
  reflects the new initials.
- Edit last name; same.
- Upload an avatar; the avatar replaces the initials across the
  shell and member lists.
- Replace the avatar; the new file is linked and the old file is no
  longer referenced.
- Remove the avatar; confirm dialog opens, mutation fires, the
  avatar falls back to initials.
- Mobile: the tab pill row scrolls horizontally without overflowing
  the page; the dialog content scrolls inside the dialog.
- Keyboard: arrow keys cycle the enabled tab; disabled tabs are
  skipped (but focusable for screen readers).
- Focus returns to the user-menu trigger when the dialog closes
  (where browser support allows).

### Acceptance Criteria

1. The account dialog opens over `/workspaces`,
   `/workspaces/new`, `/$workspaceSlug/events`,
   `/$workspaceSlug/events/$eventId`, and every other authenticated
   page when the URL search includes `account=…`.
2. The dialog is **not** mounted on unauthenticated `_auth/*`
   pages.
3. Closing the dialog (X / Escape / backdrop / manual URL strip)
   removes only the `account` key from the current route's search;
   the pathname and all unrelated search params are preserved.
4. Refreshing a URL with `?account=…` opens the dialog on first
   paint.
5. The user-menu "Account" item opens the dialog on the current
   page by updating search params; it does not navigate to a
   separate `/account` route.
6. The user can edit `firstName` and `lastName` via autosave on
   blur or Enter; the new values persist and the user-menu chip
   reflects them within the same session.
6a. The user can pick their preferred `language` (`EN` only in MVP)
    and `timezone` via autosave; the new values persist on the
    `users` row and are returned through the `me` query.
7. The user can attach, replace, and remove their avatar through
   the existing 0004 file flow; `users.avatar_file_id` reflects
   the change.
8. The Email row is read-only, focusable, and copyable. No
   "Verified" badge and no helper copy are rendered.
9. The Profile tab is the only tab with real content. The
   Password, Sessions, Google account, and Notifications tabs are
   selectable placeholder tabs (visible "Coming soon" badge, no
   `aria-disabled`) and render a "Coming soon" placeholder when
   activated.
10. The dialog renders correctly with no active workspace context
    (e.g. for a user who has not yet joined a workspace).
11. No new permission keys are introduced and no new activity
    types are written.
12. The `updateMe` mutation rejects unauthenticated callers and
    rejects `firstName` / `lastName` longer than 120 characters
    after trim (aligned to `registerInputSchema`).
13. Whitespace-only values for `firstName` / `lastName` coerce to
    null.
14. New copy is localized under `account.*` in `@runsheet/i18n`.
15. No new GraphQL query document is introduced; reads use the
    existing `UserFieldsFragment` over the `me` field on
    `AppBootstrapQuery`. The only new GraphQL document is
    `UpdateMeMutation`.

## Open Questions

- **Email-change flow.** When introduced, it must coordinate with
  `auth_identities` (the password identity stores
  `providerAccountId = normalizedEmail`), session invalidation, and
  re-verification. Defer to a future spec.
- **Email-verification spec.**
  [0017-email-verification.md](0017-email-verification.md) adds the
  `users.email_verified_at` database column, `emailVerifiedAt` GraphQL
  field, verification email, verification landing route, and the
  "Verified" badge rendered in 0009's Profile tab. 0017 intentionally
  does not add login gating, invitation-accept gating,
  destructive-action gating, registration-success hints, or
  dashboard-wide banners in MVP. Until 0017 lands, 0009 renders no
  badge.
- **Avatar helper copy "Max 4 MB" vs backend ceiling.** The design
  helper text says "Max 4 MB" but `FILE_MAX_BYTES` currently
  defaults to **5 MB** in `apps/api/src/app/config.ts`. The
  implementer should either (a) keep the design copy "Max 4 MB" as
  a conservative recommendation, (b) update the helper to "Max 5
  MB" to match the real ceiling, or (c) tighten the backend ceiling
  to 4 MB. The choice is documented in task 06 as an open
  decision; no behaviour gate exists today.
- **User-scoped activity log.** Adding a `null` workspace context
  to `activity_log` (or a parallel `user_activity` table) would
  unblock `user.profile_updated` and the deferred `user_avatar`
  file activity. Decision deferred.
- **TanStack search-param inheritance.** Task 03 will confirm
  whether adding `account` to `_app/route.tsx`'s `validateSearch`
  causes the param to flow through child routes' validated
  searches without being stripped. If not, the fallback is to
  compose the schema into each affected child route's
  `validateSearch`. Documented in task 03's Implementation Notes.
- **Per-user locale / timezone preference.** Deferred. Designs
  include Language and Timezone selects on the Profile tab; 0009
  omits both.
- **Account deletion.** Out of MVP; coordinates with workspace
  deactivation (0015).
- **Display-name override.** Today the displayed name is derived
  from `firstName` + `lastName`. A free-form `displayName`
  override field could be added later for cultural-naming
  flexibility; deferred.

## Rollout/Migration Notes

- **No migrations.** No schema changes.
- **i18n keys.** Add the `account.*` namespace to
  `packages/i18n/src/locales/en.ts` (flat single file per locale —
  verify the layout before adding, and add a corresponding `nl.ts`
  entry if that locale is shipped).
- **No feature flag required.**
- **Cache invalidation.** After `updateMe` succeeds, the dashboard
  refetches `AppBootstrapQuery` (`network-only`) so the user-menu
  chip reflects the new name. The avatar flow already refetches
  bootstrap on `setUserAvatar`. The dialog stays open after a save
  (autosave UX).
- **Sidebar link copy.** `shell.userMenu.account` already exists
  and does not need re-translation; only the click handler is
  changed (search-param trigger).
- **Cross-spec coordination.**
  - 0011 (password change) fills the Password tab panel in the
    existing global account dialog. It should not introduce a
    new `/account/security` (or similar) child route.
  - 0012 (session management) fills the Sessions tab panel in
    the same dialog. Same: no new child route.

Before event dashboards? **Yes.** The Account menu item ships
today as a dead link, and the orphaned `setUserAvatar` mutation
has no consumer. Both are visible product gaps that should be
closed before event dashboards add more user-facing surfaces.
