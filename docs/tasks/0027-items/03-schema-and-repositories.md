# 03. Drizzle schema + repository factories

Status: **complete** — Drizzle schema, generated migration, repository
factories, and repository integration coverage are in place for Task 03.

## Spec Section

[0027 §Data Model Changes](../../specs/0027-items.md).

## Goal

Define the `items`, `item_dates`, and `item_guestlists` Drizzle tables,
generate the migration, and add repository factories with batch lookups for
DataLoaders.

## Dependencies

- 02, including the `2026-05-24` validation follow-up for `quantityLimit` and
  `guestlistIds`.
- The amended `docs/specs/0027-items.md` is approved.
- The `0026` guestlist schema/repository baseline must be available before
  implementing `item_guestlists` foreign keys and `itemGuestlists` repository
  methods.

## Scope

- `packages/database/src/schema/items.ts` — columns: `id`, `workspace_id`, `event_id` (FK cascade), `name`, `description` nullable, `category` (`item_category`), `applies_to_mode` (`item_applies_to_mode`), `quantity_limit` nullable positive integer, `color` nullable, `icon` nullable, `sort_order` (int default 0), `status` (default `active`), `archived_at` nullable, `deleted_at` nullable, `created_by_user_id`, `updated_by_user_id`, `created_at`, `updated_at`. Constraints/indexes: unique `(event_id, name)` case-folded; index `(event_id, status, deleted_at)`; index `(event_id, sort_order)`; check `quantity_limit IS NULL OR quantity_limit > 0`.
- `packages/database/src/schema/item-dates.ts` — columns: `id`, `workspace_id`, `item_id` (FK cascade), `event_date_id` (FK no action so referenced event dates cannot be removed silently), `created_at`. Constraints: unique `(item_id, event_date_id)`; index `(event_date_id)`.
- `packages/database/src/schema/item-guestlists.ts` — columns: `id`,
  `workspace_id`, `item_id` (FK cascade), `guestlist_id` (FK no action so
  referenced guestlists cannot be removed silently), `created_at`.
  Constraints: unique `(item_id, guestlist_id)`; index `(guestlist_id)`.
- Re-export from schema index.
- Repository factories:
  - `packages/database/src/repositories/items.repo.ts` — `create`, `findById`, `findByEventAndName`, `update`, `archive`, `restore`, `listForEvent`, `listByEventIds` (batch), `reorder`, `countForEvent`.
  - `packages/database/src/repositories/item-dates.repo.ts` — `create`, `removeByItem`, `replaceForItem` (delete + insert in one transaction; used on update), `listByItemIds` (batch), `listReferencesForEventDateIds` or equivalent focused lookup for event-date removal preflight.
  - `packages/database/src/repositories/item-guestlists.repo.ts` — `create`,
    `removeByItem`, `replaceForItem` (delete + insert in one transaction; used
    on create/update), `listByItemIds` (batch), `listReferencesForGuestlistIds`
    or equivalent focused lookup for guestlist removal preflight.
- Register all three in repositories index.
- Generate migration with `pnpm db:generate`.

## Non-scope

- Resolver wiring (Task 05).
- DataLoader implementations (Task 05).

## Implementation Notes

- Follow existing repository patterns (arrow factory, inline-promise for single-row writes).
- Repo methods carry one-line JSDoc.
- `replaceForItem` is the workhorse for update flows: delete all `item_dates` for the item, insert the new set, all inside the same transaction.
- `itemGuestlists.replaceForItem` mirrors the item-date replacement pattern.
  Passing an empty list means all non-deleted guestlists, so it deletes existing
  rows and inserts none.
- Add `lockEventItems(eventId)` using the same per-event advisory transaction
  lock pattern as `guestlists.lockEventGuestlists`.
- Create assigns `sort_order` by appending after the current active/non-deleted
  item list for the event: `max(active sort_order) + 1`, or `0` when no active
  siblings exist. Do not use active count because archive preserves holes.
- Archive does not renumber active siblings. Restore appends the restored item
  to the end of the active/non-deleted list using the same max+1 rule.
- `reorder` only accepts the exact active/non-deleted sibling set. If the order
  is unchanged, it returns the current active list without row updates.
- Event-date reference lookup must count any remaining `item_dates` row,
  including rows for archived or soft-deleted item definitions. Administrative
  hard-delete cleanup is the only path that removes the item and cascades those
  joins.
- Guestlist reference lookup must count any remaining `item_guestlists` row,
  including rows for archived or soft-deleted item definitions. Normal
  guestlist archive does not remove targeting; hard-delete/removal paths must
  reject while references remain unless an administrative cleanup removes the
  join rows.
- `quantity_limit` is nullable. Repositories should persist null as unlimited
  and leave positive-integer validation to the validation/resolver boundary plus
  the database check constraint.

## Likely Files / Modules

- `packages/database/src/schema/{items,item-dates,item-guestlists,index}.ts`.
- `packages/database/src/repositories/{items,item-dates,item-guestlists,index}.ts`.
- `packages/database/migrations/<generated>.sql`.

## Acceptance Criteria

- [x] All three tables created with all columns/constraints/indexes in
  `packages/database/src/schema/items.ts`,
  `packages/database/src/schema/item-dates.ts`, and
  `packages/database/src/schema/item-guestlists.ts`.
- [x] Schema types and tables re-exported from
  `packages/database/src/schema/index.ts`.
- [x] Repositories exposed via `ctx.repos.items`, `ctx.repos.itemDates`, and
  `ctx.repos.itemGuestlists` in
  `packages/database/src/repositories/index.ts`.
- [x] Generated migration exists:
  `packages/database/migrations/0017_pale_bloodstrike.sql` plus
  `packages/database/migrations/meta/0017_snapshot.json`.
- [x] `pnpm db:check` clean.
- [x] `pnpm --filter @runsheet/database typecheck` clean.

## Test Expectations

- [x] Repository integration tests added in
  `packages/database/src/repositories/items.repo.integration.test.ts` for
  per-event case-folded name uniqueness and same-name allowance in another
  event.
- [x] Tests cover nullable and positive `quantity_limit` persistence plus the
  database positive-limit check.
- [x] Tests cover create append order, update preserving order, archive
  preserving sibling order, restore max+1 append order, active listing/counting,
  and unchanged reorder no-op.
- [x] Tests cover reorder exact-set behavior for missing, extra, duplicate,
  archived, deleted, and cross-event item IDs.
- [x] Tests cover item-date and item-guestlist batch lookups, empty batch
  inputs, reference lookup, FK removal blocking, administrative item hard-delete
  cascade cleanup, and caller-transaction rollback behavior for replacement
  writes.
- [x] Tests cover `item_guestlists` archive behavior: normal guestlist archive
  is allowed while referenced, but hard delete is blocked until the item/join is
  removed.
- [x] `lockEventItems(eventId)` is exercised inside a transaction.
- [x] Repository tests intentionally do not implement GraphQL/resolver
  same-event validation, permission checks, activity logging, or
  `INVALID_INPUT` mapping; those remain Task 05 / Task 09 scope.

## Validation Performed

- [x] `pnpm exec biome check packages/database/src/schema/items.ts packages/database/src/schema/item-dates.ts packages/database/src/schema/item-guestlists.ts packages/database/src/schema/index.ts packages/database/src/repositories/items.repo.ts packages/database/src/repositories/item-dates.repo.ts packages/database/src/repositories/item-guestlists.repo.ts packages/database/src/repositories/index.ts packages/database/src/repositories/items.repo.integration.test.ts`
- [x] `pnpm --filter @runsheet/database typecheck`
- [x] `pnpm db:generate`
- [x] `pnpm db:check`
- [x] `pnpm --filter @runsheet/database test`
- [x] `pnpm --filter @runsheet/database test:integration` compiled the
  integration files but skipped DB-backed execution because this shell did not
  have `TEST_DATABASE_URL` set.

## Permission / Security Notes

- Data-access only; no permission decisions inside repos.

## Activity Logging Notes

- None in repos.

## Handoff Notes

- Task 04 references these table types in SDL mappers.
- Task 05 calls these methods from resolvers.
