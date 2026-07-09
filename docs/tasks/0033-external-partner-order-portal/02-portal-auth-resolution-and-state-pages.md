# 02. Portal auth resolution and state pages

## Objective

Build the portal authorization core in a new `apps/api/src/modules/order-portal/`:
`resolveOrderPortalContext` implementing the spec pseudocode **exactly** (including its gate order),
a `requirePortalScope` guard for every handler, editability derivation with the two independent gates
(lifecycle vs deadline), and the state classification the resolve endpoint and the UI's state pages
consume. The resolved scope is module-local and **never satisfies internal auth**.

## Source files & docs

- Spec §Portal Authorization Model (pseudocode — authoritative), D1, D7, D8.
- [`apps/api/src/modules/briefing/routes/resolve.ts`](../../../apps/api/src/modules/briefing/routes/resolve.ts) — the shipped enumeration-safe resolution shape to mirror.
- [`packages/auth/src/access-key/access-key.ts`](../../../packages/auth/src/access-key/access-key.ts) — `isAccessKeyFormat` (pre-DB format check).
- 0032 task 02's `orders.repo.ts` `findByAccessKey` (direct indexed lookup — the key is stored, not
  hashed) and task 05's lifecycle fields (`portal_active`, `closed_at`, status timestamps).

## Scope

1. **`resolveOrderPortalContext(repos, rawKey)`** — exactly this gate order:
   1. `!isAccessKeyFormat(rawKey)` → `UNAVAILABLE` (pre-DB; counts toward the invalid bucket).
   2. `findByAccessKey` → no row / `deleted_at` → `UNAVAILABLE`.
   3. Event missing / deleted / `archived` → `UNAVAILABLE`.
   4. Workspace missing / deactivated → `UNAVAILABLE`.
   5. `status == 'closed'` → **`STATE_PAGE('closed')`** — a valid key to a closed order gets the
      honest closed state.
   6. `!portal_active` → **`UNAVAILABLE`** — a revoked/inactive **live** portal leaks no order state.
   7. Otherwise: touch `portal_last_opened_at` (activity debounce is task 07's) and return
      `{ orderId, eventId, workspaceId, editability }`. Declined / approved / deadline-passed orders
      **resolve** — the portal loads read-only with the matching state banner.
   Steps 5 and 6 are ordered deliberately; a test pins the order (a closed order with
   `portal_active = false` still gets the honest closed page).
2. **`requirePortalScope`** — per-handler guard; every read/write in the module is filtered by
   `orderId`; nothing resolves across orders. The scope type is **not exported** from the module and
   is never accepted by `requireAuth`/`requireEventPermission`.
3. **Editability derivation** (returned to the client, **re-checked server-side on every write**):
   - **Lifecycle gate:** editable while `sent` or `changes_requested`; `submitted` only with
     `allow_edits_after_submit`; `approved`/`declined` read-only until the organizer **reopens**;
     `closed` never resolves as editable (state page).
   - **Deadline gate (independent, D8):** past `deadline_at` blocks adds/edits/submits regardless of
     lifecycle state; only extending/clearing the deadline unblocks it — reopen does not. Both gates
     must pass for the portal to be editable.
4. **State classification** for the resolve payload and state pages: `ok` (with editability +
   banners: deadline-passed / changes-requested), `closed`, `declined`, `readOnly` (approved or
   edits-not-allowed), `unavailable`. Read-only states still return the view model (04) so partners
   retain row visibility (spec OQ default: until closed).

## Out of scope

- Route/transport concerns — mounting, CORS/CSRF, rate limits, response headers (03).
- The view model + template resolution the `ok` payload embeds (04).
- The `order.portal_opened` activity event + 30-minute debounce (07; this task only touches the
  timestamp).
- Any internal auth surface change — no new context types outside the module.

## Implementation notes

- The lookup is a direct indexed read on `orders.access_key` — no hashing, no timing-oracle
  mitigation beyond the uniform failure shape (spec D1/D2 stance).
- A regenerated key means `findByAccessKey` misses → `UNAVAILABLE`; atomic-replacement race behavior
  is asserted in 09.
- Fail closed: any unexpected error inside resolution collapses to `UNAVAILABLE` (briefing
  precedent), never a 500 with internals.
- `derive(o)` returns granular flags (canAddAttendees / canEditRows / canSubmit / reasons) so the UI
  (08) renders honest read-only reasons without re-deriving rules client-side.

## Acceptance criteria

- [ ] Resolution returns `UNAVAILABLE` for: malformed key, unknown/regenerated key, deleted order,
      archived/deleted event, deactivated workspace, and `portal_active = false` on a non-closed
      order — all byte-identical payloads.
- [ ] A valid key to a `closed` order returns the closed state page even when `portal_active` is
      false (gate-order pin).
- [ ] Declined / approved / deadline-passed orders resolve with the correct read-only
      classification + reasons.
- [ ] Editability: approved + past-deadline order needs **both** a reopen and a deadline
      extension/clear before any write passes; reopen alone still blocks with the deadline reason;
      extension alone still blocks with the lifecycle reason.
- [ ] The portal scope never satisfies `requireAuth`; no export of the scope type; every module read
      is `orderId`-filtered.
- [ ] `portal_last_opened_at` updates on every successful resolve.

## Tests

- **Unit:** editability derivation matrix (status × portal_active × deadline ×
  `allow_edits_after_submit`); state classification per order shape; gate-order case.
- **Integration:** the full `UNAVAILABLE` matrix (uniform payloads); closed-honest vs
  revoked-generic; cross-order isolation (a key never reads another order); scope-vs-internal-auth
  assertion (portal scope reaching an internal resolver fails auth).

## Dependencies & order

- **Depends on:** 01; 0032 tasks 02 (key column + lookup) and 05 (lifecycle fields populated by real
  actions). **Blocks:** 03, 04 (and transitively 05–10).

## Safety checks

- Every gate fails closed to the generic payload; no distinct error shapes reachable by probing.
- No workspace/event/user identity in the resolved scope beyond the three ids the module needs.
- The raw key is never logged here (09 asserts); resolution logs use `orderId` as the diagnostic
  reference after success, nothing before.
