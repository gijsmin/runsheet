# 04. Validation, permissions, and plan limits

## Objective

Ship the shared-package layer the orders API depends on: Zod input schemas, the event-scoped
`order.*` permission family (12 keys) with seeded role grants, and real `partner_orders_per_event`
enforcement (create-time guard plus un-pinning the usage read model).

## Source files & docs

- Spec §Permissions (key list + grants — authoritative), §Plan Limits, §Validation Rules, D9
  (drafts count), D11 (trimmed permission set).
- [`packages/auth/src/permissions/permissions.constants.ts`](../../../packages/auth/src/permissions/permissions.constants.ts) — `PERMISSION_CATALOG`; add the `orders` category.
- [`packages/validation/src/operational-event-permissions.ts`](../../../packages/validation/src/operational-event-permissions.ts) — `OPERATIONAL_EVENT_PERMISSION_KEYS`.
- [`apps/api/src/modules/billing/entitlements/can-create-guestlist.ts`](../../../apps/api/src/modules/billing/entitlements/can-create-guestlist.ts) — the guard to model `can-create-partner-order.ts` on (**new file** — the previous draft cited a stub that does not exist).
- [`packages/billing/src/plan-catalog.ts`](../../../packages/billing/src/plan-catalog.ts) — `partnerOrdersPerEvent`: Free 3 / Pro 25 / Scale+ unlimited (already present).
- [`packages/billing/src/over-limit/limit-usage-read-model.ts`](../../../packages/billing/src/over-limit/limit-usage-read-model.ts) — `largestEventPartnerOrders` pinned to `0` today; replace with a real count.

## Scope

1. **Zod schemas** (`@runsheet/validation`): order create/update (patch-style: deadline,
   instructions, approval mode, `max_attendees`, `allow_edits_after_submit`, template selection,
   allocation + guestlist-access + contact diffs), allocation input (item, optional event date,
   `scope`, `limit >= 0`), send, review actions, request-changes (message + optional per-row
   decline+note inputs). Length-cap `instructions` and note/message fields.
2. **Permission catalog**: new `orders` category with exactly
   `order.view`, `order.create`, `order.update`, `order.delete` (draft-only soft delete),
   `order.send`, `order.approve`, `order.decline`, `order.request_changes`, `order.reopen`,
   `order.close`, `order.portal.manage` (reveal/copy link, regenerate key, revoke portal, resend
   invite), `order.activity.view`. Add all to `OPERATIONAL_EVENT_PERMISSION_KEYS`.
3. **Seeded role grants**: Workspace Owner/Admin — all (via catalog). Event Manager — all order keys.
   Event Guestlist Manager — `order.view`, `order.activity.view` (+ its existing attendee review
   keys; no send/approve/decline/close/portal.manage). Event Viewer — `order.view`,
   `order.activity.view`. Check-in Staff — `order.view`. Include the dashboard role-editor allowlist.
4. **Child review keys: none added.** Attendee rows reuse `attendee.approve`/`attendee.decline`; item
   request rows (both scopes) reuse `item.approve` — already gating the shipped assigned-item
   lifecycle.
5. **Plan limit**: new `apps/api/src/modules/billing/entitlements/can-create-partner-order.ts`
   counting **non-deleted orders per event** (drafts count; deleting a draft frees the slot),
   enforced via `assertPlanLimitAllowed` in create (wired in 05). Replace the pinned
   `largestEventPartnerOrders: 0` with a real per-event max count so the existing
   `partner_orders_per_event` violation wiring works.

## Out of scope

- Resolver wiring and error surfaces (05); UI permission affordances (09).
- Any new child-review permission family (D11 explicitly trims; the four portal-ish keys collapse
  into `order.portal.manage`).
- Billing plan catalog values (already shipped; consumed as-is).

## Implementation notes

- The 12-key list is a deliberate deviation from the older domain-doc suggestion — no lock-style key,
  and one `order.portal.manage` covering all portal-credential actions. Do not resurrect dropped
  keys; the domain-doc amendment is recorded in task 01.
- Scope/catalog compatibility (allocation `scope` vs `items.assignment_scope`, spec §Data Model) is
  validated here at the input/write layer since it is a cross-table rule: `attendee` scope requires
  `assignment_scope ∈ {attendees, attendees_and_orders}`; `order` scope requires
  `∈ {orders, attendees_and_orders}`; `operational` items are never order-allocatable.
- Permission keys follow CONVENTIONS naming (`order.view` two-segment style is already documented for
  top-level domain actions).

## Acceptance criteria

- [ ] All 12 keys exist in `PERMISSION_CATALOG` under `orders` and in
      `OPERATIONAL_EVENT_PERMISSION_KEYS`; no other order keys exist.
- [ ] Seeded grants match the spec table for all five roles; role editor lists the new keys.
- [ ] Zod schemas cover every 05 mutation input, reject out-of-range values
      (`max_attendees <= 0`, negative limits, over-cap text lengths), and encode the scope/catalog
      compatibility rule.
- [ ] `can-create-partner-order` blocks the 4th non-deleted order on Free (3/25/unlimited per
      catalog) and counts drafts; soft-deleting a draft frees the slot.
- [ ] `largestEventPartnerOrders` reports real counts; the pinned `0` is gone.

## Tests

- **Unit:** schema accept/reject matrix per input; scope/catalog compatibility cases; guard math at
  the boundary (3rd allowed, 4th blocked on Free; unlimited on Scale+).
- **Integration:** seeded role → permission matrix for the five roles; usage read model returns the
  real max across events; plan-limit violation wiring fires for `partner_orders_per_event`.

## Dependencies & order

- **Depends on:** 02, 03 (tables the counts and inputs reference). **Blocks:** 05.

## Safety checks

- Backend permission catalog is the single source; no frontend-only permission logic.
- The guard counts server-side (`deleted_at is null`), never trusting client-supplied counts.
- No secrets in validation error messages (never echo `access_key`-bearing fields).
