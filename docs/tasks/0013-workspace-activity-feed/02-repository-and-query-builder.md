# 02. Repository helper and query builder

## Goal

Add `repos.activityLog.listWorkspaceFeed({ workspaceId, filter, cursor, limit })`
and a helper that returns the set of event ids the caller can read
activity for (used by the `includeEventScoped` branch).

## Dependencies

- Task 01.

## Scope

- Extend
  `apps/api/src/db/repositories/activity-log.repo.ts` with
  `listWorkspaceFeed(args)`:
  - `args.workspaceId: string`.
  - `args.filter`: documented optional fields.
  - `args.cursor: { createdAt: Date; id: string } | null`.
  - `args.limit: number`.
  - Builds the SQL WHERE clauses per
    [0013 §Resolver behavior](../../specs/0013-workspace-activity-feed.md).
  - Orders `created_at DESC, id DESC`.
  - Returns the rows plus a derived `hasNextPage` boolean by fetching
    `limit + 1`.
- Add helper
  `apps/api/src/modules/activity/accessible-event-ids.ts`:
  - `accessibleEventIdsForActivity(deps)` returns `'all-events'` when
    the caller's workspace role carries any `event.activity.view`
    permission; otherwise returns the set of event ids the caller has
    event memberships granting `event.activity.view` for.
- Add pure unit tests for the helper.

## Non-scope

- Resolver — task 03.

## Implementation Notes

- The repo method may take an optional `accessibleEventIds:
  Set<string> | 'all-events' | 'workspace-only'` shape produced by the
  helper, to keep the SQL builder testable.
- Follow [docs/dev/api-architecture.md](../../dev/api-architecture.md)
  repository conventions.

## Likely Files / Modules

- `apps/api/src/db/repositories/activity-log.repo.ts`
- `apps/api/src/modules/activity/accessible-event-ids.ts` (new)
- `apps/api/src/modules/activity/accessible-event-ids.test.ts` (new)

## Acceptance Criteria

- The repo method compiles and follows the existing style.
- The helper returns the documented values for the three cases.

## Test Expectations

- Unit tests for the helper.
- Repo integration tests in task 09.

## Permission / Security Notes

- The helper enforces workspace isolation; event ids returned must
  belong to the caller's workspace.

## Activity Logging Notes

- N/A.

## Handoff Notes

- Task 03 calls the helper inside the resolver.
