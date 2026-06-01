# 03. Drizzle schema, migration, and repository factories

Status: **not started**

> **Dense backend task — land as two PRs.** `03a` = tables + generated migration +
> re-exports; `03b` = repository factories + batch loaders + display-number
> allocator. The Acceptance Criteria are sub-sectioned accordingly so each PR can be
> reviewed and verified independently.

## Spec Section

[0029 §Data Model Changes](../../specs/0029-attendees-custom-field-values-and-basic-item-assignment.md),
§Decisions Applied (display-number allocation).

## Goal

Define the five attendee tables, generate the migration, and add repository
factories with batch lookups and the server-side `display_number` allocator.

## Dependencies

- 02 (enums).

## Scope

- **Schema** (`packages/database/src/schema/`, re-exported from `schema/index.ts`),
  with the exact columns/constraints/indexes from the spec:
  - `attendees.ts` — `id`, `workspace_id`, `event_id` (fk → events, cascade),
    `guestlist_id` (fk → guestlists, restrict), `source` (default `internal`),
    `display_number` (int), `name`, `email` (nullable), `status` (default
    `approved`), `created_by_user_id` / `updated_by_user_id` (set null), `created_at`,
    `updated_at`, `deleted_at` (nullable). Unique `(event_id, display_number)`; index
    `(event_id, guestlist_id, status, deleted_at)`; index `(event_id, deleted_at)`.
  - `attendee-custom-field-values.ts` — `id`, `workspace_id`, `event_id`,
    `attendee_id` (fk cascade), `custom_field_id` (fk cascade), `value` (jsonb),
    `created_by_user_id`, `updated_by_user_id`, timestamps. Unique
    `(attendee_id, custom_field_id)`; index `(custom_field_id)`.
  - `attendee-notes.ts` — `id`, `workspace_id`, `event_id`, `attendee_id` (fk
    cascade), `body` (text), actor cols, timestamps, `deleted_at`. Index
    `(attendee_id, deleted_at)`.
  - `related-attendees.ts` — `id`, `workspace_id`, `event_id`, `attendee_id` (fk
    cascade), `related_attendee_id` (fk cascade), `relation_type` (nullable
    controlled key, trimmed), `created_by_user_id`, timestamps (no `deleted_at`). Unique
    `(attendee_id, related_attendee_id)`; check `attendee_id <> related_attendee_id`.
  - `assigned-items.ts` — **foundation only**: `id`, `workspace_id`, `event_id`,
    `attendee_id` (fk cascade), `item_id` (fk restrict), `event_date_id` (nullable fk
    restrict), `status` (default `approved`), `created_by_user_id`, timestamps,
    `deleted_at`. Index `(attendee_id, deleted_at)`; index `(item_id, deleted_at)`.
    **Deferred columns NOT added:** `issued_at`, `issued_by_actor_type`,
    `issued_by_actor_id`, `issue_source`, `download_file_id`, `order_id`.
- **Migration** — generate with `pnpm db:generate` (executor runs it; not generated
  by this planning task). Additive, no backfill.
- **Repositories** (`packages/database/src/repositories/`, factory + data-access
  only, modeled on `guestlists.repo.ts`), registered in `repositories/index.ts`:
  - `attendees.repo.ts` — `create`, `findById`, `findByIds`, `update`, `softDelete`,
    `restore`, list/filter for the event connection, `listByEventIds` (batch), and
    **`nextDisplayNumberForEvent`** = advisory-lock the event + `max(display_number)
    + 1` (never row count; soft-deleted rows must not cause reuse), plus a
    `lockEventAttendees(eventId)` helper mirroring `guestlists.lockEventGuestlists`.
  - `attendee-custom-field-values.repo.ts`, `attendee-notes.repo.ts`,
    `related-attendees.repo.ts`, `assigned-items.repo.ts` — `create`, focused
    updates/soft-deletes, and `listByAttendeeIds` (batch) for DataLoaders.

## Non-scope

- Resolver wiring, DataLoader implementations, permission checks, `INVALID_INPUT`
  mapping, and same-event/ownership validation (Tasks 06/07/08).
- Any deferred/issuing/order column (see exclusions above).

## Implementation Notes

- Follow the existing repository style (arrow factory, inline-promise single-row
  writes, `throwRepoInvariant` on zero-row writes, one-line JSDoc per method).
- Denormalized `workspace_id`/`event_id` are for query scoping only; authorization is
  resolver-side (Task 06/07/08), never the denormalized column alone.
- `nextDisplayNumberForEvent` runs inside the create transaction after
  `lockEventAttendees`; document that moving guestlists preserves `display_number`.
- Filters default to `isNull(deleted_at)` unless `includeDeleted: true`.

## Likely Files / Modules

- `packages/database/src/schema/{attendees,attendee-custom-field-values,attendee-notes,related-attendees,assigned-items,index}.ts`.
- `packages/database/src/repositories/{attendees,attendee-custom-field-values,attendee-notes,related-attendees,assigned-items,index}.repo.ts` (+ `index.ts`).
- `packages/database/migrations/<generated>.sql` (+ `meta/<generated>_snapshot.json`).
- `packages/database/src/repositories/*.integration.test.ts`.

## Acceptance Criteria

### 03a — Schema & migration
- [ ] All five tables created with the exact columns/constraints/indexes above;
      deferred/issuing/order columns absent.
- [ ] Schema types/tables re-exported from `packages/database/src/schema/index.ts`.
- [ ] Generated migration applies cleanly to a fresh DB; `pnpm db:check` clean.
- [ ] `pnpm --filter @runsheet/database typecheck` clean.

### 03b — Repositories & display-number allocation
- [ ] Five repos exposed via `ctx.repos.*` in `repositories/index.ts`.
- [ ] `nextDisplayNumberForEvent` uses advisory lock + `max(display_number)+1` (not
      row count) and is exercised inside a transaction.
- [ ] Batch `listByEventIds`/`listByAttendeeIds` helpers exist for Task 06 loaders.

## Test Expectations

- [ ] Integration tests: unique `(event_id, display_number)`; same number allowed in
      a different event; never cross-workspace.
- [ ] Allocation skips soft-deleted numbers (no reuse); concurrent allocation under
      the advisory lock yields distinct numbers.
- [ ] `related_attendees` unique-pair + self-link check enforced at the DB level.
- [ ] Batch lookups handle empty input and group by the correct key.
- [ ] Repository tests intentionally omit GraphQL/resolver same-event validation,
      permissions, activity, and `INVALID_INPUT` mapping (Tasks 06/07/08/15).

## Validation

- [ ] `pnpm db:generate`
- [ ] `pnpm db:check`
- [ ] `pnpm --filter @runsheet/database typecheck`
- [ ] `pnpm --filter @runsheet/database test` (+ `test:integration` where DB available)

## Permission / Security Notes

- Data-access only; no permission decisions inside repos.

## Activity Logging Notes

- None in repos.

## Handoff Notes

- Task 05 references these table types in SDL mappers; Task 06 calls the batch
  lookups + connection helper; Tasks 07/08 call create/update/soft-delete and the
  allocator from resolvers.
