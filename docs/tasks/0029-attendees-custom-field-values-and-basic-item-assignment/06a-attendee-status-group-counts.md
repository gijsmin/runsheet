# 06a. Attendee status group counts

Status: **not started**

## Spec Section

[0029 §API or Handler Changes](../../specs/0029-attendees-custom-field-values-and-basic-item-assignment.md)
(`AttendeeConnection.groupCounts`), §Data Model Changes (grouped-listing indexes),
§UI Notes (status grouping).

## Goal

Expose **server-side, per-status facet counts** for the attendee list as
`AttendeeConnection.groupCounts`, and guarantee a deterministic grouped row ordering so
the dashboard can render collapsible status sections with accurate counts and stable
pagination.

## Dependencies

- 03 (attendees table + repository), 05 (SDL + generated types). Gates 09, 10, 15.

## Scope

- **SDL** (in `apps/api/schema/attendee.schema.graphql`, owned with Task 05): add
  `type AttendeeStatusCount { status: AttendeeStatus!, count: Int! }` and
  `groupCounts: [AttendeeStatusCount!]!` on `AttendeeConnection` (sibling to
  `totalCount`).
- **Repository** — `countByStatus({ workspaceId, eventId, filter })` in
  `packages/database/src/repositories/attendees.repo.ts` using Drizzle
  `GROUP BY status` + `count()`:
  - Applies the same base filters as the rows connection — event, workspace, guestlist,
    search, `deleted_at` (honoring `includeDeleted`) — but **excludes `filter.status`**
    (the grouped field). These are **facet counts**, never derived from loaded rows.
  - Zero-count statuses MAY be omitted; the dashboard fills the full ordered set.
- **Resolver** — resolve `AttendeeConnection.groupCounts` as a field resolver on the
  connection parent (mirroring how `totalCount` is produced in the existing connection
  resolvers), via `ctx.repos`; gated by `attendee.view` through `requireEventPermission`.
- **Grouped ordering + cursor** — the `Event.attendees` rows connection (Task 06) orders
  by status group (`pending → approved → declined`), then `display_number`, then `id`
  (final tie-breaker). Pagination stays deterministic under this ordering. Use a
  deterministic typed cursor: **prefer the existing helpers in
  `packages/database/src/cursor.ts`**; extend them **only if** they cannot safely encode
  the `(statusOrder, displayNumber, id)` tuple — otherwise the attendee repo encodes/
  decodes the tuple locally.
- Run `pnpm codegen` / `codegen:check`.

## Non-scope

- The list rendering, virtualization, grouping UI (Tasks 09a/09b/10).
- Any status mutation behavior (Task 07). `groupCounts` is read-only.
- Per-guestlist or per-custom-field facet counts (only status grouping in `0029`).

## Implementation Notes

- Mirror the existing aggregate patterns (`count()` + `groupBy`, e.g.
  `countLargestActiveForWorkspace`) and the connection-resolver shape used by the
  activity/events connections.
- `groupCounts` is a **facet** count: the rows connection remains the source of truth
  for which rows render and MAY still apply `filter.status`; counts must not be inferred
  from the loaded page.
- Confirm/add the grouped-listing indexes per the spec §Data Model Changes so counts and
  ordering stay index-backed at 1,000+ rows.

## Likely Files / Modules

- `apps/api/schema/attendee.schema.graphql` (with Task 05).
- `apps/api/src/modules/attendees/fields.ts` (or the connection field resolver) and
  `queries/attendees.ts`.
- `packages/database/src/repositories/attendees.repo.ts` (`countByStatus`); possibly
  `packages/database/src/cursor.ts` (only if existing helpers are insufficient).

## Acceptance Criteria

- [ ] `AttendeeStatusCount` + `AttendeeConnection.groupCounts` in SDL; codegen clean.
- [ ] `countByStatus` returns facet counts via SQL `GROUP BY status`, respecting
      workspace/event/guestlist/search/deleted filters and **excluding `status`**.
- [ ] `groupCounts` resolver gated by `attendee.view`; counts independent of the loaded
      page / `first`/`after`.
- [ ] Rows connection orders `status → display_number → id` with deterministic cursors.

## Test Expectations

- [ ] Covered in Task 15: `groupCounts` excludes status when grouping by status; rows
      still respect `filter.status`; counted-but-not-loaded status handled; missing
      statuses filled as 0 by the dashboard; deterministic grouped pagination.

## Validation

- [ ] `pnpm codegen` / `codegen:check`
- [ ] `pnpm typecheck`
- [ ] `pnpm --filter @runsheet/api test` (+ `test:integration` where DB available)

## Permission / Security Notes

- Counts are event-scoped and require `attendee.view`; cross-workspace access rejected.
  Deleted rows respected (`includeDeleted`). No tokens/secrets exposed.

## Activity Logging Notes

- Read-only; records nothing.

## Handoff Notes

- Task 09 adds `groupCounts` to the gql.tada document; Task 10 renders the counts in
  collapsible status headers; Task 15 covers the facet-vs-row-filter behavior.
