# 0033 External Partner Order Portal — Tasks

Status: **planned** — implementation gated on task **01** (spec ratification + Approval Record) **and**
on the paired 0032 tasks landing (cross-folder map below).

## Spec

[`docs/specs/0033-external-order-portal.md`](../../specs/0033-external-order-portal.md) — Status: **draft**.

> **Implementation gate:** the spec is still **draft**. Task **01** is the approval gate: a future
> session executes it (owner ratifies the spec, closes its open questions with the recorded defaults,
> adds an Approval Record). **Tasks 02+ are blocked until task 01 is complete. Implementation must not
> start while the spec remains draft.** Creating this task set did not promote the spec.

Paired with [`docs/tasks/0032-partner-orders/`](../0032-partner-orders/README.md), which owns the
order model, allocation rules, lifecycle, review, template contract, and the access key. **This folder
consumes those seams and never re-specifies them** — where a task needs 0032 behavior, it names the
0032 task it depends on. The §Boundary ownership matrix (identical in both specs) is binding.

## Overview

The order portal is the external, partner-facing surface for one order: a partner contact opens
`/o/{accessKey}` — no Runsheet account — sees what the organizer asked for, enters crew, requests
allocated items and services in **both scopes**, submits, and responds to change requests. This task
set delivers:

- **Portal auth** — server-side access-key verification resolving to a narrow order-scoped context
  that never satisfies internal auth; honest state pages for valid keys (closed / declined /
  read-only / deadline passed), one generic "unavailable" for invalid keys **and revoked/inactive
  live portals**.
- **Transport** — dedicated public `POST /external/order/*` REST endpoints (key in the JSON body
  only), CORS delegation to `externalOrigins`, CSRF/origin-check carve-outs, four rate-limit buckets
  including a write budget. Dashboard cookie CORS is never broadened.
- **View model + rendering** — an allowlisted, order-scoped view model with an asserted denylist;
  templated rendering through the 0037 spine (display blocks resolved server-side; six functional
  blocks hydrated client-side); fail-safe system-default fallback for sent orders whose template
  becomes unusable.
- **Partner writes** — attendee add/edit/remove (0036 date rules, portal-editable fields only),
  item requests in both scopes reconciled per allocation cell under the per-order advisory lock,
  incremental saves as first-class partial work.
- **Submit / resubmit** — the order-level signal that applies the approval mode (0032's transition
  table); structured validation summaries; partner-actor activity at order-level attribution.
- **Hardening** — leakage controls for a write-capable bearer key (body-only transport, log
  redaction, in-memory-only client handling, denylists), enumeration-safe failures, and the
  dedicated abuse/leakage test suites.
- **Mobile-first external UI** in `apps/external` with per-row status chips, reviewer notes, and
  state pages.

## Task order

| # | Task file | Layer | Purpose | Deps (local) |
|---|---|---|---|---|
| 01 | [01-spec-audit-and-portal-contract.md](01-spec-audit-and-portal-contract.md) | docs | Approval gate: ratify spec, close OQs, re-verify the two load-bearing gate rules, confirm cross-folder map | — |
| 02 | [02-portal-auth-resolution-and-state-pages.md](02-portal-auth-resolution-and-state-pages.md) | backend | `resolveOrderPortalContext`, `requirePortalScope`, editability derivation, state classification | 01 |
| 03 | [03-public-rest-endpoints-cors-csrf-and-rate-limits.md](03-public-rest-endpoints-cors-csrf-and-rate-limits.md) | backend | `/external/order/*` routes, body-only key, headers, CORS/CSRF carve-outs, four buckets | 02 |
| 04 | [04-portal-view-model-and-template-rendering.md](04-portal-view-model-and-template-rendering.md) | backend | Allowlisted view model + denylist; order render pipeline; fallback + `templateFallback` | 02 |
| 05 | [05-attendee-entry-edit-remove-flow.md](05-attendee-entry-edit-remove-flow.md) | backend | Attendee create/update/remove with portal-editable fields, date rules, caps, row editability | 03 |
| 06 | [06-item-request-flow-both-scopes.md](06-item-request-flow-both-scopes.md) | backend | Per-cell item-request reconcile (both scopes) under the advisory lock | 03 |
| 07 | [07-submit-resubmit-approval-mode-and-activity.md](07-submit-resubmit-approval-mode-and-activity.md) | backend | Submit/resubmit + approval-mode application; `partner_contact` actor + portal activity strings | 03, 05, 06 |
| 08 | [08-external-app-ui-functional-blocks-and-mobile-ux.md](08-external-app-ui-functional-blocks-and-mobile-ux.md) | frontend | `/o/{accessKey}` route, functional-block hydration, states, mobile-first UX | 03, 04, 05, 06, 07 |
| 09 | [09-security-hardening-logging-and-leakage-tests.md](09-security-hardening-logging-and-leakage-tests.md) | backend + tests | Redaction, client-storage prohibitions, denylist assertions, enumeration-safety, abuse suites | 02, 03, 07, 08 |
| 10 | [10-tests-verification-and-rollout.md](10-tests-verification-and-rollout.md) | all | Scenario loops (incl. stale-link), isolation matrix, rendering suite, manual QA, rollout | all |

Cross-folder (0032) requirements per task live in the dependency map below — one source, with the why.

## Dependency graph

```
01 ─► 02 ─┬─► 03 ─┬─► 05 ─┬─► 07 ─► 08 ─► 09 ─► 10
          │       └─► 06 ─┘         ▲
          └─► 04 ───────────────────┘
```

(04 feeds 08; 05/06 are parallel after 03.)

## Cross-folder dependency map (0033 task ⇐ required 0032 tasks)

| 0033 task | Requires from 0032 | Why |
|---|---|---|
| 01 | 01 | stable spec pair + identical ownership matrix |
| 02 | 02, 05 | `orders.access_key` stored at send, `portal_active`, lifecycle/status fields |
| 04 | 02, 07 | order/allocation read shapes; the `order_page` block contract + placeholder types |
| 05 | 03, 06 | `attendees.order_id`/`review_note` + scoped rows; note-clear rule + counting helpers |
| 06 | 03, 06 | scoped `assigned_items` rows; per-cell counting + per-order advisory lock |
| 07 | 05, 08 | the stored transition table (`sent → submitted`); activity registry conventions/actor split |
| 10 | 10 | proven internal seams the portal loops build on |

0032 is implementable standalone; this folder starts once the mapped tasks land (02 onward can begin
after 0032/05).

## Out of scope (global)

Partner accounts / login / sessions (the key is the only credential; portal users never gain
memberships) · per-contact attribution (one shared key; attribution is partner-level; per-contact
keys future) · internal data of any kind (other orders, remarks, internal activity, workspace users,
billing, unrelated event data — §Portal View Model denylist) · order configuration, review, lifecycle
actions (0032; the portal triggers `sent → submitted` only) · **free-text partner special requests**
(requestables come from the allocated catalog only; the portal still *displays* organizer
instructions, the change-request message, and reviewer notes) · fulfillment / issuing / downloads
(approved ≠ delivered) · file uploads · portal CSV import · multi-language portal · `order_email`
template rendering · new RBAC keys (authorization is the key, not roles).

## Guardrails / safety (global — repeated per task)

- **The portal scope never satisfies internal auth.** No `requireAuth`, no `requireEventPermission`
  from a key; the resolved scope is module-local and order-filtered everywhere.
- **Key in POST bodies only** — never in API paths, query strings, or headers-as-URLs after the
  initial route load; in-memory only on the client (no localStorage/sessionStorage/IndexedDB, no
  analytics, no error-report payloads).
- **Enumeration-safe failures:** unknown/malformed/regenerated keys, deleted orders, archived events,
  deactivated workspaces, **and revoked/inactive live portals** all collapse to one generic
  "unavailable". Honest state pages are for valid keys on `closed`/`declined`/read-only/deadline-
  passed orders only — a valid key to a **closed** order gets the honest closed page; a revoked live
  portal leaks no order state.
- **Deadline gate ≠ lifecycle gate (D8):** a past `deadline_at` blocks partner adds/edits/submits and
  is unblocked **only** by extending/clearing the deadline; reopen unblocks only the lifecycle
  read-only state (approved/declined); an order that is both approved and past deadline needs both.
- **Server-side enforcement only** — client editability flags are convenience; every write re-checks.
- **Dashboard cookie CORS is never broadened**; the portal endpoints get their own exact-path
  delegation with `credentials: false`.
- **No new tables** — this folder consumes 0032's model exclusively.
- Responses `Cache-Control: no-store`, `Referrer-Policy: no-referrer`; no key in logs, activity
  metadata, or exports (denylist-enforced).

## Verification commands

> This task set is **docs-only**; the commands below are for the **future implementation** passes,
> recorded here, **not run** during task authoring.

```bash
pnpm codegen && pnpm codegen:check   # if portal DTO codegen applies
pnpm typecheck && pnpm lint
pnpm test                            # unit
TEST_DATABASE_URL=postgres://…:55432/… pnpm test:integration
pnpm verify                          # full gate
```

## Completion checklist

- [ ] Spec 0033 ratified with Approval Record; OQ defaults recorded; gate rules re-verified (01).
- [ ] Key resolution + portal scope + editability derivation exactly per the spec pseudocode; state
      classification incl. the closed-before-inactive ordering (02).
- [ ] All `/external/order/*` endpoints mounted with body-only key, headers, CORS/CSRF carve-outs,
      and the four buckets (03).
- [ ] View model allowlist + denylist; templated rendering + functional placeholders + fallback (04).
- [ ] Attendee flows enforce guestlist/field/date/cap rules with D6 row editability and D10 removal
      semantics (05).
- [ ] Item requests reconcile per cell in both scopes under the advisory lock; pending-only writes (06).
- [ ] Submit applies the approval mode per 0032's table; partner-actor activity recorded at
      order-level attribution (07).
- [ ] Mobile-first portal UI hydrates the six blocks and renders every state honestly (08).
- [ ] Redaction/leakage/abuse suites prove the key never escapes (09).
- [ ] Scenario loops (incl. stale-link) green; manual mobile+desktop QA done; rollout executed (10).

## Definition of done

- [ ] `pnpm verify` green; integration suite green with `TEST_DATABASE_URL`.
- [ ] A key resolves to exactly one order's data; no portal response ever contains another order,
      internal notes/remarks/activity, workspace users, billing, or the key itself.
- [ ] The portal scope cannot reach any internal resolver; internal auth is never satisfied by a key.
- [ ] Revoked/inactive live portal → generic unavailable; valid key + closed order → honest closed
      page; regenerated key → old key generic-unavailable everywhere.
- [ ] Reopen alone never re-enables a past-deadline portal; deadline extension alone never unlocks an
      approved order.
- [ ] Nothing is approved by autosave; auto-approval never bypasses allocation or validation.
- [ ] Dashboard CORS/CSRF surface byte-identical to before this folder.
