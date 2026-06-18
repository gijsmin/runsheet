# 0027 — Items

## Status

shipped

Approved on `2026-05-23T21:05:24Z`, reopened `2026-05-24` for the optional item-wide
quantity limit + guestlist targeting, and re-approved `2026-05-24T07:30:17Z`. Shipped:
item definitions (CRUD + reorder + date/guestlist targeting + per-date limits) are live.
Full assignment/issuing lifecycle remains owned by `0032`/`0035`.

## Approval Record

- Previous reviewer approval: the human reviewer explicitly approved promotion to
  `approved` after final blocker resolution.
- Approval date/time: `2026-05-23T21:05:24Z`
- Amendment re-approval date/time: `2026-05-24T07:30:17Z`
- Canonical spec path: `docs/specs/0027-items.md`
- Current status: `approved`
- Amendment: `2026-05-24` product clarification adds nullable item-wide
  `quantity_limit` and optional same-event guestlist targeting.
- Approval gate: complete. Task 03 schema/repository implementation may proceed
  after the Task 02 validation follow-up for `quantityLimit` and `guestlistIds`
  is landed.
- Resolved approval blockers: event-date removal is blocked while item
  definitions reference a date; sort/reorder lifecycle is deterministic;
  item color validation mirrors `0026` and item icons are item-only; dashboard
  reorder ships in `0027`; activity metadata requirements are explicit; `0028`
  owns event-date index resolution before repository calls; related domain/task
  docs are aligned.

## Context

Items are event-specific definitions for entitlements, credentials, vouchers,
passes, wristbands, tickets, or other operational resources. No item table,
module, permissions, or activity types exist today. The forthcoming Create
Event v13 flow (`0028`) needs a minimal item-definition model so the design's
**Items** section is real, not a stub; this spec introduces that definition
model end-to-end across `packages/database`, `apps/api`, and `apps/dashboard`.

This spec is deliberately limited to **item definitions** used by event setup
and Create Event v13. It does not create assigned item rows and does not
implement item allocation, approval, issuing, downloads, downloadable item
files, portal exposure, briefing-page item visibility, check-in item behavior,
or item reporting. Broader item workflows remain future slices of the Items
domain.

MVP scope is narrow. The Create Event v13 design asks for name, optional
description, category, applies-to mode (specific dates or not date-specific),
optional item-wide quantity limit, and optional guestlist targeting. Advanced
item behavior (per-date quantity limits, allocation, assigned-unit consumption,
required/optional, printable, pickup/voucher/external-code flags, pricing,
check-in behavior, briefing visibility, bundling) is intentionally deferred to a
later items spec.

## Goals

- New `items` table scoped to an event, with name, nullable description,
  category, applies-to mode, nullable item-wide quantity limit, sort order,
  item color, item icon, and `active`/`archived` definition status.
- New `item_dates` join table linking an item to specific `event_dates` when
  `applies_to_mode = specific_dates`.
- New `item_guestlists` join table linking an item to specific guestlists when
  the item is not available to every guestlist in the event.
- Per-event item-definition CRUD: create, update, archive, restore, reorder.
- Surface items list and create/edit affordance under
  `events/$eventSlug/settings/items`, with the old `events/$eventSlug/items`
  route redirecting to the Settings sub-page.
- Enforce event-scoped permissions; record item-definition activity.
- Provide the repository contract that `0028` invokes inside its atomic
  create-event transaction.

## Non-Goals / Out of Scope

- Downloadable/non-downloadable behavior, downloadable item files, generated
  PDFs, QR/barcode values, file download routes, raw file URLs, or storage keys.
- Per-date quantity limits, allocation, order allocation, assigned-unit
  consumption, partner portal item requests, or enforcement of used/remaining
  item availability.
- Required/optional, printable, requires-pickup, requires-voucher,
  requires-external-code, pricing.
- Assigned items, item-attendee assignment, request/approve/decline/revoke
  workflows, issuing, check-in behavior, briefing visibility rules.
- Bundling/composite items, templates of items.
- Order portal exposure (owned by Orders specs).
- Hard delete `item.delete` (administrative cleanup only, not an MVP product
  action).
- The Create Event v13 flow that uses these items (owned by `0028`).

## Product Docs Consulted

- `docs/product/mvp.md`
- `docs/product/core-flows.md`
- `docs/product/glossary.md`
- `docs/designs/templates/create-event.html` (v13, Items section)
- `docs/designs/create-event/create-event.filled.png` (Items row examples)

## Domain Docs Consulted

- `docs/domains/items.md` (item-definition slice versus future
  assigned/downloadable item workflows)
- `docs/domains/events.md` (event boundary; items belong to one event)
- `docs/domains/users-roles-and-permissions.md` (event-scoped item definition
  permissions and seeded roles)
- `docs/domains/activity.md` (canonical activity type strings + metadata
  denylist)
- `docs/ai/CONVENTIONS.md` (data-model naming, deletion conventions,
  permission naming, activity conventions, MVP-vs-future rule)

## Decisions Applied

- **Definition-only slice.** `0027` implements item definitions only. Assigned
  items, downloadable item behavior, allocation, approval, issuing, downloads,
  portal exposure, briefing exposure, check-in behavior, and reporting remain
  future work.
- **Description is in MVP.** `items.description` remains in scope as nullable
  text, trimmed to <=500 chars. It is editable in the drawer/detail surface but
  does not have to appear as a list-row column.
- **Downloadable is deferred.** `0027` does not add a `downloadable` field or
  default. Downloadable/non-downloadable behavior is a future assigned/download
  workflow decision, not part of this item-definition slice.
- **Item definition lifecycle is current.** `active`/`archived`,
  `archiveItem`, and `restoreItem` are part of this definition-management
  slice. Hard delete remains administrative cleanup only.
- **Per-event ownership.** An item belongs to exactly one event (`event_id`);
  `workspace_id` is denormalized for query/access ergonomics, but event
  ownership remains authoritative.
- **Two applies-to modes only** at MVP, per Create Event v13: `specific_dates`
  (linked via `item_dates`) and `not_date_specific` (no `item_dates` rows). The
  earlier "Show days" / "All event dates" / "Selected dates" trichotomy is
  explicitly excluded. `not_date_specific` means the item is available across
  the event without date filtering; event dates added later are covered
  automatically.
- **Quantity-limit mode is display/rules metadata.** `quantity_limit_mode`
  stores `unlimited`, `total`, or `per_date`. `quantity_limit` remains the
  optional item-wide total value: `null` means unlimited and a non-null value
  must be a positive integer. `per_date` is stored/displayed now, but numeric
  per-date limits are not stored or enforced in `0027`.
- **Assignment scope is display/rules metadata.** `assignment_scope` stores
  `attendees`, `orders`, `attendees_and_orders`, or `operational`. It does not
  create assigned rows or enforce allocation by itself; future attendee, order,
  portal, and operational workflows must explicitly consume it.
- **Per-date item limits remain future work.** Date-scoped limits, used/remaining
  counts, order allocation enforcement, assigned-unit consumption, and portal
  request enforcement belong to later assignment/allocation specs.
- **Guestlist targeting is in MVP.** Items can target all guestlists or a
  selected set of guestlists in the same event. Standalone item APIs use
  `guestlistIds`. Omitted or empty `guestlistIds` means the item is available to
  every non-deleted guestlist in the event; a guestlist restored later becomes
  covered automatically. A non-empty list limits the item to those guestlists
  only.
- **Guestlist target references are event-scoped.** Duplicate, missing, invalid,
  deleted, wrong-workspace, or cross-event guestlist IDs are rejected with
  `INVALID_INPUT`. Archived guestlists may remain referenced so configuration is
  preserved across archive/restore, but future assignment/eligibility flows must
  treat archived or deleted guestlists as unavailable until restored. Removing
  or hard-deleting a guestlist row referenced by `item_guestlists` is blocked
  until item targeting is updated or an explicit administrative cleanup removes
  the join rows.
- **Standalone API uses event date IDs only.** `CreateItemInput` and
  `UpdateItemInput` expose `eventDateIds: [ID!]`. They do not expose
  `eventDateIndices`. `eventDateIndices` is reserved for `0028`'s nested
  `CreateEventWithSetupItemInput`, where indices can be resolved against event
  dates created inside the same transaction before calling item repositories.
- **Category is a fixed enum** at MVP: `access`, `voucher`, `logistics`,
  `equipment`, `merch`, `other`. Categories are not user-defined; new
  categories require a schema update + product decision.
- **Per-event name uniqueness** (case-folded), mirroring guestlists, so
  duplicate item names within the same event are blocked at the DB constraint
  level.
- **`item_dates` is a thin join** keyed by `(item_id, event_date_id)` with no
  extra columns at MVP. Per-date overrides live in a future spec.
- **Sort order is server-stored** as a stable `sort_order` int (mirrors
  guestlists), updated by an explicit `reorderItems` mutation.
- **Sort lifecycle is deterministic.** New items append to the end of the
  active/non-deleted item list for the event by assigning
  `max(active sort_order) + 1` (or `0` when no active siblings exist).
  Archiving does not renumber active siblings. Restoring an item appends it to
  the end of the active list with a fresh `sort_order`. Create, restore, and
  reorder use the same per-event advisory lock pattern as guestlists so
  concurrent order writes cannot duplicate positions. Unchanged reorder input
  returns the current active list without writing rows or recording activity.
- **Reorder has a dedicated permission and activity type.** `reorderItems`
  requires `item.reorder`, updates active/non-deleted sibling items only, and
  records `item.reordered`.
- **Referenced event dates cannot be removed.** An `event_date` referenced by
  any `item_dates` row is not removable, including references from archived or
  soft-deleted item definitions. Event-date removal must preflight `item_dates`
  and fail with `INVALID_INPUT` until the item is updated away from that date or
  an administrative hard-delete cleanup removes the referencing item rows and
  cascades their `item_dates` rows.
- **No item plan gate or entitlement in `0027`.** Item operations are gated by
  authentication, event editability where relevant, ownership, and item
  permissions only. `quantity_limit` is item-definition availability metadata,
  not a billing plan limit. No plan feature, entitlement helper, or
  `FEATURE_NOT_AVAILABLE` branch is introduced by this spec.
- **Color validation mirrors `0026`; item icons are item-only.** `color` is nullable, trims
  whitespace, normalizes empty strings to null, accepts `#RGB` or `#RRGGBB`,
  and persists normalized uppercase `#RRGGBB` (max 7 chars). `icon` is
  nullable, trims whitespace, normalizes empty strings to null, and accepts
  `^[a-z][a-z0-9-]{0,39}$` (max 40 chars). No FK to an icon table.

## Data Model Changes

New enums (`packages/database/src/enums/`):

- `item_category`: `access`, `voucher`, `logistics`, `equipment`, `merch`,
  `other`.
- `item_applies_to_mode`: `specific_dates`, `not_date_specific`.
- `item_assignment_scope`: `attendees`, `orders`, `attendees_and_orders`,
  `operational`.
- `item_quantity_limit_mode`: `unlimited`, `total`, `per_date`.
- `item_status`: `active`, `archived`.

New table `items` (`packages/database/src/schema/items.ts`):

- `id` (uuid pk), `workspace_id` (denormalized; must match event's workspace),
  `event_id` (fk, ownership source, cascade delete), `name`, `description`
  (nullable), `category` (`item_category`), `applies_to_mode`
  (`item_applies_to_mode`), `assignment_scope` (nullable
  `item_assignment_scope`, defaulted by repositories for new rows),
  `quantity_limit_mode` (nullable `item_quantity_limit_mode`, defaulted by
  repositories for new rows), `quantity_limit` (nullable positive int; null =
  unlimited), `color` (nullable text), `icon` (nullable text), `sort_order`
  (int, default 0), `status` (`item_status`, default `active`), `archived_at`
  (nullable), `deleted_at` (nullable), `created_by_user_id`,
  `updated_by_user_id`, `created_at`, `updated_at`.
- Constraints/indexes: unique `(event_id, lower(name))`; index
  `(event_id, status, deleted_at)`; index `(event_id, sort_order)`; check
  `quantity_limit IS NULL OR quantity_limit > 0`.

New table `item_dates` (`packages/database/src/schema/item-dates.ts`):

- `id` (uuid pk), `workspace_id` (denormalized), `item_id` (fk -> items,
  cascade delete), `event_date_id` (fk -> event_dates, no action so referenced
  event dates cannot be removed silently), `created_at`.
- Constraints/indexes: unique `(item_id, event_date_id)`; index
  `(event_date_id)` (for "what items apply to this date" reverse lookup).

New table `item_guestlists` (`packages/database/src/schema/item-guestlists.ts`):

- `id` (uuid pk), `workspace_id` (denormalized), `item_id` (fk -> items,
  cascade delete), `guestlist_id` (fk -> guestlists, no action so referenced
  guestlists cannot be removed silently), `created_at`.
- Constraints/indexes: unique `(item_id, guestlist_id)`; index
  `(guestlist_id)` for guestlist removal preflight and reverse lookup.
- Empty/no rows for an item means "all non-deleted guestlists in the event";
  one or more rows means only those same-event guestlists.

Repositories (`packages/database/src/repositories/`):

- `items.repo.ts` - factory with `create`, `findById`,
  `findByEventAndName`, `update`, `archive`, `restore`, `listForEvent`,
  `listByEventIds` (batch for DataLoader), `reorder`, `countForEvent`.
- `item-dates.repo.ts` - factory with `create`, `removeByItem`,
  `replaceForItem` (used during update), `listByItemIds` (batch for
  DataLoader), and a focused event-date reference lookup used by event-date
  removal preflight.
- `item-guestlists.repo.ts` - factory with `create`, `removeByItem`,
  `replaceForItem` (used during create/update), `listByItemIds` (batch for
  DataLoader), and a focused guestlist reference lookup used by guestlist
  removal preflight.

Migration via `pnpm db:generate`. Re-export schema from
`packages/database/src/schema/index.ts`.

`@runsheet/validation`: add `OPERATIONAL_EVENT_PERMISSION_KEYS` entries for
the new item permission keys in the same task/commit as the API permission
catalog entries so `satisfies readonly PermissionKey[]` remains type-correct;
add Zod schemas (`createItemInputSchema`, `updateItemInputSchema`,
`reorderItemsInputSchema`) including `quantityLimit`, `eventDateIds`, and
`guestlistIds` refinements.

## API or Handler Changes

New module `apps/api/src/modules/items/`:

- `module.ts`, `resolvers.ts` (slice composer), `mapper.ts`, `fields.ts`.
- Mutations (one resolver per file): `mutations/create-item.ts`,
  `update-item.ts`, `archive-item.ts`, `restore-item.ts`, `reorder-items.ts`.
- Queries: items exposed as a field on `Event` (`event.items(filter:
  ItemsFilter): [Item!]!`)
  resolved via DataLoader; an `item(id: ID!): Item` query for direct lookup.
  No top-level items listing in MVP - items are always read via the owning
  event.
- All reads/writes go through `ctx.repos.items.*` / `ctx.repos.itemDates.*`.
  Guestlist targeting writes also go through `ctx.repos.itemGuestlists.*`.
  Multi-row writes (create with initial date/guestlist links, update with
  link diffs, reorder) wrap in
  `ctx.db.transaction(async ({ repos }) => ...)`.
- DataLoaders (`apps/api/src/core/graphql/loaders/`): items-by-event,
  item-dates-by-item, item-guestlists-by-item.
- Existing event-date removal must be extended to reject removal when any
  `item_dates` row references the date, including rows for archived or
  soft-deleted item definitions. Rejection uses `INVALID_INPUT` and does not
  modify the event date or item.
- Guestlist removal/hard-delete paths must preflight `item_guestlists` and
  reject removal while an item targets that guestlist. Normal guestlist archive
  is allowed and does not detach item targeting.

SDL - new `apps/api/schema/item.schema.graphql`:

- `type Item` (id, event, name, description, category, appliesToMode,
  assignmentScope, quantityLimitMode, color, icon, quantityLimit, sortOrder,
  status, dates: [EventDate!]!, targetGuestlists: [Guestlist!]!, createdAt,
  updatedAt).
- `Item.dates` returns `EventDate` rows directly. Do not expose `ItemDate` in
  SDL because the join has no product-facing fields at MVP. For
  `NOT_DATE_SPECIFIC` items, `Item.dates` returns `[]`; consumers use
  `appliesToMode` to distinguish "not date-specific" from selected dates.
- `Item.targetGuestlists` returns selected guestlist rows directly. Do not
  expose `ItemGuestlist` in SDL because the join has no product-facing fields
  at MVP. An empty `targetGuestlists` list means the item applies to all
  non-deleted guestlists in the event.
- `enum ItemCategory` (ACCESS, VOUCHER, LOGISTICS, EQUIPMENT, MERCH, OTHER);
  `enum ItemAppliesToMode` (SPECIFIC_DATES, NOT_DATE_SPECIFIC);
  `enum ItemAssignmentScope` (ATTENDEES, ORDERS, ATTENDEES_AND_ORDERS,
  OPERATIONAL); `enum ItemQuantityLimitMode` (UNLIMITED, TOTAL, PER_DATE);
  `enum ItemStatus` (ACTIVE, ARCHIVED).
- Inputs: `CreateItemInput`, `UpdateItemInput`, `ReorderItemsInput`.
  `CreateItemInput` and `UpdateItemInput` accept `eventDateIds: [ID!]` only;
  `guestlistIds: [ID!]` for selected guestlist targets; optional
  `assignmentScope` and `quantityLimitMode`; `quantityLimit: Int` as a nullable
  item-wide total limit; `sortOrder` is not accepted on create/update.
- `input ItemsFilter` mirrors the guestlist/custom-field filter shape:
  `status: ItemStatus`, `includeArchived: Boolean = false`. By default,
  `Event.items` returns active, non-deleted items only. `includeArchived: true`
  returns active and archived non-deleted items unless `status` narrows the set.
- Add `item` to `Query`, add `createItem`, `updateItem`, `archiveItem`,
  `restoreItem`, and `reorderItems` to `Mutation`, and add `items` to `Event`.

Recommended mutation shape:

```graphql
createItem(eventId: ID!, input: CreateItemInput!): Item!
updateItem(itemId: ID!, input: UpdateItemInput!): Item!
archiveItem(itemId: ID!): Item!
restoreItem(itemId: ID!): Item!
reorderItems(eventId: ID!, input: ReorderItemsInput!): [Item!]!
```

Run `pnpm codegen` after SDL changes.

Authorization sequence:

- `requireAuth`
- resolve the parent event or target item and its parent event
- verify ownership chain (`item.event_id`, `item.workspace_id`, parent event
  workspace, any `event_date_id` inputs, and any `guestlist_id` inputs all point
  to the same event)
- require the exact event-scoped permission with `requireEventPermission`
- assert the event is editable for mutations
- mutate and `recordActivity` in the same transaction

Reads (`item(id)` and `Event.items`) require `item.view`; frontend route hiding
is convenience only.

## Permissions

New event-scoped keys (added to
`apps/api/src/core/permissions/permissions.constants.ts` and
`OPERATIONAL_EVENT_PERMISSION_KEYS` in `@runsheet/validation`):

- `item.view`
- `item.create`
- `item.update`
- `item.archive`
- `item.restore`
- `item.reorder`

Seeded role assignment:

- Workspace Owner: all item keys through the catalog (`PERMISSION_KEYS`).
- Workspace Admin: all item keys through the catalog, matching the current
  Admin behavior of all non-excluded catalog keys.
- Workspace Event Creator, Guestlist Manager, Check-in Staff, Viewer: no item
  keys beyond their existing workspace permissions.
- Event Manager: all six item keys.
- Event Viewer: `item.view` only.
- Event Guestlist Manager: no item definition keys in `0027`.
- Event Check-in Staff: no item definition keys in `0027`; future check-in or
  issuing specs may add item-use permissions.

Any custom workspace role containing one of these item keys grants that item
capability across all events in the workspace through the existing
`OPERATIONAL_EVENT_PERMISSION_KEYS` all-events behavior.

The dashboard role-permission editor must add these item keys to its event-role
permission allowlist so custom event roles can receive them.

`item.delete` (hard delete) is **not** an MVP product permission. Assignment,
approval, issuing, download, and item-specific activity visibility permissions
are future work. `0027` item-definition activity rows are event-scoped and
visible through the existing event activity feed guarded by
`event.activity.view`; no `item.activity.view` key is added in `0027`.

## Activity Log

New canonical item-definition activity types (added to
`apps/api/src/core/activity/types.ts`):

- `item.created`
- `item.updated`
- `item.archived`
- `item.restored`
- `item.reordered`

Recorded via `core/activity/record.ts` inside the mutation transaction. Match
the existing guestlist activity shape:

- `item.created`: target type `item`, target id = item id, summary = item name,
  no required metadata.
- `item.updated`: target type `item`, target id = item id, summary = item name.
  Metadata must not store raw free-text `name` or `description` values; record
  those as `{ name: { changed: true } }` and
  `{ description: { changed: true } }` when changed. Safe bounded fields use
  `{ field: { from, to } }` for `category`, `applies_to_mode`,
  `assignment_scope`, `quantity_limit_mode`, `color`, and `icon`.
  `quantity_limit` changes use `{ quantity_limit: { from, to } }`, where
  `null` means unlimited. Date-link changes record
  `{ added: [eventDateIds], removed: [eventDateIds] }` at the metadata top
  level (no `changes` wrapper, per operating manual §4). Guestlist target
  changes record `{ guestlists: { added: [guestlistIds], removed:
  [guestlistIds] } }`.
- `item.archived` / `item.restored`: target type `item`, target id = item id,
  summary = item name, no required metadata.
- `item.reordered`: target type `event`, target id = event id, summary =
  `Items reordered`, metadata `{ ordered_ids: [itemIds] }`.

Never include raw URLs, tokens, hashes, file storage keys, future external-code
or voucher values, or generated downloadable artifact details.

## File Handling, If Relevant

- None. Items have no file artifacts at MVP. Icons reference the shared icon set
  by name (string), not by file id.

## Token/Code Handling, If Relevant

- None.

## Validation Rules

- `name`: required, trimmed, 1-80 chars, case-folded unique per event.
- `description`: optional, trimmed, <=500 chars, nullable.
- `category`: must be one of the five enum values.
- `applies_to_mode`: must be `specific_dates` or `not_date_specific`.
- `quantityLimit`: optional/nullable positive integer. `null` means unlimited.
  `0`, negative values, decimals, `NaN`, and non-numeric values are rejected
  with `INVALID_INPUT`. The limit is item-wide for the whole event and is not a
  per-date limit.
- `eventDateIds`: standalone item APIs use IDs only. Missing, invalid,
  duplicate, cross-event, wrong-workspace, or deleted date IDs are rejected with
  `INVALID_INPUT`.
- When `applies_to_mode = specific_dates`: at least one `eventDateId` must be
  provided; every referenced date must belong to the same event as the item.
- When `applies_to_mode = not_date_specific`: `eventDateIds` must be empty or
  undefined; resolver rejects accidental dates with `INVALID_INPUT`.
- `eventDateIndices`: not accepted by standalone Items GraphQL inputs. Reserved
  for `0028` nested create-event setup input and resolved to concrete date IDs
  before calling item repositories.
- `UpdateItemInput`: patch-style. Omitted fields are unchanged. At least one
  update field must be provided. Nullable fields (`description`, `color`,
  `icon`) are cleared with explicit null; empty/whitespace-only strings
  normalize to null for those nullable fields.
- Date scope updates are explicit replacement. If `appliesToMode` is omitted,
  `eventDateIds` must also be omitted and the existing date scope is preserved.
  If `appliesToMode = SPECIFIC_DATES`, `eventDateIds` must be supplied,
  non-empty, unique, and same-event, replacing existing links. If
  `appliesToMode = NOT_DATE_SPECIFIC`, `eventDateIds` must be empty or omitted
  and existing links are cleared.
- `guestlistIds`: optional list of guestlist IDs. On create, omitted or empty
  means all non-deleted guestlists in the event. On update, omitted preserves
  existing targeting; an explicit empty list clears targeting back to all
  non-deleted guestlists; a non-empty list replaces targeting with those
  guestlists only. Duplicates,
  invalid IDs, deleted guestlists, wrong-workspace guestlists, and cross-event
  guestlists are rejected with `INVALID_INPUT`. Archived guestlists may remain
  referenced but are not considered available by future assignment/eligibility
  flows while archived.
- No-op updates after normalization return the current item without row updates
  and without `item.updated` activity.
- `color`: optional, trimmed, nullable. Empty/whitespace-only input normalizes
  to null. Accepted input is `#RGB` or `#RRGGBB`; persist uppercase normalized
  `#RRGGBB` (max 7 chars). Reject all other strings with `INVALID_INPUT`.
- `icon`: optional, trimmed, nullable. Empty/whitespace-only input normalizes to
  null. Accepted pattern is `^[a-z][a-z0-9-]{0,39}$` (max 40 chars). The API
  does not validate against an icon catalog in `0027`; the dashboard should use
  the shared icon set as an allowlist for choices.
- `sort_order`: server-managed; clients send exact ordered item IDs through
  `reorderItems`, not on individual create/update.
- `reorderItems`: `itemIds: [ID!]!` must be non-empty, contain no duplicates,
  belong to the target event, and exactly match the active/non-deleted sibling
  item set. Missing, extra, archived, deleted, or foreign item IDs are rejected
  with `INVALID_INPUT`.
- All uniqueness enforced at the DB constraint + resolver level; never rely on
  client validation.

## State Transitions

- Item definition: `active -> archived` (archive), `archived -> active`
  (restore). Archiving an already archived item or restoring an already active
  item rejects with `INVALID_INPUT` and records no activity. `deleted_at` is an
  administrative soft-delete marker only and is not an MVP product action.
- Create appends a new active item after the current active/non-deleted sibling
  set for the event.
- Archive leaves other active `sort_order` values unchanged and excludes the
  archived item from active reorder inputs.
- Restore appends the item to the end of the active/non-deleted sibling set.
- Reorder requires the submitted ids to exactly match the current
  active/non-deleted sibling set. If the order is unchanged, return the current
  active list without row updates and without `item.reordered` activity.
- Event-date removal fails while the date is referenced by any `item_dates` row,
  including rows for archived or soft-deleted item definitions. This preserves
  the invariant that a `specific_dates` item has at least one valid same-event
  date link and matches the `event_date_id` FK no-action behavior.
- Guestlist removal/hard-delete fails while the guestlist is referenced by any
  `item_guestlists` row, including rows for archived or soft-deleted item
  definitions. Normal guestlist archive/restore does not modify item targeting.

## UI Notes

- Items list mounted under the `0024` shell at
  `events/$eventSlug/settings/items`, using the canonical event UUID from route
  context. The old top-level `$eventSlug/items` route redirects here.
- **Items settings layout**: the page is a split settings surface. The left
  panel is a searchable/filterable list and the right panel is an inline detail
  editor with Details and Rules tabs. `Event.items(filter: { includeArchived:
  true })` loads active and archived definitions once; status filtering and
  search run client-side so the list can always show the active/archived counts
  and usage pill.
- **Items list**: default filter shows active items. Rows show drag handle,
  item icon/color, name, metadata (`category · assignment scope · limit mode`),
  active/archived status, and row actions. The active list includes reorder
  affordances gated by `item.reorder`; archived-filter views are read-only for
  ordering.
- **Item detail panel**: Details edits name, description, category, item color,
  and item icon. Dirty tracking enables Cancel and Save changes; Cancel resets
  to the selected item, Save writes through `updateItem`, Archive writes through
  `archiveItem`, and New item enters create mode with Access/purple/wristband,
  attendee assignment scope, all dates, and unlimited limits.
- **Rules tab**: renders a compact placeholder in `0027`. The stored
  `assignment_scope`, `applies_to_mode`, `quantity_limit_mode`, and
  `quantity_limit` fields are available as metadata, but full rules editing and
  enforcement remain a future slice.
- **Known UI limitation**: the refreshed Details tab does not yet expose date
  selection, guestlist targeting, assignment-scope editing, or numeric limit
  editing. Those fields are persisted and exposed through the API/Create Event
  setup path; full Rules editing remains a later dashboard slice.
- Permission-aware affordances: list/view requires `item.view`; create requires
  `item.create`; edit requires `item.update`; archive requires `item.archive`;
  restore requires `item.restore`; reorder requires `item.reorder`.
- If the event shell is visible but the user lacks `item.view`, the Items child
  route shows an access-denied state rather than an empty list. The nav entry
  may be hidden or disabled as a convenience, but backend authorization remains
  authoritative.
- Archived event -> read-only (shell rule).
- Components under `apps/dashboard/src/modules/items/`; hooks under
  `.../items/api/`; documents under `apps/dashboard/src/graphql/`. Items is
  surfaced as Settings → Items in the event sidebar and is gated by `item.view`.
- Create Event v13 (`0028`) consumes the underlying repository contract
  transactionally; the Items section in Create Event is not part of this spec's
  UI surface.

## Test Plan

- Backend unit (`*.test.ts`): name normalization, category validation, exact
  color and item-icon normalization and rejection cases, applies-to-mode refinement,
  quantity-limit validation, guestlist-targeting validation, update
  patch/date-scope/guestlist-target replacement semantics, duplicate date and
  guestlist rejection, and no-plan gate assertion if helper wiring is
  introduced. `0027` does not own `eventDateIndices -> event_date_id` mapping;
  that mapping belongs to `0028`.
- Backend integration (`*.integration.test.ts`):
  - Create / update / archive / restore with per-event name uniqueness
    (collisions rejected); workspace isolation (same name allowed in different
    events; never cross-workspace).
  - `applies_to_mode = specific_dates` requires at least one valid same-event
    date; `not_date_specific` rejects accidental dates.
  - Missing, invalid, duplicate, cross-event, wrong-workspace, and same-workspace
    wrong-event date refs rejected.
  - `guestlistIds` omitted or empty means all non-deleted guestlists; non-empty
    lists target only those same-event guestlists. Missing, invalid, duplicate,
    deleted, cross-event, wrong-workspace, and same-workspace wrong-event
    guestlist refs are rejected.
  - `quantityLimit` accepts null/unlimited and positive integers; rejects zero,
    negatives, decimals, and non-numeric values.
  - `Event.items(filter:)` returns active items by default and can return
    archived items when requested.
  - Patch update semantics: omitted fields preserve values, explicit null
    clears nullable fields, date scope is replaced only when `appliesToMode` is
    supplied, and no-op updates write no rows/activity.
  - Removing an event date referenced by any item, including archived or
    soft-deleted item definitions with remaining `item_dates` rows, is rejected
    with `INVALID_INPUT`; removing an unreferenced date still follows existing
    event behavior.
  - Date-link diff on update (added vs removed sets recorded in activity
    metadata).
  - Guestlist-target diff on update (added vs removed sets recorded in activity
    metadata).
  - Removing/hard-deleting a guestlist referenced by any item, including
    archived or soft-deleted item definitions with remaining `item_guestlists`
    rows, is rejected; archiving a guestlist preserves item targeting.
  - Reorder updates `sort_order`, requires `item.reorder`, rejects duplicate,
    empty, missing, foreign, archived, or deleted item IDs, and records
    `item.reordered`. Unchanged reorder input performs no write and records no
    activity.
  - Archive/restore invalid transitions reject with `INVALID_INPUT` and record
    no activity.
  - Permission enforcement: `item(id)` and `Event.items` reject without
    `item.view`; each mutation rejects without its required event-scoped key.
  - Archived/deleted event mutations reject because the event is not editable.
  - Ownership chain verified for item -> event -> workspace and event_date ->
    event. Denormalized workspace mismatches are treated as integrity failures,
    not authorization shortcuts.
  - No item plan/entitlement gate is applied: an otherwise authorized
    over-limit workspace can still perform item operations.
  - Activity rows recorded with the required metadata shapes above and no
    secrets or raw free-text values in metadata.
- Dashboard logic-only (`*.test.ts`): pure helpers (applies-to-mode toggle,
  date-selection reducer, guestlist-targeting reducer, quantity-limit helpers,
  sort-items; permission-affordance helper if extracted). No JSX/render tests.
- Manual: create items per category; set unlimited and finite item limits; set
  all-guestlist and selected-guestlist targeting; toggle applies-to; verify
  event-date picker scoping; verify guestlist picker scoping; reorder active
  items; verify reorder permission gating and unchanged reorder behavior;
  archive/restore; archived filter; access-denied route state without
  `item.view`; loading/empty/error states; mutation validation failures and
  cache refresh after mutations; permission-gated affordances; archived-event
  read-only; mobile stacked layout.

## Open Questions / Blockers

None for the clarified product model. Human re-approval of this amended spec is
recorded.

## Rollout/Migration Notes

- New tables + enums via `pnpm db:generate`; additive, no backfill (no existing
  rows). The amended scope includes `item_guestlists` and `items.quantity_limit`.
- New permission keys: extend catalog and `OPERATIONAL_EVENT_PERMISSION_KEYS`;
  assign to seeded event roles exactly as documented above; verify roles seed
  and the roles UI reflect them.
- New activity types: extend the union; verify activity metadata denylist still
  passes (`core/activity/metadata.ts`).
- Run `pnpm codegen` (SDL), `pnpm typecheck`, `pnpm test` +
  `pnpm test:integration` (DB-backed), and `pnpm verify` before shipping.
- Depends on `0024` (event shell + route context). The guestlist-targeting
  portion depends on `0026` guestlist schema/SDL/repositories being available
  before the `item_guestlists` and `targetGuestlists` work proceeds. `0028`
  (Create Event v13) depends on this spec for the item data model and
  create-time repository contract.
