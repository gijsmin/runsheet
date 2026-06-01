# 09. Backend tests for the workspace activity feed

## Goal

Cover the resolver + helper with integration tests per
[0013 §Test Plan](../../specs/0013-workspace-activity-feed.md).

## Dependencies

- Tasks 02, 03.

## Scope

Integration cases under `apps/api/src/modules/activity/`:

- Default query returns workspace-scoped rows (no `event_id`) ordered
  newest-first; event-scoped rows are excluded.
- `includeEventScoped = true` for an Owner includes every event-scoped
  row in the workspace.
- `includeEventScoped = true` for a Viewer + event-manager membership
  on one event includes the workspace-scoped rows plus that event's
  rows; excludes other events' rows.
- Filter by `actorUserIds` returns only matching rows.
- Filter by `types` returns only matching rows.
- `since` / `until` are respected; `since == until` returns no rows;
  `since > until` returns `INVALID_INPUT`.
- Cursor pagination works: second page is strictly older than the
  first page's last row.
- Caller without `activity.view` receives `FORBIDDEN`.
- Workspace isolation: a caller in workspace B cannot read workspace
  A's feed.

## Non-scope

- Dashboard tests — task 10.

## Implementation Notes

- Use `describeWithTestApp` and seed multiple users, multiple events,
  and a mix of workspace-scoped + event-scoped activity rows.
- Validate the cursor encoding by decoding the returned cursor and
  comparing against the expected row.

## Likely Files / Modules

- `apps/api/src/modules/activity/workspace-activity.integration.test.ts`
  (new)

## Acceptance Criteria

- Every documented case passes.

## Test Expectations

- DB- and app-backed integration tests.

## Permission / Security Notes

- The tests verify `FORBIDDEN` paths and cross-workspace isolation.

## Activity Logging Notes

- N/A.

## Handoff Notes

- Closes the backend slice.
