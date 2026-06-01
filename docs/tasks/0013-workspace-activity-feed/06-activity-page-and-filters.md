# 06. `/:workspaceSlug/activity` page

## Goal

Render the workspace activity page with the documented filter row,
grouped timeline, and Load more pagination, per
[0013 §UI Notes](../../specs/0013-workspace-activity-feed.md).

## Dependencies

- Tasks 04, 05.

## Scope

- Add `apps/dashboard/src/routes/_app/$workspaceSlug/activity/route.tsx`
  rendering the page component.
- Implement
  `apps/dashboard/src/modules/workspaces/activity/components/activity-page.tsx`:
  - Page header (title + subtitle).
  - Filter row: type multi-select, actor multi-select (populated from
    workspace members), date-range picker, "Include event activity"
    toggle.
  - Grouped timeline via the shared helpers.
  - Load more button driving cursor pagination.
- Filters serialize to URL search params so the back button preserves
  state. Implement a pure helper
  `serializeActivityFilters(filter)` / `parseActivityFilters(search)`.
- Wire row navigation: actor click opens the member detail drawer;
  target click navigates to the matching record where applicable
  (workspace member, role, event detail).
- Reflect cache invalidation: when mutations that write activity
  succeed (e.g. `updateWorkspace`, `inviteWorkspaceMember`,
  `removeWorkspaceMember`, `updateRolePermissions`), the page refetches
  the connection. Document the chosen invalidation strategy in the
  implementation handoff (either urql graphcache `keys` config or
  explicit `refetch` after a mutation).

## Non-scope

- Sidebar entry — task 07.
- i18n strings — task 08.

## Implementation Notes

- Reuse 0006's grouped timeline visual; do not invent a new design.
- The actor combobox can reuse the existing workspace-members query
  used by the members surface.
- The Empty state copy ("No activity matches these filters." +
  "Reset filters" action) lands here.

## Likely Files / Modules

- `apps/dashboard/src/routes/_app/$workspaceSlug/activity/route.tsx`
  (new)
- `apps/dashboard/src/modules/workspaces/activity/components/activity-page.tsx`
  (new)
- `apps/dashboard/src/modules/workspaces/activity/lib/serialize-filters.ts`
  (new) + `*.test.ts`.
- `apps/dashboard/src/modules/workspaces/activity/components/activity-filter-row.tsx`
  (new)
- `apps/dashboard/src/modules/workspaces/activity/components/activity-timeline.tsx`
  (new, consumes the shared helpers).

## Acceptance Criteria

- The page renders for callers with `activity.view`.
- Filters apply correctly and survive a page refresh via URL search
  params.
- Load more drives cursor pagination without duplicating rows.
- Empty / loading / error states render per the spec.

## Test Expectations

- Pure-helper tests for the filter (de)serializer in task 10.

## Permission / Security Notes

- `activity.view` gates the route; `FORBIDDEN` redirects to
  `/:workspaceSlug/events` with a destructive toast.

## Activity Logging Notes

- N/A in the dashboard.

## Handoff Notes

- Task 07 adds the sidebar entry.
