# 07. Sidebar navigation entry

## Goal

Add an "Activity" navigation entry to the workspace shell sidebar,
visible only when the viewer holds `activity.view`.

## Dependencies

- Task 06.

## Scope

- Edit `apps/dashboard/src/components/shell/sidebar-nav.tsx` (or the
  equivalent nav definition) to include a new entry between
  "Members" and "Settings":
  - Label key `shell.nav.activity` ("Activity").
  - Icon: a small clock or list-bullet glyph from the design system.
  - Visible when the workspace context's `permissions` array
    includes `activity.view`.
- Confirm the active-link styling matches the existing entries.

## Non-scope

- The page itself — task 06.

## Implementation Notes

- The permission gating already happens via the workspace context's
  `permissions` payload; do not introduce a new query.

## Likely Files / Modules

- `apps/dashboard/src/components/shell/sidebar-nav.tsx`
- `packages/i18n/src/locales/en/shell.ts`

## Acceptance Criteria

- Owner / Admin see the entry; Viewer / Event Creator / Guestlist
  Manager / Check-in Staff do not.
- Clicking navigates to `/:workspaceSlug/activity`.

## Test Expectations

- None — manual verification.

## Permission / Security Notes

- Permission gating mirrors the resolver's `activity.view` requirement.

## Activity Logging Notes

- N/A.

## Handoff Notes

- Task 08 lands i18n + accessibility.
