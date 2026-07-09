# 08. Emails, activity, and audit safety

## Objective

Register the two fixed transactional order emails and wire them into send/request-changes (plus
resend-invite), and record the full internal-actor activity set with redaction-safe metadata — the
access key never appears in any email log surface, activity metadata, summary, or export.

## Source files & docs

- Spec §Emails, §Activity Log, D7 (fixed transactional emails), §Token/Code Handling.
- `packages/email/` (`@runsheet/email`) — the registration pattern: input schema in `schemas.ts`
  union → definition in `definitions.ts` → component in `templates/*.tsx` → `registry.ts`; the
  `event` namespace already exists.
- [`apps/api/src/modules/email/outbox/enqueue.ts`](../../../apps/api/src/modules/email/outbox/enqueue.ts) — in-transaction enqueue; outbox body encryption/purge applies via `containsTokenUrl: true`.
- [`apps/api/src/core/activity/types.ts`](../../../apps/api/src/core/activity/types.ts) — activity
  registry; [`apps/api/src/core/activity/metadata.ts`](../../../apps/api/src/core/activity/metadata.ts) — metadata denylist; [`record.ts`](../../../apps/api/src/core/activity/record.ts).
- [`docs/domains/activity.md`](../../domains/activity.md) — most order strings are already reserved
  there; deltas noted below.

## Scope

1. **`event.order_invite.v1`** — to each selected order contact with an email: event name, partner
   name, `ORD-N`, deadline, organizer `instructions`, portal link (`/o/{key}`).
   **`containsTokenUrl: true`** (the body carries the bearer key → outbox body encryption + purge).
   Enqueued **inside** the send transaction (05). **Resend** action for later-added contacts, gated
   `order.portal.manage`, snapshots + stamps `invite_sent_at`, records `order.invite_sent`.
2. **`event.order_changes_requested.v1`** — to the same recipients on request-changes: the message,
   count of rows needing fixes, portal link. Same `containsTokenUrl` handling.
3. **Internal-actor activity strings** (registry + recorded in the owning mutations' transactions,
   target type `order`): `order.created`, `order.updated`, `order.deleted`, `order.invite_sent`,
   `order.access_key_regenerated` (supersedes the reserved `order.portal_token_rotated` string —
   registry uses the new name), `order.portal_revoked`, `order.portal_link_copied` (new),
   `order.approved`, `order.declined`, `order.changes_requested`, `order.reopened`, `order.closed`,
   `order.deadline_changed`, `order.approval_mode_changed`, `order.attendee_allocation_changed`,
   `order.item_allocation_changed`. **Not recorded:** lock/portal-reopen strings from the old
   reserved list (no stored lock; reopen is one action → `order.reopened`).
4. **Child-review strings reused:** the already-registered `attendee.approved`/`attendee.declined`
   and `assigned_item.approved`/`assigned_item.declined`/`assigned_item.revoked` gain order id +
   scope in their metadata where present. Each string enters the registry exactly once — the
   portal-actor strings (`order.portal_opened`, `order.submitted`, `attendee.submitted`,
   `assigned_item.requested`) are **owned and registered by 0033 task 07**, not here.
5. **Metadata conventions:** `{ field: { from, to } }` deltas; allocation changes as
   `{ added, removed, changed }` id/limit/scope lists; review notes as
   `{ review_note: { changed: true } }` — never free text.
6. **Denylist verification:** confirm `metadata.ts` rejects `access_key`/`key` field patterns; extend
   if not covered. The key — and any URL containing it — never appears in metadata, summaries,
   exports, or log lines from these paths.

## Out of scope

- Rendering user-authored `order_email` templates (named follow-up spec).
- Approved/declined partner notice emails and deadline reminder emails (future by spec).
- Partner-actor activity strings and the `partner_contact` actor value (0033 task 07).
- Dashboard activity feed UI (09 reuses the existing feed with `order.activity.view`).

## Implementation notes

- Both templates are **fixed react-email transactional templates** — deliberately not the template
  system (D7); do not route them through `order_page`/renderer machinery.
- Enqueue-in-transaction means a failed send mutation leaves no orphan outbox row; the outbox owns
  delivery + retries (0010).
- `order.updated` metadata carries only changed fields as deltas; `instructions` and
  `changes_requested_message` are user text — record `{ changed: true }` style deltas for long text
  fields rather than full bodies where the existing convention does so.

## Acceptance criteria

- [ ] Both templates registered with typed input schemas and `containsTokenUrl: true`; invite
      enqueued in the send transaction to every selected contact with an email; changes-requested
      enqueued on request-changes.
- [ ] Resend works for later-added contacts, permission-gated, snapshotting and stamping
      `invite_sent_at`.
- [ ] Every listed string is registered once, recorded in the owning mutation's transaction with the
      metadata shapes above; the two dropped lock-era strings are absent.
- [ ] Child-review activity carries order id + scope metadata.
- [ ] Denylist provably rejects key material: attempts to record `access_key`/`key`/portal-URL fields
      are stripped/rejected; no test fixture leaks the key into activity.

## Tests

- **Integration:** send → exactly one outbox row per recipient with encrypted body handling;
  request-changes → email with message + fix count; resend path; each lifecycle/config mutation
  records its string with correct metadata; regenerate/revoke/reveal record their strings **without
  key material** (assert against captured metadata + rendered summaries).
- **Unit:** email input schemas; metadata delta builders (field deltas, allocation delta lists,
  note-changed flag).

## Dependencies & order

- **Depends on:** 05 (mutations to wire into; 05 stubs the registry entries until this lands).
  **Blocks:** 09 (recipients/resend UI), 0033 task 07 (registry conventions + actor split).

## Safety checks

- `containsTokenUrl: true` on both templates is load-bearing (outbox body encryption + purge for
  key-bearing bodies) — never register them without it.
- The activity denylist is the last line of defense; the first is that no call site ever passes key
  material into metadata.
- Recipient snapshots are point-in-time by design; email addresses live in the snapshot, not in
  activity metadata.
