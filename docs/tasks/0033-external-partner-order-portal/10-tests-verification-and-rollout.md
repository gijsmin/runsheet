# 10. Tests, verification, and rollout

## Objective

Close 0033 with the scenario-driven suites — security company, food stand, production supplier, and
the stale-link holder — plus the resolution/isolation matrix, attendee-rule and rendering suites, the
deferred unit/frontend-logic coverage, manual mobile+desktop QA, and the rollout checklist.

## Source files & docs

- Spec §Test Plan (authoritative suite list), §Rollout Notes, §Personas.
- Integration-test conventions: `*.integration.test.ts` with `TEST_DATABASE_URL` (per-worker DBs;
  never the dev DB).
- 0032 task 10 — the internal-side suites these loops build on (fixtures for review decisions come
  from 0032's mutations, not re-implementations).

## Scope

1. **Resolution & isolation matrix:** valid key → own-order view model only; a key never reaches
   another order, internal notes, other partners, or workspace data; the portal scope never satisfies
   `requireAuth`; deleted order / archived event / deactivated workspace / regenerated key / revoked
   portal → generic unavailable; valid key + closed → honest closed state; declined / approved /
   deadline-passed → correct read-only states.
2. **Security-company loop:** add 40 rows incrementally (all `pending`, reading "not submitted yet");
   submit under `manual_review` → order `submitted`, rows pending review; internal decline of 3 rows
   with notes (0032 fixtures) → portal shows exactly those rows + notes; edit each → `pending`, note
   cleared; resubmit → `submitted`; nothing auto-approved at any save.
3. **Food-stand loop:** order-scoped allocations render in the company group; `scope='order'` request
   rows created with null attendee; over-allocation blocked per cell incl. concurrent submits under
   the advisory lock; attendee-scoped and order-scoped counters independent; the declined
   vehicle-pass note is visible.
4. **Auto-approval loop:** submit approves valid pending rows and auto-approves the order at zero
   pending (system actor); an over-allocation state blocks the submit and approves nothing.
5. **Reopen / late changes loop:** approved order read-only; after internal reopen, editing an
   approved row flips it to pending; resubmit re-applies the mode; the order never reads `approved`
   with pending rows. Deadline variant: approved **and** past-deadline order stays blocked after
   reopen alone; extending/clearing the deadline (0032 update) then unblocks the deadline gate.
6. **Stale-link loop:** a valid key to a closed order → honest closed page; a regenerated key's old
   link and a revoked live portal → generic unavailable, indistinguishable from an invalid key.
7. **Attendee rules suite:** allowed-guestlist enforcement; portal-editable-only fields (an
   internal-only required field never serializes — coverage guaranteed by 0032's send gate); 0036
   date rules (multi-date requires ≥1; item dates ⊆ attendee dates); removal delete-vs-decline by
   history; `source='order_portal'` + `order_id` set.
8. **Rendering suite:** display blocks resolve variables/media within the order allowlists;
   functional placeholders present with config; archived/deleted/invalid template after send →
   fallback layout + `templateFallback` + warn log; no internal data in any resolved model.
9. **Unit + frontend-logic coverage:** verify the unit and frontend logic-only tests named in tasks
   02/04/06/07/08 exist and are green (the owning tasks are the source; no second list here).
10. **Manual QA (mobile + desktop):** full three-persona walkthrough, forwarded-link open,
    regenerated-key behavior, throttled state.
11. **Rollout checklist** (execute + verify, per spec §Rollout Notes): order-portal module + route
    registration; CORS delegator, CSRF-exempt list, and origin-check carve-outs carry the exact
    `/external/order/*` paths; four rate-limit constants with env overrides fail-fast;
    `o.$accessKey.tsx` + portal components live; `partner_contact` actor + the four portal strings
    registered once; metadata denylist verified for key patterns; **no new tables** (consumes 0032's
    model). Then `pnpm codegen` (if portal DTO codegen applies), `pnpm typecheck`, `pnpm test`,
    `TEST_DATABASE_URL=… pnpm test:integration`, `pnpm verify`.

## Out of scope

- Internal-side suites (0032/10): lifecycle matrix, send gates, plan limits, permission matrices —
  referenced as fixtures, not duplicated.
- The hardening/leakage/abuse suites (09 — already landed; this task runs them as part of the gate,
  not re-authors them).

## Implementation notes

- Persona loops drive the real portal endpoints end to end with internal actions performed through
  0032's mutations — the loops prove the **pair** of specs against each other.
- Keep loops readable as flows (shared fixture builders for order+allocations+template).
- The hardening tests (09) plus these loops together satisfy the spec's §Test Plan "Hardening"
  section — verify nothing from that list is orphaned.

## Acceptance criteria

- [ ] All six loops + the resolution/isolation matrix green.
- [ ] Attendee-rule and rendering suites green; deferred unit + frontend-logic coverage in place.
- [ ] No suite observes the key in any response body (beyond echo-free design), log capture, or
      activity row.
- [ ] Manual QA completed on mobile + desktop, including forwarded-link and regenerated-key checks.
- [ ] Rollout checklist executed; `pnpm verify` + integration green.

## Tests

This task **is** the test task; see Scope. Suites live beside the order-portal module and in
`apps/external`'s test layout.

## Dependencies & order

- **Depends on:** 02–09 (all), 0032 task 10 (proven internal seams + fixtures). **Blocks:** — (final
  task of the pair).

## Safety checks

- Per-worker test databases only (`TEST_DATABASE_URL`); never the dev DB.
- Assert isolation/leakage from captured output, not by code inspection.
- A failing gate is a finding, not friction — never weaken enumeration-safety, allocation limits, or
  editability gates to green a loop.
