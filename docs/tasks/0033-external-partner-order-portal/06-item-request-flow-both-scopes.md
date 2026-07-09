# 06. Item request flow, both scopes

## Objective

Implement `/external/order/item-request/set`: reconcile the partner's requested quantity per
allocation cell `(item, event_date?, scope)` for **both request scopes** — per-person
(attendee-scoped) and company/order-level — creating/removing the partner's `pending` unit rows only,
under the per-order advisory lock, with allocation enforced server-side per cell.

## Source files & docs

- Spec §Item / Service Request Behavior (authoritative), D5; §Validation Rules.
- 0032 task 03 — the `assigned_items` extension (three row shapes; `scope='order'` rows carry no
  attendee).
- 0032 task 06 — per-cell counting helpers (pending + approved vs `limit`) and the shared per-order
  advisory lock.
- Task 03's transport shell; task 05's attendee rows (attendee-scoped requests reference them).

## Scope

1. **Reconcile semantics:** input `{ key, itemId, eventDateId?, scope, attendeeId?, quantity }` sets
   the caller's unit-row count for that cell to `quantity` by creating or removing **`pending` rows
   only**. Approved, declined, and revoked rows are never touched by quantity edits —
   declined/revoked reactivation is an internal review action (0032/06), never a portal one.
2. **Scope shapes:** `scope='attendee'` requires an `attendeeId` belonging to the order (the cell is
   per attendee per item/date); `scope='order'` forbids one (rows carry `order_id`, null attendee).
   Creation is always `pending` in the portal path — the internal permission-aware default of
   `approved` never applies to portal writes.
3. **Allocation enforcement per cell, under the lock:** pending + approved rows vs the allocation's
   `limit`, using 0032/06's counters inside the advisory lock. Requests above allocation are blocked
   — never queued, never silently approved. A cell without an allocation row for that
   `(item, date?, scope)` is not requestable.
4. **Date validity:** attendee-scoped requests must fit the attendee's selected dates **and** the
   item's date scope; order-scoped date-bound cells must reference the order's event dates.
5. **Row-level constraints:** requests only against the order's own allocations/attendees; editable
   only while the portal is editable (02's gates — lifecycle and deadline both).

## Out of scope

- Allocation configuration, limits, and counting-rule definitions (0032 tasks 02/06 — consumed).
- Review decisions on request rows and reviewer notes (0032/06; the portal displays status + current
  note via 04).
- Submit-time full-order validation (07).
- Free-text or "other" request channels — deliberately absent; where a partner needs something not
  allocated, the portal's answer is the organizer's contact route in template content (0032/07), not
  a text field.

## Implementation notes

- Reconcile-to-quantity (not add/remove deltas) keeps the endpoint idempotent for flaky mobile
  connections — repeating the same call converges.
- Removing pending rows a partner no longer wants frees capacity immediately (counting rule);
  declined rows already free capacity and stay visible with their note.
- Exhausted-allocation UX (disabled inputs, remaining counters) is 08's job off 04's counters; the
  server blocks regardless.
- Keep the handler transactional: resolve scope → lock order → validate cell → count → diff → write.

## Acceptance criteria

- [ ] Setting a quantity creates/removes only the caller's `pending` rows for exactly that cell;
      approved/declined/revoked rows in the cell are unchanged, and the reachable quantity floor is
      the count of those non-pending rows.
- [ ] `scope='order'` rows persist with null attendee + `order_id`; `scope='attendee'` rows require
      an own-order attendee; shape violations reject.
- [ ] Over-allocation blocked per cell (pending + approved vs limit) including under concurrent
      requests (advisory lock — no overshoot).
- [ ] Unallocated cells reject; scope mismatches with the allocation's scope reject.
- [ ] Date-validity enforced for both scopes; portal read-only states (lifecycle or deadline) reject
      writes.
- [ ] Portal-created rows are always `pending`.

## Tests

- **Integration:** reconcile up/down against mixed-status cells (pending removed, approved/declined
  untouched); attendee-scoped and order-scoped counters independent for the same item; concurrency —
  parallel `set` calls on one cell never exceed the limit; unallocated/mismatched-scope/date-invalid
  rejections; own-order isolation; read-only rejections.
- **Unit:** reconcile diff helper (target quantity → creates/removes given existing rows by status).

## Dependencies & order

- **Depends on:** 03 (transport); 0032 tasks 03 (row shapes) and 06 (counting + lock). **Blocks:** 07
  (submit validates allocations), 08.

## Safety checks

- The advisory lock is mandatory around count-then-write — the rate limit is not a concurrency
  control.
- No portal path may create a non-`pending` row or resurrect a declined/revoked one.
- Every read/write scoped by the resolved `orderId`; allocation cells resolved through the order's
  own allocation rows only.
