# Validation: 0032 - Partner Orders and Internal Review

Source spec: `./docs/specs/0032-partner-orders-and-internal-review.md` (declared status: **draft**)
Task dir: **none** (validated spec ↔ code directly; no tasks invented)

## Status

- Implementation status: **Partial** (only the assigned-item review lifecycle landed — pulled forward into the Attendees module; the entire order data model/module/portal-token/review-queue is unbuilt)
- Confidence: **High**
- Risk level: **Low** (no order surface exists → no live exposure; but the landed assigned-item lifecycle has two real Medium bugs)

Verification: typecheck/lint/unit PASS; `apps/api` integration PASS incl. `assigned-item-status.integration.test.ts`.

19 of 23 acceptance criteria are **Missing**: no `orders`/`order_contacts`/`order_guestlist_access`/`order_item_allocations`/`order_portal_tokens` tables, no order enums, no `attendees.order_id`/`assigned_items.order_id` columns, no orders module/SDL/permissions/email/token, and the dashboard `orders/index.tsx` is a placeholder. What **did** land (pulled forward into `apps/api/src/modules/attendees`, per the 0029 finding) is the assigned-item **review lifecycle** (`approve/decline/revoke/restore-assigned-items` + `item.approve` + `assigned_item.*` activity) and attendee approve/decline. That landed code carries **two Medium bugs** (no source-status guard; non-idempotent activity).

## Scope reviewed (built + confirming absence)

Built: `apps/api/src/modules/attendees/mutations/{approve,decline,revoke,restore}-assigned-items.ts` + `helpers/{assigned-item-status,references}.ts` + `assigned-item-status.integration.test.ts`; `approve/decline-attendee.ts`; `item.approve` key + `assigned_item.approved/declined/revoked/restored` activity. Absent (confirmed): `packages/database/src/schema/` (no order tables; `attendees.ts`/`assigned-items.ts` have no `order_id` — comment "order columns are intentionally absent"); `enums/` (no orders); `repositories/` (no order repos); `apps/api/src/modules/` (no orders module); `apps/api/schema/` (no `order.schema.graphql`); `permissions.constants.ts` (no `order.*`/`item.decline`/`item.revoke`); `billing/entitlements/can-submit-order.ts` (no-op stub) + `largestEventPartnerOrders` hardcoded 0; `packages/email/definitions.ts` (no order_invite template); dashboard `orders/index.tsx` (placeholder).

## Spec/task implementation matrix

19 Missing, 3 Partial, 1 Different. The Partial/Different rows are the pulled-forward lifecycle:

| Item | Status | Evidence |
|---|---|---|
| Order data model (5 tables, 2 enums, `order_id` columns) + orders module + SDL + permissions + email + token + dashboard | **Missing** | none exist (DIFF-1) |
| `partner_orders_per_event` plan enforcement | **Missing** | `canSubmitOrder` no-op stub; `largestEventPartnerOrders=0` hardcoded (DIFF-5) |
| Internal review: attendee approve/decline (reuse 0029) | Partial | `approve/decline-attendee.ts` (idempotent) |
| Item-request review: approve/decline/revoke on assigned_items | Partial | `approve/decline/revoke/restore-assigned-items.ts` + `helpers/assigned-item-status.ts` |
| Order activity types (`order.*`) | Partial | only `assigned_item.*` exist; no `order.*` |
| `assigned_item.restored` + restore-to-pending | Different | `types.ts:68`; `restore-assigned-items.ts` (extra beyond spec) |

## Implementation vs spec differences

- **DIFF-1 (implementation likely wrong → build it) — The entire order layer is unbuilt.** Per the owner directive this is a real must-build (the spec is the direction; dependencies — partners 0030, attendees 0029, items 0027 — all exist). The assigned-item review lifecycle is the only landed piece.
- **DIFF-2 — Item review gated by a single `item.approve` key** for all four transitions (spec/`docs/domains/items.md` say separate `item.approve`/`item.decline`/`item.revoke`). *Both acceptable* — decide consolidated vs split before building orders. *(Same item as 0029 DIFF-005.)*
- **DIFF-3 — `assigned_item.restored` + restore-to-pending exist** beyond the spec's approved/declined/revoked. *Spec outdated* — record it.
- **DIFF-4 (unclear) — `applyAssignedItemsStatus` applies any target status to any non-deleted row with no source-status guard and no allocation check** (restore → pending unconditionally). → CQ-1. The spec implies a state machine (pending→approved/declined, approved→revoked). Needs a product decision on whether the loose transitions are intended.
- **DIFF-5 (implementation likely wrong) — Plan-limit enforcement is a no-op** (`canSubmitOrder` stub; usage hardcoded 0), so `partner_orders_per_event` is unenforceable. → CQ-3/CQ-4. (Same family as 0022 attendee/order counting gaps.)

## Code quality findings

### Critical / High — none.

### Medium (in the already-landed assigned-item lifecycle)
- **CQ-1 (bug, *verified*) — Assigned-item status transition has no source-status guard.** `applyAssignedItemsStatus` applies any target to any non-deleted row (e.g. `declined → approved`, `revoked → approved`) with no legal-predecessor check and no allocation enforcement; restore goes to pending unconditionally. The existing test codifies this loose behavior. **Impact:** illegal status jumps + over-approval are possible once orders/allocation exist. **Rec:** add a source-status state machine (pending→approved/declined; approved→revoked; revoked→pending) + allocation check. Medium refactor. *(Decide DIFF-4 first.)*
- **CQ-2 (bug, *verified*) — Assigned-item review activity is not idempotent.** A no-op transition (target == current status) still writes an `assigned_item.*` activity row (unlike `approve-attendee.ts`, which short-circuits). **Rec:** skip rows whose status is unchanged; record no duplicate activity. Small change.

### Low
- **CQ-3 (dead-code) — `canSubmitOrder` is a no-op `{ok:true}` stub** with a stale doc comment (DIFF-5). **Rec:** wire repo-backed counting + PLAN_LIMIT_EXCEEDED when orders are built.
- **CQ-4 (dead-code) — `largestEventPartnerOrders` hardcoded to 0** in the billing read model (DIFF-5). Same family as 0022 CQ-2.

## Test coverage findings

- **Existing:** `assigned-item-status.integration.test.ts` (covers the landed lifecycle — but codifies the loose any-to-any transitions, so it would need updating when CQ-1 lands); attendee approve/decline tests.
- **Missing:** everything for the order layer (lifecycle/idempotency/no-cascade/allocation/token/plan-limit/permission/ownership/archived-event integration + unit tests for ORD- formatter, token shape, allocation math); a source-status-guard test; a no-op-no-duplicate-activity test.

## Dead code and duplication

- `canSubmitOrder` stub (CQ-3); `largestEventPartnerOrders=0` (CQ-4) — both forward seams that are currently inert/misleading.

## Readability, comments, and JSDoc

- `helpers/assigned-item-status.ts` — document the (currently absent) intended state machine when CQ-1 is addressed.

## Security, permissions, and data consistency

All **Low / gap-by-absence** (no order surface today; requirements for when built):
- **SEC-1 (authorization):** `order.*`/`order.portal.*` keys absent — must be added + enforced when the orders module is built. The landed assigned-item lifecycle is gated by `item.approve` (DIFF-2).
- **SEC-2 (external-access):** the portal token model (`order_portal_tokens` hash-at-rest, one-row-per-order, non-null expiry, rotation/revoke, one-time display) is unimplemented — 0033's unauthenticated portal depends on it for fail-closed verification.
- **SEC-3 (workspace-isolation):** `attendees.order_id`/`assigned_items.order_id` writes must validate same workspace/event as the order (FK alone can't); neither columns nor validation exist.
- **SEC-4 (transaction):** send-order must enqueue the invite email in the same tx as the status change + token write (atomic outbox) — no send path exists.
- **SEC-5 (validation):** no allocation/over-approval enforcement for item-request or attendee approval (CQ-1).

## Recommended action plan

1. **Must fix before production (build the order layer — per the owner directive, the spec's direction):**
   - Data model: `order_status`/`order_approval_mode` enums; `orders` + `order_contacts` + `order_guestlist_access` + `order_item_allocations` + `order_portal_tokens` tables; `attendees.order_id` + `assigned_items.order_id` columns with FK + server-side same-workspace/event ownership checks.
   - `apps/api/src/modules/orders` module: create/update/send/lifecycle (idempotent + illegal-transition rejection), portal token generate/rotate/revoke (hash-at-rest, non-null expiry, one-time display), `order.schema.graphql`.
   - `order.*` permission keys + role seeding + per-resolver `requireEventPermission` + `assertEventEditable`; Zod schemas; order_invite email template (`containsTokenUrl:true`); replace the dashboard placeholder; full test suite.
   - Replace the `canSubmitOrder` no-op + hardcoded usage with repo-backed counting → PLAN_LIMIT_EXCEEDED.
2. **Should fix soon (in the landed lifecycle, independent of the order build):** **CQ-1** (source-status transition guard + allocation enforcement) and **CQ-2** (idempotent transitions — no duplicate activity).
3. **Nice to have:** decide DIFF-2 (consolidated `item.approve` vs split keys) before building orders.
4. **Spec/documentation updates:** record that the assigned-item review lifecycle (+ `assigned_item.restored`, pending status) was pulled forward into 0029/the Attendees module — 0032 should reference it as already-landed rather than re-specify it (DIFF-3); reconcile the `item.approve` key split (DIFF-2).

## Open questions for Gijs

> **All open questions resolved 2026-06-17.** Decisions are recorded in [the overall summary](0000-overall-validation-summary.md#resolved-decisions-2026-06-17-owner) (§Resolved decisions); the questions below are retained as the record of what was decided.


1. **DIFF-4/CQ-1:** Is the current unguarded any-to-any assigned-item status transition intended, or should a strict state machine (pending→approved/declined, approved→revoked, revoked→pending) + allocation enforcement be added? (The existing test codifies the loose behavior.)
2. **DIFF-2:** Keep the consolidated `item.approve` key (current) or split into `item.approve`/`item.decline`/`item.revoke` as 0032 specifies? Affects role seeding + the dashboard role editor.
3. **Plan limit:** should `canSubmitOrder` count at order create (incl. drafts) or only at send?
4. `ORDER_PORTAL_TOKEN_TTL_DAYS` default is unconfirmed (spec mandates non-null expiry + fail-closed verification, leaves the TTL open).
5. Which review keys should the seeded Guestlist Manager event role receive (spec marks this "confirm in review")?
