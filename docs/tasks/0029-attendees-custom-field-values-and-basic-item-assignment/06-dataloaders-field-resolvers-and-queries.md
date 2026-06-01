# 06. DataLoaders, field resolvers, and read queries

Status: **not started**

## Spec Section

[0029 §API or Handler Changes](../../specs/0029-attendees-custom-field-values-and-basic-item-assignment.md)
(queries + field resolvers), §Decisions Applied (display ID).

## Goal

Implement the attendee read path: the `Event.attendees` connection, lookups, the
`Attendee.*` field resolvers (incl. derived `displayId`), the child-collection
DataLoaders, and per-field read-permission enforcement.

## Dependencies

- 03 (repos + batch lookups), 05 (generated types + SDL).

## Scope

- **`Event.attendees(filter, first, after)`** uses a **repository connection helper**
  (search/filter/pagination + cursor) — **not** a DataLoader (a DataLoader cannot
  carry per-event filter/search/pagination). Honor `AttendeesFilter`
  (`guestlistId`, `status`, `search`, `includeDeleted=false`). The connection also
  surfaces **`groupCounts`** (Task 06a's `countByStatus` — facet counts that exclude
  `status`) alongside `totalCount`. Rows order by status group
  (`pending → approved → declined`), then `display_number`, then `id` (final
  tie-breaker), with **deterministic cursors** under that ordering (prefer existing
  `packages/database/src/cursor.ts` helpers; extend only if they can't encode the
  `(statusOrder, displayNumber, id)` tuple).
- **DataLoaders** (`apps/api/src/core/graphql/loaders/`) only for batch-by-id
  (`attendeeById`) and the child collections resolved on `Attendee`:
  values-by-attendee, notes-by-attendee, related-by-attendee, assigned-items-by-attendee.
- **Field resolvers** on `Attendee`:
  - derived `displayId` = `guestlist.code_prefix` + `-` + `display_number`.
  - `customFieldValues`, `notes`, `relatedAttendees`, `assignedItems` via the loaders;
    `assignedItems` returns only non-deleted rows.
- **Display-ID helpers** come from `@runsheet/validation`
  (`formatAttendeeDisplayId` / `parseAttendeeDisplayId`, Task 02) so API and
  dashboard share the pure parse/format rules without importing from each other.
  Lookup resolves by `(event_id, display_number)` and **accepts a stale/changed
  prefix** (the prefix can change after a guestlist move, so match on the number,
  not the prefix); malformed IDs are rejected before lookup.
- **Lookups:** `attendee(id)`, `attendeeByDisplayNumber(eventId, displayNumber)`, and
  the required `attendeeActivity(attendeeId, …)` resolver. `attendee(id)` may return
  soft-deleted attendees to authorized viewers for restore/audit flows; default
  event lists still hide soft-deleted rows unless `includeDeleted: true`.
- **Activity target feed:** add a repository helper such as
  `ctx.repos.activityLog.listTargetFeed({ workspaceId, eventId, targetType:
  "attendee", targetId: attendeeId, first, after })`, using the existing
  `activity_log_target_created_idx` shape and `ActivityConnection` cursor style.
- **Per-field read permissions** (event-scoped, via `requireEventPermission`):
  - core `Attendee`, list, and lookups → `attendee.view`.
  - `notes` field → `attendee.notes.view`.
  - `relatedAttendees` field → `attendee.related.view`.
  - `attendeeActivity` query → **both** `event.activity.view` and
    `attendee.activity.view`.

## Non-scope

- Mutations (Tasks 07/08); dashboard wiring (Task 09+).

## Implementation Notes

- Model the connection helper on the existing activity/event connection pattern in
  the repo; keep cursor/pagination consistent with `ActivityConnection`.
- The parse/format helpers are pure `@runsheet/validation` exports and unit-tested
  in Task 02/15 (malformed + stale-prefix cases).
- Field-level permission checks live at the resolver call site (visible, not hidden
  in a wrapper), unioning workspace-role + event-membership permissions.
- Soft-deleted attendees are excluded from `Event.attendees` unless
  `includeDeleted: true`.

## Likely Files / Modules

- `apps/api/src/modules/attendees/fields.ts`, `mapper.ts`.
- `apps/api/src/modules/attendees/queries/{attendees,attendee,attendee-by-display-number,attendee-activity}.ts`.
- `apps/api/src/core/graphql/loaders/attendees.ts` (+ `index.ts` registration).
- `packages/database/src/repositories/activity-log.repo.ts` (target-feed helper).

## Acceptance Criteria

- [ ] `Event.attendees` returns a filtered/paginated connection via a repo helper,
      not a DataLoader; soft-deleted excluded unless `includeDeleted`.
- [ ] `attendeeById` + child-collection DataLoaders implemented and registered.
- [ ] `displayId` derived correctly with `@runsheet/validation`; lookup parse
      splits on the last hyphen and accepts stale prefixes.
- [ ] `attendee`, `attendeeByDisplayNumber`, and `attendeeActivity` resolvers work.
- [ ] Per-field read permissions enforced (`view` / `notes.view` / `related.view` /
      `event.activity.view` + `attendee.activity.view`).
- [ ] `attendee(id)` soft-deleted behavior is covered: direct lookup can hydrate
      authorized restore/audit detail, while default event lists hide deleted rows.

## Test Expectations

- [ ] Covered in Task 15: connection filter/search/pagination; display-ID
      parse/render unit tests (malformed, stale prefix); per-field permission denial.

## Validation

- [ ] `pnpm codegen:check`
- [ ] `pnpm typecheck`
- [ ] `pnpm --filter @runsheet/api test` (+ `test:integration` where DB available)

## Permission / Security Notes

- Read authorization is event-scoped and per-field; cross-workspace access is
  rejected (FORBIDDEN, not INVALID_INPUT). Internal markers stay unexposed.

## Activity Logging Notes

- Read-only; the `attendeeActivity` resolver reads the activity log, records nothing.

## Handoff Notes

- Task 09 builds gql.tada documents against these queries/fields; Task 10 reuses the
  display-ID parse helper for search.
