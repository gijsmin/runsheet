# 05. Order API, lifecycle, and access-key actions

## Objective

Build `apps/api/src/modules/orders/`: order CRUD and configuration, send with its three gates
(contacts / template / portal-field coverage), the full stored lifecycle (strict approve, decline,
request changes, reopen, close), the portal-credential actions (reveal / regenerate / revoke), bounded
queries with DataLoader fields, and the GraphQL SDL — with `access_key` never projected anywhere.

## Source files & docs

- Spec §API or Handler Changes (module layout + mutation list — authoritative), §State Transitions
  (the transition table below), §Validation Rules, §Token/Code Handling, D2/D4/D5/D8/D10.
- `apps/api/src/modules/guestlists/` and `apps/api/src/modules/items/` — the module layout to mirror
  (`module.ts`, `resolvers.ts`, `mapper.ts`, `fields.ts`, `activity.ts`, `helpers/`).
- [`packages/auth/src/access-key/access-key.ts`](../../../packages/auth/src/access-key/access-key.ts) — `generateAccessKey` / `isAccessKeyFormat` (shipped; reuse, do not fork).
- [`apps/api/src/modules/events/helpers/permissions.ts`](../../../apps/api/src/modules/events/helpers/permissions.ts) — `requireEventPermission`.
- [`apps/api/src/modules/email/outbox/enqueue.ts`](../../../apps/api/src/modules/email/outbox/enqueue.ts) — in-transaction `enqueueEmail` (templates registered in 08).
- New SDL `apps/api/schema/order.schema.graphql`; `pnpm codegen` afterwards.

## Scope

1. **Module scaffold** with `helpers/allocation.ts`, `helpers/lifecycle.ts`,
   `helpers/portal-field-coverage.ts`.
2. **Configuration mutations**: `create-order.ts` (plan-limit gate via 04's guard), `update-order.ts`
   (patch-style: deadline, instructions, approval mode, `max_attendees`,
   `allow_edits_after_submit`, template selection, allocation + guestlist-access + contact diffs;
   lifecycle fields not editable here), `delete-order.ts` (soft delete, **draft status only**).
3. **`send-order.ts`** (draft → sent): requires ≥1 selected contact with an email; template selected,
   same-event, type `order_page`, active, required blocks present (07's validator); **portal-field
   coverage gate (D10)**: for every allowed guestlist, every required custom field must be
   `portal_editable`, else send fails with the spec's exact error copy ("Crew guestlist has 2
   required fields that are not enabled for partner portal submission. …"). On success: generate +
   store `access_key` (`generateAccessKey`), set `portal_active = true`, snapshot contacts + stamp
   `invite_sent_at`, enqueue the invite **inside the transaction** (template registered in 08 — stub
   the registry entry if 08 has not landed, mirroring the 0037 stub pattern).
4. **Lifecycle mutations** implementing exactly this stored-transition table (spec §State Transitions):
   | From | To | Actor / trigger |
   |---|---|---|
   | `draft` | `sent` | internal `order.send` |
   | `sent` | `submitted` | **partner submit (0033)** |
   | `submitted` | `changes_requested` | internal `order.request_changes` |
   | `changes_requested` | `submitted` | **partner resubmit (0033)** |
   | `submitted` \| `changes_requested` | `approved` | internal `order.approve` — **zero pending children only** |
   | `sent` \| `submitted` \| `changes_requested` | `declined` | internal `order.decline` — children keep their statuses |
   | `submitted` \| `changes_requested` \| `approved` \| `declined` | `sent` | internal `order.reopen` — child statuses not wiped |
   | any non-`closed` | `closed` | internal `order.close` — terminal; `portal_active = false` |
   `approve-order.ts` (strict D5 gate: zero pending attendee rows **and** zero pending item rows in
   both scopes; rejection carries the reason, e.g. "Resolve 3 pending attendees and 2 pending item
   requests before approving this order."), `decline-order.ts`, `request-order-changes.ts` (stores
   `changes_requested_message`; optional per-row decline+note inputs delegate to 06's child-review
   helpers), `reopen-order.ts` (never from `closed`; a reopened order is `sent` until resubmitted and
   re-reviewed — it is no longer `approved`), `close-order.ts`. Lifecycle mutations are idempotent
   when the target state is already set; illegal transitions reject with `INVALID_INPUT`.
5. **Portal-credential actions** (all gated `order.portal.manage`):
   `regenerate-order-access-key.ts` (replaces the key — invalidates all previously shared links),
   `revoke-order-portal.ts` (`portal_active = false`, key unchanged),
   `reveal-order-portal-link.ts` (returns the `/o/{key}` URL once per call as an explicit
   `{ portalUrl }` payload with a non-cached request policy; records `order.portal_link_copied`).
6. **Queries + fields**: `orders(eventId, filter)` (bounded list), `order(id)`; contacts, guestlist
   access, allocations with `requested/approved/pending/remaining` counters per scope (06's
   counting), pending-review counters, derived badges, and the two labeled review queues as `Order`
   fields via DataLoaders.
7. **SDL** `order.schema.graphql`: `Order`, `OrderContact`, `OrderItemAllocation` (scope + counters),
   enums, inputs, payloads. **`access_key` is never projected** on any type, list, or export.
8. **Authorization sequence** on every resolver (mirroring guestlists): `requireAuth` → resolve
   order/event → ownership chain (order → event → workspace; partner same workspace; contacts belong
   to the order's partner; guestlists/items/event-dates/template same event) →
   `requireEventPermission` → `assertEventEditable` → `parseInput` → plan gate (create) → mutate +
   `recordActivity` in one transaction. All multi-row writes in `ctx.db.transaction`.

## Out of scope

- Child-row review mutations and allocation counting internals (06 — this task consumes its helpers).
- Email template components/registration (08); activity string registration content (08; this task
  calls `recordActivity` seams).
- Template block contract + required-block validation internals (07 — send calls its validator).
- The portal-side `sent → submitted` transition (0033 task 07 — triggered against this table).
- Dashboard UI (09).

## Implementation notes

- **Approval-mode application happens at submit (0033), never here and never on row saves** (D8);
  `update-order.ts` may change `approval_mode` while editable — it takes effect at the next submit.
- `update-order.ts` validation: allowed guestlists non-deleted/same-event, duplicates rejected;
  allocations same-event item/date, scope/catalog compatibility (04), duplicate `(item, date, scope)`
  rejected; **reducing `max_attendees` or an allocation `limit` below current counted usage is
  blocked** (counting rule: pending + approved live rows; declined/soft-deleted free capacity —
  helper from 06); `deadline_at` freely editable (no must-be-future rule — the deadline gates the
  portal, not the key), changes recorded.
- Send/approve error strings are product-facing copy from the spec — keep them verbatim.
- `reveal` responses must not be written to any normalized client cache (09 handles the client side);
  server side, the mutation returns the URL and records activity **without the key** in metadata.
- Contacts may be added after send; each (re)send snapshots name/email and stamps `invite_sent_at`
  (resend action itself lands in 08).
- Mutations under an archived event are rejected by `assertEventEditable`.

## Acceptance criteria

- [ ] Every mutation/query follows the full authorization sequence; cross-workspace/cross-event
      references are rejected before permission checks can leak existence.
- [ ] Send enforces all three gates with the spec's error copy; generates + stores the key; sets
      `portal_active`; snapshots contacts; enqueues the invite in the same transaction.
- [ ] The transition table above is implemented exactly — including idempotent re-calls,
      `INVALID_INPUT` on illegal transitions, reopen-never-from-closed, close-from-any-non-closed
      with `portal_active = false`.
- [ ] Approve succeeds **only** at zero pending children (both row kinds, both scopes) and never
      changes any child status; decline never cascades to children.
- [ ] Regenerate invalidates previously shared links (old key resolves nowhere); revoke flips
      `portal_active` only; reveal returns the URL once per call and records activity.
- [ ] `access_key` appears in no GraphQL type, no list, no export, no error message; `pnpm codegen`
      clean.
- [ ] Delete is draft-only soft delete and frees the plan-limit slot.

## Tests

- **Integration:** full transition/idempotency/illegal-transition matrix incl. reopen-from-each-state
  and closed-is-terminal; strict-approve gate (117 approved + 3 declined + 0 pending approves;
  117 + 3 pending rejects with the reason string); send-gate matrix (no contact / unselected /
  archived / wrong-type / cross-event / missing-required-blocks template / coverage failure — exact
  copy); key generated + stored, never in any response; reduce-below-usage blocked; plan limit (4th
  order on Free rejects `PLAN_LIMIT_EXCEEDED`); permission denial per mutation per role; workspace
  isolation; archived-event rejection.
- **Unit:** lifecycle guard table (`helpers/lifecycle.ts`); coverage-gate helper
  (`portal-field-coverage.ts`).

## Dependencies & order

- **Depends on:** 02, 03, 04 (06's counting + note helpers and 07's template validator are consumed —
  stub-if-unlanded, 0037 pattern; 08 registers the email templates). **Blocks:** 06, 07, 08, 09 and
  0033 tasks 02/07.

## Safety checks

- Backend permission check on every resolver; ownership chain resolved server-side.
- The access key is generated server-side, stored once, never logged, never projected, never in
  activity metadata; reveal/regenerate/revoke each record activity without key material.
- All lifecycle + child mutations transactional; allocation-affecting paths take the per-order
  advisory lock (06) shared with 0033's submit.
