# 13. Order remarks

## Objective

Internal team remarks on an order — the `attendee_remarks` pattern applied to orders (spec Revision
B): `order_remarks` table, create/update/delete mutations returning the updated `Order`, the
`order.remarks.manage` permission, and activity strings. Backend + SDL only; the Remarks tab UI is 14.

## Source files & docs

- Spec §Revision B, §Data Model Changes (`order_remarks`), §Permissions (13-key list), §Activity Log
  (remark strings).
- [`packages/database/src/schema/attendee-remarks.ts`](../../../packages/database/src/schema/attendee-remarks.ts)
  and [`packages/database/src/repositories/attendee-remarks.repo.ts`](../../../packages/database/src/repositories/attendee-remarks.repo.ts) — mirror column-for-column against `order_id`.
- The attendee remark mutations + `attendee.remarks.manage` gating — the resolver/permission pattern
  to mirror (mutations return the updated parent for cache-friendly refetch).
- [`packages/auth/src/permissions/permissions.constants.ts`](../../../packages/auth/src/permissions/permissions.constants.ts) — `PERMISSION_CATALOG` `orders` category.

## Scope

1. **`order_remarks`** (`packages/database/src/schema/order-remarks.ts`): `id`, `workspace_id`,
   `event_id`, `order_id` fk → orders (`cascade`), `body` text (length-capped like attendee remark
   bodies), `created_by_user_id` + creator-title snapshot (exact attendee columns), `updated_by_user_id`,
   `deleted_at`, timestamps. Repo + factory registration. Additive migration.
2. **Mutations** in the orders module: `create-order-remark.ts`, `update-order-remark.ts`,
   `delete-order-remark.ts` (soft delete) — each returns the updated `Order`; authorization sequence
   identical to the other order resolvers; gated `order.remarks.manage`; **allowed on any non-deleted
   order regardless of status** (remarks are internal notes, not lifecycle actions — closed orders
   stay remark-able, matching "internal read-only except admin corrections" being about order data,
   not team discussion; verify against the attendee archived-event behavior and follow it).
3. **Permission**: add `order.remarks.manage` to the catalog (`orders` category),
   `OPERATIONAL_EVENT_PERMISSION_KEYS`, seeded grants (Owner/Admin, Event Manager, Event Guestlist
   Manager — mirrors its attendee remark grant), and the dashboard role-editor allowlist. Reading
   remarks rides on `order.view`.
4. **Activity**: `order.remark_added` / `order.remark_updated` / `order.remark_deleted` in the
   registry, recorded in the mutation transactions, target type `order`; **body never in metadata**
   (mirror the attendee remark metadata shape).
5. **SDL + codegen**: `OrderRemark` (id, body, author + title snapshot, timestamps, edited flag
   source), `Order.remarks` (DataLoader, soft-deleted excluded, newest-first like attendee remarks).

## Out of scope

- Remarks tab / composer / cards UI and the sidebar remarks count (14).
- Portal visibility — remarks are internal-only, never in any 0033 payload.
- Pinning, threading, mentions (attendee remarks have none either).

## Implementation notes

- Mirror, don't generalize: a shared polymorphic remarks table would touch the shipped attendee
  surface for zero product gain. Two thin tables, one pattern.
- If archived-event rules block attendee remark writes (`assertEventEditable`), apply the same to
  order remarks — parity beats a local exception.

## Acceptance criteria

- [ ] Table mirrors `attendee_remarks` (against `order_id`); additive migration; `pnpm db:check`
      clean.
- [ ] Three mutations enforce the full authorization sequence + `order.remarks.manage`; soft delete
      hides but preserves; each returns the updated `Order`.
- [ ] Permission seeded per the spec grants; role editor lists it; Viewer/Check-in Staff can read
      (via `order.view`) but not write.
- [ ] Activity strings recorded once each with no body text in metadata.
- [ ] `Order.remarks` resolves newest-first, excludes soft-deleted, no N+1.

## Tests

- **Integration:** add/edit/delete loop incl. author/title snapshot + edited flag; permission matrix
  per seeded role; workspace isolation; soft-delete exclusion; activity rows carry no body; behavior
  on closed order + archived event matches the attendee precedent.
- **Unit:** input schema (body cap, trimming).

## Dependencies & order

- **Depends on:** shipped 02/05. **Blocks:** 14. Parallel with 11/12 (own lane: new table + new
  mutation files).

## Safety checks

- Remark bodies are internal user text: never in activity metadata, exports, logs, or any portal
  payload.
- Backend permission check on every resolver; ownership chain (remark → order → event → workspace)
  resolved server-side.
