# 11. i18n, accessibility, and mobile polish

## Goal

Populate the `roles.*` i18n namespace in `@runsheet/i18n` and verify the
entire roles surface (list page, drawer, dialogs, permission editor,
assigned users tab) meets the spec's accessibility, keyboard, and mobile
requirements.

## Context

[0007-workspace-roles-and-permissions.md §i18n](../../specs/0007-workspace-roles-and-permissions.md)
mandates the `roles.*` namespace and reuse of `common.*`, `errors.*`,
and `members.*` (the last reused when navigating to the member drawer).
§Accessibility specifies labels for permission toggles, status pills
with text labels, the pending-changes footer as `role="region"`, the
system-role read-only state, and toast roles. §Mobile specifies
DataTable mobile-list, scope tab → select collapse, drawer-as-bottom-
sheet, full-bleed accordions, and a full-width sticky footer.

## Dependencies

- Tasks 04–10 (each contributes placeholder i18n keys).

## Scope

- Populate the `roles.*` namespace under `packages/i18n/src/locales/en/`
  (and any other actively populated locales). Required key groups:
  - `roles.list.*` — title, subtitle, scope tab counts, sort options,
    type filter, search placeholder, "Create role" CTA, empty section
    copy.
  - `roles.detail.*` — drawer header, meta, tabs, Built-in role
    `AlertMessage` copy, system-role read-only labels.
  - `roles.detail.overview.*` — section headings, status pills,
    Restore role pill, dirty-state save footer copy.
  - `roles.detail.permissions.*` — filter chips
    (`roles.detail.permissions.filter.all`,
    `roles.detail.permissions.filter.enabled`,
    `roles.detail.permissions.filter.disabled`), Expand all / Collapse
    all, category card headings, helper warnings, save footer copy.
  - `roles.detail.assignedUsers.*` — `roles.detail.assignedUsers.empty`,
    "+ Assign user" button, badges ("Workspace", "Event", "Pending
    invite").
  - `roles.detail.assignUser.*` — sub-dialog copy for workspace-scope
    and event-scope flows.
  - `roles.detail.delete.*` and `roles.detail.restore.*` — confirm
    dialog copy for both branches.
  - `roles.create.*` and `roles.duplicate.*` — create/duplicate drawer
    form copy.
  - `roles.errors.*` — `roleNameTaken`, `roleNameInvalid`,
    `roleDescriptionTooLong`, `rolePermissionKeyUnknown`,
    `rolePermissionKeyDuplicate`, `rolePermissionKeyWrongScope`,
    `permissionsEmptyWithAssignments`, `roleInUse`,
    `roleNameConflictOnRestore`, `roleIsSystem`, `permissionDenied`,
    `unknown`.
- Accessibility audit:
  - Each permission toggle row has an accessible name composed of
    permission name + current state + dependency hint (when applicable).
  - Status pills (System / Custom / Workspace / Event) include text
    labels alongside the leading icon; color is supplementary.
  - The pending-changes footer is `role="region"` with
    `aria-label="Unsaved changes"`. Save is the form's submit button.
  - System role read-only state is announced via `aria-disabled` on
    every interactive control.
  - Toasts use `role="status"` for success/info and `role="alert"` for
    destructive outcomes.
  - Drawer and dialog primitives use focus trap and Escape-to-close
    (with neutral confirm warning if pending changes exist).
  - Permission toggles are keyboard-operable (Space to toggle, Enter to
    toggle).
  - Category accordions use proper `aria-expanded`.
  - Cmd/Ctrl+Enter submits the active form (Overview save or
    Permissions save).
- Mobile polish:
  - DataTable mobile-list collapse for the list page.
  - Scope tabs collapse to a select on narrow widths.
  - Drawer becomes a full-height bottom sheet.
  - Permission category cards collapse to full-bleed accordions.
  - Sticky pending-changes footer remains full-width above the safe
    area.

## Non-scope

- Adding runtime locale switching.
- Translations beyond actively populated locales.
- Reusing or renaming `common.*` / `errors.*` / `members.*` keys.
- Behavior changes — pure polish only.

## Implementation Notes

- Follow the existing `packages/i18n/` structure. Add a `roles.ts` file
  per locale if that is the convention.
- Reuse `members.*` keys when the role surface navigates to a member
  drawer — do not duplicate.
- Coordinate with Task 07's filter chips so the chip labels resolve to
  `roles.detail.permissions.filter.{all,enabled,disabled}` (and not to
  any "Approval workflow" / "Sensitive" key).
- For mobile polish, rely on existing primitives. Do not introduce a new
  mobile-aware drawer or dialog primitive.

## Likely Files / Modules

- `packages/i18n/src/locales/en/roles.ts` (or per existing convention)
- `packages/i18n/src/locales/<other>/roles.ts` (only for actively
  populated locales)
- `apps/dashboard/src/modules/workspaces/roles/**/*.tsx` — finalize key
  references.

## Acceptance Criteria

- Every string rendered by the roles surface resolves through
  `@runsheet/i18n` under `roles.*`, `common.*`, `errors.*`, or
  `members.*` (for cross-spec navigation).
- Permission toggle rows expose accessible names combining permission
  name + state.
- Status pills include text labels alongside any color.
- The pending-changes footer is `role="region"` with
  `aria-label="Unsaved changes"`.
- System role rendering announces `aria-disabled` on every interactive
  control.
- Toasts use `role="status"` and `role="alert"` correctly.
- Permission toggles are keyboard-operable.
- Category accordions use `aria-expanded`.
- DataTable mobile-list, scope-tab→select collapse, drawer-as-bottom-
  sheet, full-bleed accordions, and the full-width sticky footer behave
  per spec on narrow widths.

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
  - Permission toggle rows expose accessible names combining
    permission name + state.
  - Status pills (System / Custom / Workspace / Event) include text
    labels alongside any color.
  - Pending-changes footer is `role="region"` with
    `aria-label="Unsaved changes"`.
  - System role read-only state announces `aria-disabled` on every
    interactive control.
  - Toasts use `role="status"` / `role="alert"` correctly.
  - Permission toggles are keyboard-operable (Space and Enter).
  - Category accordions use `aria-expanded`.
  - DataTable mobile-list collapse, scope-tab → select collapse,
    drawer-as-bottom-sheet, full-bleed accordions, and full-width
    sticky footer behave per spec on narrow widths.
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

- Task 13 references these keys in assertions; do not rename keys after
  Task 13 begins.
