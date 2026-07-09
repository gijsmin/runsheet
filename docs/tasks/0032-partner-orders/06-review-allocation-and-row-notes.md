# 06. Review, allocation counting, and row notes

## Objective

Extend the **shipped** attendee/assigned-item review machinery for orders — reviewer notes on
decline, order-scoped rows, order-filtered wrappers — and build the allocation-counting helpers and
per-order advisory lock shared with 0033's submit path. Spec D12 is binding: **reuse, never a
parallel review implementation.**

## Source files & docs

- Spec D5/D6/D12, §API or Handler Changes (Review), §Validation Rules (counting rule, approve gate),
  §State Transitions (child-row transitions).
- [`apps/api/src/modules/attendees/helpers/assigned-item-transitions.ts`](../../../apps/api/src/modules/attendees/helpers/assigned-item-transitions.ts) — the shipped transition rules (`pending → approved|declined`, `approved → revoked`, `revoked → pending|approved`, `declined → approved`, reactivation preserving row identity).
- [`apps/api/src/modules/attendees/helpers/assigned-item-status.ts`](../../../apps/api/src/modules/attendees/helpers/assigned-item-status.ts) — `applyAssignedItemsStatus` batch orchestration gated by `item.approve`.
- Task 03's repo extensions (scoped rows, per-cell counting shapes).

## Scope

1. **Reviewer notes (D6):** extend the decline paths (attendee rows and item rows, both scopes) to
   accept an optional `reviewNote`, stored on the row (`review_note` from 03). Editing/correcting a
   declined row returns it to `pending` and **clears the current note** — history stays in activity.
   Expose the note-clear rule as a helper the portal edit path (0033 task 05) reuses; the internal
   restore/reactivation paths apply the same rule.
2. **Order-scoped row handling:** `applyAssignedItemsStatus` and the transition helpers accept
   `scope='order'` rows — they skip attendee-date checks (no attendee) and **reject issue actions**
   (fulfillment is future). All other transitions behave identically to attendee-scoped rows.
3. **Order-filtered review wrappers:** thin order-scoped entry points over the existing attendee
   approve/decline mutations and `applyAssignedItemsStatus`, feeding the two labeled queues 05
   exposes (per-person items; order-level requests). Complete `request-order-changes`' per-row
   decline+note delegation (05 stubs it until this lands). Permission gates unchanged:
   `attendee.approve`/`attendee.decline` for attendee rows, `item.approve` for item rows.
4. **Allocation counting** (`helpers/allocation.ts`): per-cell `(item_id, event_date_id?, scope)`
   counters — `limit`, requested, pending, approved, remaining. **Counting rule:** live rows with
   status `pending` or `approved` count; `declined`, `revoked`, and soft-deleted rows free capacity.
   Same rule for `max_attendees` (attendee rows). Powers 05's counters, the reduce-below-usage guard,
   and 0033's write-time enforcement.
5. **Per-order advisory lock:** one helper (keyed on order id) taken by allocation-affecting review
   actions here and by 0033's item-request reconcile + submit paths, so counting stays correct under
   concurrency.

## Out of scope

- New review UI (09 reuses the shipped review bar/components) and new permission keys (04: none for
  child review).
- The portal write endpoints themselves (0033 tasks 05/06/07 — they consume these helpers).
- Reactivation semantics changes — the shipped reactivation flow (incl. reactivating
  declined/revoked rows when a quantity increases, preserving row identity/credential continuity)
  stays as-is for internal review; portal quantity edits never reactivate (0033 rule).

## Implementation notes

- Declining an order-scoped row is an approval decision only — nothing is scheduled, delivered, or
  issued (approval ≠ fulfillment).
- The note is the **current** note, not an audit trail: activity (08) records
  `{ review_note: { changed: true } }`, never the text.
- Keep the helpers repo-backed and transaction-composable — 0033 calls them inside its own
  transactions under the same advisory lock.

## Acceptance criteria

- [ ] Decline (attendee row / item row, both scopes) accepts and stores an optional note; the note
      renders beside the row status (surface: 09 internal, 0033 portal).
- [ ] A declined row returning to `pending` (internal correction or portal edit) clears the current
      note; prior notes remain reconstructable from activity only.
- [ ] `scope='order'` rows pass through the standard transitions, skip attendee-date checks, and
      reject issue actions with a product-facing error.
- [ ] The two queues resolve strictly by order and scope; no cross-order leakage.
- [ ] Counters implement the counting rule exactly (pending + approved count; declined/revoked/
      deleted free capacity) per cell and for `max_attendees`.
- [ ] Concurrent allocation-affecting actions serialize on the per-order advisory lock; counts never
      overshoot a limit.

## Tests

- **Integration:** decline-with-note → edit → back-to-pending-with-note-cleared loop; order-scoped
  row transition matrix incl. issue-action rejection; counting under mixed statuses; reduce-below-
  usage guard; concurrent approve/decline + reconcile races under the lock (no over-allocation);
  permission checks per child action; workspace isolation.
- **Unit:** counter math per scope/date cell; note-clear helper; transition-table cases for
  `scope='order'`.

## Dependencies & order

- **Depends on:** 03 (columns/repo shapes), 05 (module + wrappers' mount points). **Blocks:** 09;
  0033 tasks 05/06/07.

## Safety checks

- All child mutations remain gated by the existing keys; no new bypass path around
  `applyAssignedItemsStatus`.
- Note text never enters activity metadata, exports, or logs.
- The advisory-lock helper is the single serialization point for allocation writes — internal and
  portal paths must both use it (asserted in 10 / 0033 task 10).
