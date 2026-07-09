# 07. Submit/resubmit, approval mode, and partner-actor activity

## Objective

Implement `/external/order/submit` — the order-level signal that validates everything under the
per-order advisory lock, triggers this spec's only two stored transitions (`sent → submitted`,
`changes_requested → submitted`), and applies the approval mode exactly as 0032 defines — plus the
`partner_contact` activity actor and all partner-actor activity strings at order-level attribution.

## Source files & docs

- Spec §Submit / Resubmit Behavior, §State Transitions, §Activity Log (authoritative), D5, D9.
- 0032 task 05 — the stored transition table and approval-mode application rules (§State
  Transitions of spec 0032; this task triggers, never redefines).
- 0032 task 06 — counting helpers + advisory lock; 0032 task 08 — activity registry conventions and
  the internal/portal string split.
- [`packages/database/src/enums/activity.ts`](../../../packages/database/src/enums/activity.ts) —
  TS actor values `["user","system"]` today; the column is text, so adding `partner_contact` is a
  TS-level change, no migration (the issuing enum in
  [`enums/assigned-items.ts`](../../../packages/database/src/enums/assigned-items.ts) already has it).
- Task 02's `portal_last_opened_at` touch (the debounced open event lands here).

## Scope

1. **Submit validation** (under the advisory lock): every attendee row complete (required portal
   fields), allocations within limits per cell, dates valid. Failures return a **structured
   validation summary** with per-row references the `order_submit` block renders (08) — no partial
   transition. Empty submit (zero attendee rows and zero item requests) is rejected with a clear
   message.
2. **Transition + mode application** (exactly 0032's rules): on success set `submitted_at` and
   transition `sent|changes_requested → submitted`; then apply the order's approval mode —
   `manual_review`: rows surface as pending review; `auto_approval`: in one transaction, valid
   within-allocation `pending` rows → `approved` (system actor) and, at zero remaining pending rows,
   the order auto-approves (system actor). **Auto-approval never bypasses allocation or validation —
   an over-allocation or invalid state blocks the submit instead.** Nothing is applied on row
   autosave (D5).
3. **Resubmit:** available from `changes_requested` (and from `sent` after an internal reopen); the
   mode applies again. Between submit and review, further edits require `allow_edits_after_submit`
   (or a reopen) — 02's gates already encode this; submit re-checks.
4. **`partner_contact` actor:** add to the TS activity actor values; `actor_label` = partner name;
   **no contact id** — with a shared key, per-person attribution would be fiction (D9; deliberate MVP
   tradeoff).
5. **Portal-actor activity strings** (registered once, here — the internal strings live in 0032/08):
   - `order.portal_opened` — debounced: at most one event per order per 30-minute window keyed off
     `portal_last_opened_at` (the timestamp itself still updates every open; wired into 02's
     resolve path).
   - `order.submitted` — submit and resubmit.
   - `attendee.submitted` — portal attendee creation (05's path records via this task's registration).
   - `assigned_item.requested` — portal request rows, both scopes; metadata includes `{ scope }`.
   - **Reused with the partner actor:** `attendee.updated`, `attendee.declined`/`attendee.deleted`
     (removal per D10), `assigned_item.removed` (partner removes own pending rows). Status flips
     caused by partner edits (declined → pending; approved → pending after reopen) ride on these with
     `{ status: { from, to } }` metadata.
   - No key, no URLs, no note free-text in metadata (`{ review_note: { changed: true } }`
     convention).

## Out of scope

- Approve/decline/request-changes/reopen/close and every other lifecycle action (internal, 0032/05).
- Redefining approval-mode or transition semantics — 0032's table is the single definition; this task
  triggers two rows of it.
- The submit-bar UI and validation-summary rendering (08).
- Internal-actor activity strings (0032/08).

## Implementation notes

- The whole submit path is one transaction under the per-order advisory lock: validate → transition →
  apply mode → record activity. A failed validation changes nothing.
- The approved order emerging from `auto_approval` is read-only in the portal immediately (02's
  derivation) — the response returns the fresh state so 08 re-renders honestly.
- Partner-actor writes from 05/06 record through the registrations added here; keep recording inside
  the owning handlers' transactions.
- Each string enters the registry exactly once across both folders — coordinate with 0032/08's list
  (no duplicates, no drift).

## Acceptance criteria

- [ ] Submit validates the full order under the lock and returns a structured per-row summary on
      failure, transitioning nothing.
- [ ] `manual_review`: order → `submitted`, rows remain `pending` for internal review.
      `auto_approval`: valid rows → `approved` and order auto-approves at zero pending, all with
      system actor, atomically; over-allocation blocks the submit and approves nothing.
- [ ] Empty submit rejected; resubmit from `changes_requested` works and re-applies the mode; edits
      after submit require `allow_edits_after_submit` or reopen.
- [ ] `partner_contact` exists as a TS actor value (no migration); portal events carry
      `actor_label` = partner name and no contact id.
- [ ] `order.portal_opened` fires at most once per 30-minute window while the timestamp updates every
      open; the other strings record with the specified metadata shapes.
- [ ] No activity metadata from any portal path contains the key, a URL, or note text.

## Tests

- **Integration:** manual-review and auto-approval submit loops (incl. auto-approve at zero pending
  and blocked-submit on over-allocation); resubmit after changes-requested; empty-submit rejection;
  debounce behavior (two opens in the window → one event, timestamp updated twice); activity rows
  carry partner actor + label and clean metadata; the order never reads `approved` with pending rows.
- **Unit:** validation-summary builder; debounce-window predicate.

## Dependencies & order

- **Depends on:** 03, 05, 06 (rows to validate); 0032 tasks 05 (transition table) and 08 (registry
  conventions). **Blocks:** 08, 09, 10.

## Safety checks

- Only these two stored transitions are reachable from the portal; every other transition attempt is
  an internal-auth surface this module cannot reach.
- System-actor attribution for auto-approval decisions (they are rule outcomes, not partner acts).
- Activity metadata passes the denylist (0032/08); the shared-key attribution limit is recorded
  behavior, not a gap to "fix" with invented identity.
