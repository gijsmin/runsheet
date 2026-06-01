# 04. GraphQL SDL + codegen

Status: **complete** — Item SDL, Event/Root schema extensions, and generated
GraphQL artifacts are in place for Task 04.

## Spec Section

[0027 §API or Handler Changes](../../specs/0027-items.md).

## Goal

Add the SDL definitions for `Item`, its enums, inputs, queries, and mutations, then regenerate codegen artifacts.

## Dependencies

- 02, 03.

## Scope

- New file `apps/api/schema/item.schema.graphql`:
  - `type Item` (id, event, name, description, category, appliesToMode, quantityLimit, color, icon, sortOrder, status, dates: [EventDate!]!, targetGuestlists: [Guestlist!]!, createdAt, updatedAt).
  - Enums: `ItemCategory`, `ItemAppliesToMode`, `ItemStatus` (UPPER_SNAKE).
  - Input `ItemsFilter` with `status: ItemStatus` and
    `includeArchived: Boolean = false`.
  - Inputs: `CreateItemInput`, `UpdateItemInput`, `ReorderItemsInput`.
- Extend `apps/api/schema/event.schema.graphql` to add
  `event.items(filter: ItemsFilter): [Item!]!` field.
- Extend `apps/api/schema/root.schema.graphql`:
  - `Query`: `item(id: ID!): Item`.
  - `Mutation`: createItem, updateItem, archiveItem, restoreItem, reorderItems.
- Run `pnpm codegen`.

## Non-scope

- Resolver bodies (Task 05).
- Dashboard documents (Task 07).

## Implementation Notes

- `Item.dates` resolved via DataLoader (Task 05) joining through `item_dates` to `event_dates`.
  For `NOT_DATE_SPECIFIC` items, `Item.dates` returns `[]`; clients use
  `appliesToMode` for the not-date-specific summary.
- `Item.targetGuestlists` resolved via DataLoader (Task 05) joining through
  `item_guestlists` to `guestlists`; an empty list means all non-deleted
  guestlists in the item event.
- `CreateItemInput` and `UpdateItemInput` expose `eventDateIds: [ID!]` only.
  Do not expose `eventDateIndices` in standalone Items SDL; `0028` owns the
  nested create-event setup input that references dates by index.
- `CreateItemInput` and `UpdateItemInput` expose `guestlistIds: [ID!]` for
  selected guestlist targeting. Omitted or empty on create means all
  non-deleted guestlists; omitted on update preserves current targeting;
  explicit empty on update means all non-deleted guestlists.
- `CreateItemInput` and `UpdateItemInput` expose nullable `quantityLimit: Int`
  for the item-wide quantity limit. Null means unlimited.
- `Event.items` returns active, non-deleted items by default. The dashboard
  archived filter uses `filter.includeArchived` or `filter.status` to request
  archived items.
- Do NOT expose `deleted_at`, `ItemDate`, or `ItemGuestlist`.

## Likely Files / Modules

- `apps/api/schema/item.schema.graphql` (new), `event.schema.graphql` (extend), `root.schema.graphql` (extend).
- Generated artifacts.

## Acceptance Criteria

- [x] SDL parses after adding `apps/api/schema/item.schema.graphql`.
- [x] `Event.items(filter: ItemsFilter): [Item!]!` is exposed in
  `apps/api/schema/event.schema.graphql`.
- [x] `Query.item` and the five item mutations are exposed in
  `apps/api/schema/root.schema.graphql`.
- [x] New generated `Resolvers` types include `Item`, item enums,
  item inputs, `Event.items`, `Query.item`, and item mutation signatures.
- [x] `pnpm --filter @runsheet/api codegen:check` clean.
- [x] `pnpm typecheck` clean.
- [x] Root `pnpm codegen:check` should be run after committing generated
  artifacts because it asserts no generated files differ from `HEAD`.

## Test Expectations

- None; verified by Task 05 + downstream.

## Permission / Security Notes

- SDL does not expose `deleted_at`.

## Activity Logging Notes

- None.

## Handoff Notes

- Task 05 imports generated resolver types.
- Task 07 uses regenerated `graphql-env.d.ts`.
