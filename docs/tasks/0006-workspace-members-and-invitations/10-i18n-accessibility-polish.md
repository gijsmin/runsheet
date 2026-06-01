# 10. i18n, accessibility, and mobile polish

## Goal

Populate the `members.*` i18n namespace in `@runsheet/i18n` and verify the
entire members surface (list page, drawer, dialogs, event access editor,
activity tab) meets the spec's accessibility, keyboard, and mobile
requirements.

## Context

[0006-workspace-members-and-invitations.md §i18n](../../specs/0006-workspace-members-and-invitations.md)
mandates the `members.*` namespace and reuse of `common.*` and `errors.*`.
§Accessibility specifies avatar `aria-label`, status badges and role pills
with text labels, per-event role select accessible names, and toast roles.
§Mobile specifies filter sheet collapse, DataTable mobile-list layout, the
drawer-as-bottom-sheet behavior, and invite dialog bottom-sheet.

## Dependencies

- Tasks 04–09 (each contributes placeholder i18n keys).

## Scope

- Populate the `members.*` namespace under `packages/i18n/src/locales/en/`
  (and any other actively populated locales). Required key groups:
  - `members.list.*` — title, subtitle, total count, filter labels and
    placeholders, no-results, reset filters.
  - `members.invite.*` — dialog title, field labels, role select label,
    submit copy, success toasts, error keys (`members.errors.*`).
  - `members.detail.*` — drawer header, meta, tabs, workspace role card
    copy (including `members.detail.role.cannotChangeSelf`), event
    access card copy (`members.detail.eventAccess.allEvents`,
    `members.detail.eventAccess.specificEvents`,
    `members.detail.eventAccess.none`,
    `members.detail.eventAccess.grantAccess`), partial-failure copy
    `members.errors.eventRoleChangePartialFailure`, activity tab empty
    `members.detail.activity.empty`, remove member success and dialog
    copy.
  - `members.invitation.*` — pending row badges, resend success toast,
    revoke confirm dialog copy.
  - `members.errors.*` — error keys for every documented backend error
    code.
- Accessibility audit across the surface:
  - Avatars: container uses `aria-label="{name}"`; initials are
    `aria-hidden="true"`.
  - Status badges, role pills, and event-access summary text labels are
    always present (color is supplementary, not the only signal).
  - Per-event role select has an accessible label including the event
    name, e.g. "Role for {event name}".
  - The Remove member control announces both the action and the protection
    state via `aria-describedby` when disabled.
  - Toasts use `role="status"` for non-destructive outcomes and
    `role="alert"` for destructive outcomes.
  - Activity rows include an accessible name combining action + actor +
    timestamp; the timestamp uses `<time datetime="…">`.
  - Drawer and dialogs use the `@runsheet/ui` primitives with focus trap
    and Escape-to-close.
  - `/` keyboard shortcut focuses search on the list page.
  - Tab order follows visual order; row activation uses Enter.
  - Cmd/Ctrl+Enter submits the active form inside the drawer/dialog.
- Mobile polish:
  - Filter row collapses behind a "Filters" sheet trigger; selected
    filter values render as inline chips on the page.
  - Table collapses to the DataTable mobile-list layout.
  - Drawer becomes a full-height bottom sheet.
  - Invite dialog becomes a bottom sheet on narrow widths.

## Non-scope

- Adding runtime locale switching.
- Translations beyond the actively populated locales.
- Reusing or renaming `common.*` / `errors.*` keys.
- Behavior changes — pure polish only.

## Implementation Notes

- Follow the existing `packages/i18n/` structure. If keys live in
  per-namespace files, add a `members.ts` file under each locale.
- Coordinate with Task 04's filter component for the filter labels and
  with Task 07 for partial-failure copy.
- The partial-failure recovery copy is canonical per spec; use the exact
  string from the spec as the recommended English copy.
- For mobile polish, rely on the existing mobile primitives. Do not
  introduce a new mobile-aware drawer or dialog primitive.

## Likely Files / Modules

- `packages/i18n/src/locales/en/members.ts` (or per existing convention)
- `packages/i18n/src/locales/<other>/members.ts` (only for actively
  populated locales)
- `apps/dashboard/src/modules/workspaces/members/**/*.tsx` — finalize key
  references.

## Acceptance Criteria

- Every string rendered by the members surface resolves through
  `@runsheet/i18n` under `members.*`, `common.*`, or `errors.*`.
- The Avatar container exposes `aria-label="{name}"` and the initials are
  `aria-hidden="true"`.
- Status badges, role pills, and event-access summary cells include text
  labels alongside any color.
- Per-event role selects expose an accessible name including the event
  name.
- The Remove member control announces both the action and the protection
  state via `aria-describedby` when disabled.
- Toasts use `role="status"` and `role="alert"` correctly.
- Activity rows include `<time datetime="…">` and an accessible name
  combining action + actor + timestamp.
- The list page supports the `/` shortcut to focus search.
- Filter row collapses to a sheet on mobile; table collapses to the
  mobile-list layout; the drawer becomes a bottom sheet; the invite
  dialog becomes a bottom sheet.

## Test Expectations

Per [operating-manual.md §13](../../dev/operating-manual.md) and
[`apps/dashboard/CLAUDE.md`](../../../apps/dashboard/CLAUDE.md), dashboard
tests are Vitest `*.test.ts` only: pure-logic helpers, hooks, decision
helpers, and error mapping co-located beside the helper. Do not add
`*.test.tsx`, React Testing Library, jsdom, route integration tests, or
MSW. Accessibility is verified manually via the preview workflow
because it requires inspecting rendered DOM and screen-reader output,
both of which are out of scope for the dashboard test surface.

- **Manual verification (preview workflow)**:
  - Avatars expose `aria-label`; initials are `aria-hidden="true"`.
  - Status badges and role pills include text labels alongside any
    color.
  - Per-event role select exposes an accessible name including the
    event name.
  - Remove member control announces protection state via
    `aria-describedby` when disabled.
  - Toasts use `role="status"` / `role="alert"` correctly.
  - `/` shortcut focuses search on the list page.
  - Drawer / dialog primitives have focus trap and Escape-to-close.
- Manual screen-reader smoke test on the list, drawer, and dialogs.
- `pnpm --filter @runsheet/dashboard typecheck` passes.

## Permission / Security Notes

- Backend authorization is mandatory; this task does not affect it.
- Frontend permission gating remains convenience only.
- Workspace isolation is enforced server-side regardless of UI text.
- Copy must not leak tokens, hashes, or raw URLs into messages.
- Activity metadata denylist applies to anything rendered.

## Activity Logging Notes

- None. i18n changes do not affect activity log entries.

## Handoff Notes

- Task 12 references these keys in assertions; do not rename keys after
  Task 12 begins.
