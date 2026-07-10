# 11. Order identity and editing extensions (name, partner, primary contact, manual attendees)

## Objective

Backend for the Revision B editing surface: `orders.name`, draft-only partner change, a
primary-contact designation in the update input, and internal manual attach/remove of attendees on an
order — so the Overview tab can be a real inline-edited management surface (14) instead of a
read-only card plus a separate form.

## Source files & docs

- Spec §Revision B, §Data Model Changes (`orders.name`, partner draft-only, attendees paragraph),
  §API or Handler Changes (Revision B surfaces), §Validation Rules (Revision B bullets).
- [`packages/database/src/schema/orders.ts`](../../../packages/database/src/schema/orders.ts) — shipped
  table this task extends.
- [`packages/validation/src/orders/schemas.ts`](../../../packages/validation/src/orders/schemas.ts) —
  `updateOrderInputSchema` (currently: approvalMode, deadlineAt, maxAttendees, allowEditsAfterSubmit,
  instructions, portalTemplateId, guestlistIds, allocations, partnerContactIds).
- [`apps/api/src/modules/orders/mutations/update-order.ts`](../../../apps/api/src/modules/orders/mutations/update-order.ts) — shipped resolver to extend.
- The attendees module create/delete mutations — manual attach rides on `create-attendee`; removal is
  the existing attendee soft delete.
- `order_contacts.is_primary` already exists in schema (spec §Data Model) — this task makes it
  settable.

## Scope

1. **`orders.name`**: nullable text, length-capped (match the attendee-name cap), trimmed. Additive
   migration via `pnpm db:generate`. Projected as `Order.name`; list/header display falls back to the
   partner name when null (fallback is presentation-side — do not store a computed name).
2. **Update input extensions** (`updateOrderInputSchema` + `update-order.ts`):
   - `name` — editable in any non-`closed` status; delta recorded on `order.updated`.
   - `partnerId` — **accepted only while `status='draft'`**, else `INVALID_INPUT` with a product-facing
     reason. Validates active, non-deleted, same-workspace partner; on change the contact selection is
     cleared (contacts belong to the partner). Recorded as `{ partner_id: { from, to } }`.
   - Primary designation — replace bare `partnerContactIds[]` with a shape that carries exactly one
     primary (e.g. `primaryContactId` alongside the ids, or per-entry `isPrimary`); persists to
     `order_contacts.is_primary`; validated: primary ∈ selected ids, all ids belong to the order's
     partner.
3. **Manual attendee attach**: the attendees-module create path accepts optional `orderId`.
   Validations (repo-level guard from task 03 reused): same event/workspace as the order; the target
   guestlist ∈ the order's `order_guestlist_access`; `max_attendees` counting rule (pending +
   approved live rows); rejected when the order is `closed`. Internally created rows keep their
   internal `source` (never `order_portal`). Requires the caller's existing `attendee.create` +
   `order.view`.
4. **Manual remove**: no new mutation — verify the existing attendee soft delete frees cap and
   allocation capacity for the order (counting rule already excludes soft-deleted rows) and add the
   integration assertion.
5. **SDL + codegen**: `Order.name`, `OrderContact.isPrimary`, updated inputs; `pnpm codegen`.

## Out of scope

- All dashboard UI (14).
- Order custom fields (12), remarks (13).
- Any lifecycle/status change — the transition table is untouched.
- Portal-side behavior (0033) — the portal never sees `name` unless 0033 chooses to render it.

## Implementation notes

- Partner change is deliberately draft-only: after send the access key, snapshots, and submitted rows
  all bind to the partner; re-pointing a sent order is a new order.
- Clearing contacts on partner change happens in the same transaction as the partner update — never
  leave contacts of a foreign partner attached.
- `name` is organizer-facing only; `ORD-N` remains the identity/display code everywhere
  (CONVENTIONS §Display IDs).

## Acceptance criteria

- [ ] `orders.name` exists, additive migration clean (`pnpm db:generate` + `pnpm db:check`).
- [ ] `update-order` accepts name in every non-closed status; rejects partner change unless draft;
      partner change clears contacts transactionally; primary designation persists and is unique per
      order.
- [ ] Manual attach validates guestlist-in-access, cap, same event/workspace, non-closed; attach and
      remove both reflect in `max_attendees` counting and pending counters.
- [ ] `Order.name` + `OrderContact.isPrimary` projected; no `access_key` exposure anywhere new.
- [ ] Activity deltas recorded (`name`, `partner_id` from/to; no free text beyond the name values).

## Tests

- **Integration:** name edit per status matrix (closed rejects); partner change draft-only matrix +
  contact-clear assertion; primary-contact validation (foreign contact, two primaries, primary not in
  selection all reject); manual attach validation matrix (foreign guestlist, cap exceeded, closed
  order, cross-event order all reject); remove frees capacity.
- **Unit:** updated Zod schema accept/reject cases.

## Dependencies & order

- **Depends on:** shipped 02–06. **Blocks:** 14. Parallel with 12/13 (separate lanes: orders
  module/attendees module vs new tables).

## Safety checks

- Backend permission checks unchanged (`order.update`; attach additionally `attendee.create`).
- Partner/contact ownership chain validated server-side before any write.
- No new read path exposes `access_key`; `name` never enters key-bearing surfaces.
