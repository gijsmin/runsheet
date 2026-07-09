# 02. Data model, enums, and repositories

## Objective

Create the order data model: three enums and four tables — `orders`, `order_contacts`,
`order_guestlist_access`, `order_item_allocations` — with the per-event `ORD-N` display-number
allocator, allocation scope, and the repository layer (factory + data-access only). Additive
migration; nothing existing is rewritten.

## Source files & docs

- Spec §Data Model Changes (authoritative column-by-column definition), §Validation Rules (checks the
  model must support), §Goals.
- [`packages/database/src/schema/custom-fields.ts`](../../../packages/database/src/schema/custom-fields.ts)
  and [`packages/database/src/repositories/custom-fields.repo.ts`](../../../packages/database/src/repositories/custom-fields.repo.ts)
  / [`event-dates.repo.ts`](../../../packages/database/src/repositories/event-dates.repo.ts) — the
  advisory-lock per-event `display_number` allocator precedents for `nextDisplayNumberForEvent`.
- [`packages/database/src/enums/items.ts`](../../../packages/database/src/enums/items.ts) —
  `assignment_scope` values (`attendees | orders | attendees_and_orders | operational`) the
  scope-compatibility rule reads.
- [`docs/ai/CONVENTIONS.md`](../../ai/CONVENTIONS.md) — display IDs (`ORD-${display_number}` rendered,
  never stored), `deleted_at`, `workspace_id` denormalization.

## Scope

1. **Enums** in new `packages/database/src/enums/orders.ts`, re-exported from `enums/index.ts`:
   `order_status` (`draft, sent, submitted, changes_requested, approved, declined, closed`),
   `order_approval_mode` (`auto_approval, manual_review`), `item_request_scope` (`attendee, order`).
2. **`orders`** (`packages/database/src/schema/orders.ts`): `id` uuid pk; `workspace_id`
   (denormalized); `event_id` fk → events (`cascade`, ownership source); `partner_id` fk → partners
   (`restrict`); `display_number` int (per-event, server-allocated); `status` default `draft`;
   `approval_mode` default `manual_review`; `deadline_at` timestamptz null; `max_attendees` int null
   (CHECK `> 0`); `allow_edits_after_submit` bool default false; `instructions` text null
   (length-capped); `portal_template_id` uuid null fk → templates (`restrict`); `access_key`
   varchar(24) null with **partial unique index where not null**; `portal_active` bool default false;
   `portal_last_opened_at` null; `submitted_at`/`approved_at`/`declined_at`/`closed_at` null;
   `changes_requested_message` text null; `created_by_user_id`/`updated_by_user_id`; `created_at`,
   `updated_at`, `deleted_at`. Unique `(event_id, display_number)`; index
   `(event_id, status, deleted_at)`; index `(partner_id)`.
3. **`order_contacts`** (`order-contacts.ts`): ids + `order_id` (`cascade`), `partner_contact_id` fk →
   partner_contacts (`restrict`), `recipient_name`/`recipient_email` snapshots, `is_primary`,
   `invite_sent_at` null, timestamps. Unique `(order_id, partner_contact_id)`.
4. **`order_guestlist_access`** (`order-guestlist-access.ts`): ids + `order_id` (`cascade`),
   `guestlist_id` fk → guestlists (`restrict`), timestamps. Unique `(order_id, guestlist_id)`.
5. **`order_item_allocations`** (`order-item-allocations.ts`): ids + `order_id` (`cascade`), `item_id`
   fk → items (`restrict`), `event_date_id` null fk → event_dates (`restrict`), `scope`
   `item_request_scope` not null, `limit` int (CHECK `>= 0`), timestamps. **Two partial unique
   indexes** across the nullable date: `(order_id, item_id, scope) WHERE event_date_id IS NULL` and
   `(order_id, item_id, event_date_id, scope) WHERE event_date_id IS NOT NULL`. No approval-mode
   column (one mode per order, spec D8).
6. **Repositories** (`packages/database/src/repositories/`): `orders.repo.ts` (incl. advisory-lock
   `nextDisplayNumberForEvent`, `findByAccessKey` for the 0033 lookup, allocation/pending-count read
   helpers), `order-contacts.repo.ts`, `order-guestlist-access.repo.ts`,
   `order-item-allocations.repo.ts`. Register in the repo factory; re-export schema from
   `schema/index.ts`.
7. **Migration** via `pnpm db:generate` — additive only.

## Out of scope

- `assigned_items` / `attendees` extensions (task 03).
- Input validation, permission keys, plan limits (task 04); all API behavior (task 05).
- Scope/catalog compatibility **enforcement** (`scope='attendee'` requires `items.assignment_scope ∈
  {attendees, attendees_and_orders}`; `scope='order'` requires `∈ {orders, attendees_and_orders}`;
  `operational` never order-allocatable) — a **cross-table rule, so app-level**: validated at the
  allocation write path (04/05), asserted in tests (10). This task only ships the `scope` column it
  reads.

## Implementation notes

- `display_number` is allocated server-side under the same advisory-lock pattern as
  `custom-fields.repo.ts` / `event-dates.repo.ts`; `ORD-${display_number}` is rendered at read time
  and **never stored** (CONVENTIONS §Display IDs).
- `access_key` stores the raw 24-char alphanumeric key **directly** (0037 stored-key model, spec D2).
  Do not widen the column, do not hash, do not add any expiry column — access is gated by
  `portal_active`, `closed`, and the deadline. Repository helpers must never select `access_key` into
  general-purpose list/read shapes; only `findByAccessKey` (0033 resolution) and the send/regenerate/
  reveal paths (05) touch it.
- `workspace_id` is denormalized on all four tables per CONVENTIONS; the parent chain stays the
  ownership source.
- An item allocated to the same order in both scopes is two allocation rows — the partial unique
  indexes allow exactly that.

## Acceptance criteria

- [ ] Three enums exist and are re-exported; values match the spec exactly (seven statuses, two
      modes, two scopes).
- [ ] Four tables match spec §Data Model column-for-column, with the listed FKs/on-delete behavior,
      CHECKs (`max_attendees > 0`, `limit >= 0`), unique constraints, partial unique indexes
      (`access_key`; the two allocation slots), and secondary indexes.
- [ ] `nextDisplayNumberForEvent` allocates gapless-enough per-event numbers under concurrency
      (advisory lock; unique `(event_id, display_number)` as the backstop).
- [ ] Repositories registered in the factory; schema re-exported; `pnpm db:generate` produces an
      additive migration; `pnpm db:check` clean.
- [ ] No repository read helper exposes `access_key` outside the dedicated lookup/credential paths.

## Tests

- **Unit:** `ORD-` render formatter (rendered, not stored); repo helper shapes exclude `access_key`.
- **Integration (`*.integration.test.ts`):** concurrent `nextDisplayNumberForEvent` calls produce no
  duplicates; partial unique indexes accept the dated + undated allocation rows and reject duplicate
  slots; CHECK constraints reject `max_attendees <= 0` and negative limits; cascade/restrict behavior
  (deleting an event cascades orders; a partner with orders is restricted).

## Dependencies & order

- **Depends on:** 01 (spec ratified). **Blocks:** 03, 04, 05 (and transitively everything else).

## Safety checks

- Migration is additive; never hand-edit `migrations/**`.
- Workspace isolation: every repo read/write filters by `workspace_id`/parent chain.
- The stored key is a bearer secret from birth: no logging of row contents in repo code, no
  `access_key` in default select shapes.
