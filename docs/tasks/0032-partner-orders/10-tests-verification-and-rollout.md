# 10. Tests, verification, and rollout

## Objective

Close 0032 with the scenario-driven integration suites (security company / food stand / production
supplier), the unit and dashboard-logic coverage the earlier tasks deferred here, manual QA, and the
rollout checklist — proving the strict lifecycle, allocation counting, permission/isolation, and
key-safety invariants end to end.

## Source files & docs

- Spec §Test Plan (authoritative scenario list), §Rollout/Migration Notes, §Personas.
- Integration-test conventions: `*.integration.test.ts`, per-worker DBs via `TEST_DATABASE_URL`
  (apps/api integration is DB-safe; never point at the dev DB).
- Tasks 02–09 acceptance criteria — each suite below asserts the cross-task behavior, not re-tests of
  single-task internals already covered in 02–09.

## Scope

1. **Security-company flow (integration):** create + configure (guestlist, caps, attendee-scoped
   allocations) → send (coverage gate passes) → rows arrive `pending` (0033 fixtures or direct repo
   writes) → decline 3 with notes → request changes (message stored, email enqueued) → rows edited
   back to pending (notes cleared) → approve remaining → order approval succeeds only at zero
   pending: 117 approved + 3 declined approves; 117 + 3 pending rejects with the reason string.
2. **Food-stand flow:** order-scoped allocations (16A/32A power, water, forklift slot, vehicle
   passes) → `scope='order'` request rows with null attendee → both labeled queues resolve → strict
   approve; issue action on an order-scoped row rejects; attendee-keyed reads never return
   order-scoped rows.
3. **Production-supplier flow:** approve order → reopen (children untouched, order → `sent`) → edit
   two approved rows → rows return `pending` → resubmit under `auto_approval` re-approves valid rows
   and auto-approves the order (system actor). The order never reads `approved` while containing
   pending rows.
4. **Send matrix:** template gates (unselected / archived / wrong-type / cross-event /
   missing-required-blocks all block), coverage gate blocks with the exact error copy, key generated
   + stored (never in any GraphQL response), invite enqueued in-transaction with `containsTokenUrl`
   handling, contacts snapshotted.
5. **Allocation:** counting (pending + approved; declined/revoked/removed free capacity),
   reduce-below-usage blocked, scope/catalog compatibility, duplicate-slot rejection, concurrency
   under the per-order advisory lock.
6. **Lifecycle:** full transition/idempotency/illegal-transition table incl. reopen-from-each-state,
   closed-is-terminal, and no-cascade assertions in both directions (order decision never flips a
   child; child decision never flips the order).
7. **Plan limit:** 4th order on Free rejects `PLAN_LIMIT_EXCEEDED`; deleting a draft frees the slot;
   usage read model reports real counts.
8. **Permissions / isolation / safety:** permission denial per mutation per seeded role; workspace
   isolation (cross-workspace order/partner/guestlist/template references rejected); archived-event
   rejection; key regeneration invalidates the old key (asserted against 0033's resolver once it
   exists — until then, against `findByAccessKey`); activity strings + metadata recorded with **no
   key material** and notes as `{ changed: true }`.
9. **Unit + dashboard-logic coverage:** verify the unit and dashboard logic-only tests named in
   tasks 02–09 exist and are green (the owning tasks are the source; no second list here).
10. **Manual QA:** full three-persona walkthrough incl. template editing/preview-as-order, link
    reveal/regenerate/revoke, and the send-gate error copy.
11. **Rollout checklist** (execute + verify, per spec §Rollout/Migration Notes): additive migrations
    applied; permission catalog + seeded grants + role-editor allowlist; activity registry additions
    (internal strings only — portal strings land with 0033) + denylist covers `access_key`/`key`;
    email registry entries with `containsTokenUrl: true`; billing guard + un-pinned usage count;
    template layer (required/default blocks, block kinds, editor cards, variable scopes). Then
    `pnpm codegen`, `pnpm typecheck`, `pnpm test`,
    `TEST_DATABASE_URL=… pnpm test:integration`, `pnpm verify`.

## Out of scope

- Portal-side scenario loops, hardening/leakage suites, and portal fixtures beyond what these flows
  need (0033 tasks 09/10).
- Domain-doc amendment edits (recorded in task 01; applied with implementation review).

## Implementation notes

- Scenario suites simulate the portal side by writing rows through the repos/helpers with the same
  shapes 0033 will use (`source='order_portal'`, `order_id`, `scope`), so the internal machinery is
  proven independently of 0033 — 0032 must be implementable standalone.
- Keep the transition matrix table-driven so 0033's two partner-triggered transitions plug into the
  same table when its suites land.

## Acceptance criteria

- [ ] All three persona suites green and readable as flows (setup helpers, not copy-paste).
- [ ] Send/allocation/lifecycle/plan-limit/permission matrices all covered and green.
- [ ] No test observes `access_key` in any API response, activity row, or log capture.
- [ ] Rollout checklist executed; all §Rollout registry/catalog items verified present.
- [ ] `pnpm verify` green; integration suite green with `TEST_DATABASE_URL`.

## Tests

This task **is** the test task; see Scope. New suites live beside their modules
(`apps/api/src/modules/orders/*.integration.test.ts`, helpers' `*.test.ts`, dashboard logic tests in
the dashboard test layout).

## Dependencies & order

- **Depends on:** 02–09 (all). **Blocks:** 0033 folder's implementation start in practice (its tasks
  consume proven seams), though only via the recommended sequence — no hard file dependency.

## Safety checks

- Integration suites run against per-worker test databases only (`TEST_DATABASE_URL`); never the dev
  DB.
- Log-capture assertions confirm redaction rather than assuming it.
- Do not weaken a failing gate to make a scenario pass — gates are the product (strict approve,
  coverage, counting).
