# 05. Attendee entry, edit, and remove flow

## Objective

Implement the partner attendee endpoints — create, update, remove — enforcing the order's rules
server-side: allowed guestlists, portal-editable fields only, 0036 date rules, `max_attendees`
counting, D6 row editability (declined → pending with note clear; approved only after reopen), and
D10 delete-or-decline removal. Every save persists immediately — partial work is first-class.

## Source files & docs

- Spec §Attendee Add / Edit / Remove Behavior (authoritative), D5, D6, D10; §Validation Rules.
- 0032 task 03 — `attendees.order_id`, `review_note`, the same-workspace/event guard,
  `source = 'order_portal'`.
- 0032 task 06 — the note-clear-on-edit helper and the `max_attendees` counting rule
  (pending + approved count; declined/soft-deleted free capacity).
- 0026 custom-field type validators; 0036 date rules (zero-date events: none; single-date:
  auto-assigned and hidden; multi-date: at least one, from the event's dates only).
- Task 03's transport shells these handlers plug into.

## Scope

1. **Create** (`/external/order/attendee/create`): guestlist must be in the order's allowed set;
   `name` required; email optional — no core email-required setting exists; a required custom field
   of type `email` is the mechanism to force it (0032 spec OQ default); event dates per the 0036
   rules; portal-editable custom fields validated by type; fields outside the portal-editable set
   rejected. Row created with `source = 'order_portal'`, `order_id` set, status `pending`, within
   `max_attendees`. Supports the repeated-entry flow (each save persists; "save & add another" is
   UI, 08).
2. **Update** (`/attendee/update`): allowed while the portal is editable (02's derived gates) **and**
   the row is editable — `pending` always; `declined` always (edit returns it to `pending` and
   **clears the current review note** via 0032/06's helper); `approved` only after the organizer
   reopens (edit flips it to `pending`; the response carries the re-review signal the UI surfaces).
   Only portal-editable fields accepted; item date references must stay within the attendee's
   selected dates (revalidated when dates change).
3. **Remove** (`/attendee/remove`): per D10 — soft-delete when the attendee has no meaningful
   history, otherwise the removal becomes a decline. Own-order rows only; only while editing is
   allowed. Removal frees attendee capacity.
4. **Own-order enforcement everywhere:** every handler resolves the row through the portal scope
   (`orderId` filter); a row id from another order is indistinguishable from not-found.

## Out of scope

- Item-request rows (06) and submit-time full-order validation (07 — this task validates per-row on
  save).
- Any status transition beyond the partner-edit effects defined here (review decisions are internal,
  0032/06).
- CSV import (future by spec); the entry UI itself (08).

## Implementation notes

- Nothing is approved by saving: portal creation is always `pending`; while the order is `sent`,
  rows read "not submitted yet" (a presentation state over `pending` — no draft layer, no extra
  status).
- The deadline gate applies to all three endpoints (02's derivation) — a past deadline blocks even
  edits to declined rows.
- Guestlist picker data (allowed set, portal-editable definitions) comes from the view model (04);
  the server re-validates regardless of what the client sends.
- "Meaningful history" for D10 follows the attendee-domain rule the internal delete path uses — reuse
  its predicate rather than inventing a portal-specific one.

## Acceptance criteria

- [ ] Create rejects: guestlist outside the allowed set; missing name; fields outside the
      portal-editable set; invalid custom-field values; date-rule violations (multi-date with zero
      dates; dates not in the event's set); cap reached (counting pending + approved).
- [ ] Created rows carry `source='order_portal'`, `order_id`, status `pending`.
- [ ] Update honors row editability exactly: declined → pending + note cleared; approved rejected
      before reopen, flips to pending after; `submitted` orders editable only with
      `allow_edits_after_submit`.
- [ ] Remove deletes or declines per history; frees capacity; never touches rows outside the order.
- [ ] All writes rejected when the deadline has passed or the portal is otherwise read-only —
      regardless of client-supplied editability.
- [ ] Item date references are revalidated when an attendee's dates change.

## Tests

- **Integration:** the full create-rejection matrix; cap enforcement at the boundary (declined rows
  free a slot); D6 edit loop (decline with note → portal edit → pending + note cleared); approved-row
  edit before/after reopen; remove-vs-decline by history; own-order isolation (foreign row id →
  not-found-shaped failure); deadline-passed blocks all three endpoints.
- **Unit:** field-filtering (portal-editable subset), date-rule cases per event shape.

## Dependencies & order

- **Depends on:** 03 (transport); 0032 tasks 03 (columns/guard) and 06 (note-clear + counting
  helpers). **Blocks:** 07 (submit validates these rows), 08.

## Safety checks

- Server-side enforcement only; client editability flags are never trusted.
- Only portal-editable fields cross the boundary in either direction (writes here; reads in 04) —
  internal-only fields never serialize and never accept writes.
- Every write is scoped by the resolved `orderId`; workspace/event integrity via 0032/03's guard.
