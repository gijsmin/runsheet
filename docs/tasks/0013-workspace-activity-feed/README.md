# 0013 Workspace Activity Feed Tasks

## Spec

[docs/specs/0013-workspace-activity-feed.md](../../specs/0013-workspace-activity-feed.md) — Status: shipped.

> Audit (2026-05-21): SDL, repository, resolver + cursor, dashboard
> page, sidebar entry, i18n, and tests are all landed. Status column
> below has been bulk-updated from `todo` to `shipped`.

## Overview

Spec 0013 adds the workspace-level activity feed at
`/:workspaceSlug/activity`, backed by a new `workspaceActivity`
connection that scopes to the caller's workspace and filters
event-scoped rows unless explicitly opted in. Reuses the existing
`ActivityLogEntry` / `ActivityConnection` types and the grouped
timeline helpers from 0006.

## Task Order

| # | Task file | Purpose | Dependencies | Status |
|---|-----------|---------|--------------|--------|
| 01 | [01-graphql-sdl-and-input.md](01-graphql-sdl-and-input.md) | Add `WorkspaceActivityFilterInput` + the `workspaceActivity` query | 0001 | shipped |
| 02 | [02-repository-and-query-builder.md](02-repository-and-query-builder.md) | Add `repos.activityLog.listWorkspaceFeed(...)` and the accessible-events helper | 01 | shipped |
| 03 | [03-resolver-and-cursor.md](03-resolver-and-cursor.md) | Implement the resolver with cursor encode/decode | 02 | shipped |
| 04 | [04-dashboard-graphql-and-hooks.md](04-dashboard-graphql-and-hooks.md) | gql.tada document + hook | 01 | shipped |
| 05 | [05-shared-activity-helpers-promotion.md](05-shared-activity-helpers-promotion.md) | Promote `groupActivityByPeriod`, `activityTypeLabel`, `activityTypeIcon` from members to a shared workspace activity module | 04 | shipped |
| 06 | [06-activity-page-and-filters.md](06-activity-page-and-filters.md) | `/:workspaceSlug/activity` page with filter row, grouped timeline, Load more pagination | 04, 05 | shipped |
| 07 | [07-sidebar-nav-entry.md](07-sidebar-nav-entry.md) | Add the "Activity" nav entry gated by `activity.view` | 06 | shipped |
| 08 | [08-i18n-and-accessibility.md](08-i18n-and-accessibility.md) | `workspaceActivity.*` i18n keys + accessibility | 06, 07 | shipped |
| 09 | [09-backend-tests.md](09-backend-tests.md) | Backend integration tests for the resolver | 02, 03 | shipped |
| 10 | [10-dashboard-tests.md](10-dashboard-tests.md) | Dashboard pure-helper tests (cursor state, filter URL serialization) | 06 | shipped |

## Dependency Graph

```
01 sdl
   └── 02 repository-and-query-builder
         └── 03 resolver-and-cursor
               └── 09 backend-tests
   └── 04 dashboard-graphql-and-hooks
         ├── 05 shared-activity-helpers-promotion
         │     └── 06 activity-page-and-filters
         │           ├── 07 sidebar-nav-entry
         │           └── 08 i18n-and-accessibility
         └── 10 dashboard-tests
```

## Suggested Implementation Sequence

1. 01 + 02 + 03 + 09 in one backend PR.
2. 04 alone.
3. 05 alone (helper promotion).
4. 06 + 07 + 10 together.
5. 08 alongside 06.

## Cross-Spec Dependencies

- **Depends on 0001** for the activity log schema and the
  `recordActivity` helper.
- **Depends on 0006** for the helper sources promoted in task 05.
- **Optional coordination with 0014** (`workspace.member_left` and
  `workspace.ownership_transferred` activity types). If 0014 lands
  first, this feed surfaces those rows automatically.
