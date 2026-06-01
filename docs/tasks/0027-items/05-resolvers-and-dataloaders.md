# 05. Resolvers + DataLoaders

Status: **complete** — Item resolvers, DataLoaders, event-date reference
preflight, and focused resolver-helper coverage are in place.

## Spec Section

[0027 §API or Handler Changes](../../specs/0027-items.md), §Permissions.

## Goal

Implement the items resolvers (one per file) with permission checks, input parsing, transactions, and DataLoaders for batch resolution.

## Dependencies

- 03, 04, 06.

## Scope

- New module `apps/api/src/modules/items/`:
  - `module.ts`, `resolvers.ts`, `mapper.ts`, `fields.ts`.
  - Queries: `queries/item.ts` (by id, ownership-chain-checked). No top-level items list — items read via `event.items`.
  - Mutations: `mutations/create-item.ts`, `update-item.ts`, `archive-item.ts`, `restore-item.ts`, `reorder-items.ts`.
- Register the slice in `apps/api/src/modules/resolvers.ts`.
- Field resolver on `Event`: `event.items` resolved via DataLoader.
  `Event.items` accepts `ItemsFilter`; default behavior returns active,
  non-deleted items only, while `includeArchived`/`status` supports the archived
  filter.
- New DataLoaders under `apps/api/src/core/graphql/loaders/`:
  - `items.ts` — `itemsByEvent(eventIds)` batch.
  - `item-dates.ts` — `itemDatesByItem(itemIds)` batch (joined with event_dates so the resolver can return `[EventDate!]!`).
    Items with `appliesToMode = NOT_DATE_SPECIFIC` return an empty date list;
    the mode carries the "not date-specific" meaning.
  - `item-guestlists.ts` — `itemGuestlistsByItem(itemIds)` batch (joined with
    guestlists so the resolver can return selected target guestlists).
  - Add to `loaders/index.ts` + `loaders/types.ts`.
- Extend the existing event-date removal mutation to reject removing a date
  referenced by any `item_dates` row, including rows for archived or
  soft-deleted item definitions, using the focused `itemDates` repository lookup
  from Task 03.
- Extend guestlist removal/hard-delete paths, if any exist by this point, to
  reject removing a guestlist referenced by any `item_guestlists` row. Normal
  guestlist archive/restore is allowed and must not detach item targeting.
- Resolver sequence: `requireAuth` → resolve event or item and parent event →
  verify ownership chain (item → event → workspace, event_date → event, and
  guestlist → event) →
  `requireEventPermission(ctx, { workspaceId, eventId, requiredKey })` →
  assert the event is editable for mutations → mutate inside
  `ctx.db.transaction` for multi-row writes (create-with-dates,
  update-with-dates-diff, reorder) → `recordActivity(repos, ...)` in the same
  transaction.
- `create-item.ts` and `update-item.ts` resolvers support `eventDateIds` only.
  They must not implement an `eventDateIndices` path because that field is not
  present in standalone Items SDL.
- `create-item.ts` and `update-item.ts` resolvers support `guestlistIds` for
  targeting. Omitted or empty on create means all non-deleted guestlists;
  omitted on update preserves existing targeting; explicit empty on update
  clears targeting back to all non-deleted guestlists; non-empty lists replace
  selected target guestlists.
- `create-item.ts` and `update-item.ts` resolvers support nullable
  `quantityLimit`. Null means unlimited; non-null positive integers are stored
  as item-wide availability metadata.
- Do not add an `eventDateIndices` helper in `0027`. `0028` owns mapping its
  nested indices to concrete event-date IDs before item repository calls.
- `update-item.ts` is patch-style. Omitted fields preserve current values.
  Explicit null clears `description`, `color`, and `icon`. `appliesToMode`
  controls date-scope replacement: when omitted, `eventDateIds` must be omitted;
  when supplied as `SPECIFIC_DATES`, non-empty `eventDateIds` replaces links;
  when supplied as `NOT_DATE_SPECIFIC`, links are cleared.

## Non-scope

- Dashboard plumbing (Task 07).

## Implementation Notes

- Reuse the `0026` resolver patterns and the existing `requireEventPermission` helper.
- DataLoader batch functions call repo batch helpers; no `getDb()`.
- Update flow uses `replaceForItem` for date-link diffing inside the transaction.
  Use `itemGuestlists.replaceForItem` for guestlist-target diffing inside the
  same transaction.
- Create/restore/reorder acquire `repos.items.lockEventItems(eventId)` inside
  the transaction before reading or writing item order.
- Create/restore append to the active item order using
  `max(active sort_order) + 1` (or `0` with no active siblings); archive
  preserves sibling order; unchanged reorder returns the current active list
  without row updates and without `item.reordered` activity.
- Archiving an already archived item or restoring an already active item rejects
  with `INVALID_INPUT` and records no activity.
- Validate all `eventDateIds` and `guestlistIds` against the parent event inside
  the resolver layer before repository writes. Reject missing, deleted,
  cross-event, wrong-workspace, and duplicate references with `INVALID_INPUT`.
- Archived guestlists may remain referenced, but future assignment/eligibility
  flows must treat archived/deleted guestlists as unavailable until restored.

## Likely Files / Modules

- `apps/api/src/modules/items/...`.
- `apps/api/src/core/graphql/loaders/{items,item-dates}.ts`.
- `apps/api/src/core/graphql/loaders/item-guestlists.ts`.
- `apps/api/src/modules/resolvers.ts` (registration).

## Acceptance Criteria

- [x] All five mutations + `item` query implemented; `Event.items`, `Item.dates`,
  and `Item.targetGuestlists` fields resolved via DataLoader.
- [x] `pnpm --filter @runsheet/api typecheck` clean.
- [x] `pnpm codegen` regenerated resolver parent mappings for `ItemParent`.
- [x] `pnpm codegen:check` clean after staging generated artifacts.
- [ ] Integration tests are completed in Task 09.

## Test Expectations

- [x] Co-located `*.test.ts` for pure helpers introduced by the resolver layer
  (applies-to refinement, update patch/date-scope replacement semantics,
  sort/reorder shaping, event-date reference preflight).
  `eventDateIndices` index mapping tests belong to `0028`.
- [ ] Integration tests in Task 09.

## Validation Performed

- [x] `pnpm codegen`
- [x] `pnpm codegen:check`
- [x] `pnpm exec biome check --write` on changed Task 05 source/test files.
- [x] `pnpm --filter @runsheet/api typecheck`
- [x] `pnpm --filter @runsheet/database typecheck`
- [x] `pnpm --filter @runsheet/api test -- src/modules/items src/core/graphql/loaders apps/api/src/modules/events/mutations/remove-event-date.ts`
- [x] `pnpm --filter @runsheet/database test`

## Permission / Security Notes

- Every mutation calls `requireEventPermission` with the exact locked key:
  create/update/archive/restore use their matching `item.*` keys; reorder uses
  `item.reorder`.
- Ownership chain: item → event → workspace.
- Workspace isolation enforced server-side.

## Activity Logging Notes

- Each mutation calls `recordActivity(repos, …)` with canonical type from Task 06.
- Update metadata must not store raw free-text `name` or `description` values;
  use `{ name: { changed: true } }` / `{ description: { changed: true } }`.
  Safe bounded fields (`category`, `applies_to_mode`, `color`, `icon`) use
  `{ field: { from, to } }`; `quantity_limit` uses
  `{ quantity_limit: { from, to } }`; date-link diff records
  `{ added: [...], removed: [...] }` at top level; guestlist-target diff records
  `{ guestlists: { added: [...], removed: [...] } }`.
- Reorder activity uses target type `event`, target id = event id, and metadata
  `{ ordered_ids: [itemIds] }`. Unchanged reorder records no activity.

## Handoff Notes

- Task 06 wires permission keys + activity types.
- Task 07 builds gql.tada documents.
- `0028` Task 03 invokes `itemsRepo.create`, `itemDatesRepo.create`, and
  `itemGuestlists.replaceForItem` directly inside its atomic transaction.
