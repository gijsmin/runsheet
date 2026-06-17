# Validation: 0033 - External Order Portal

Source spec: `./docs/specs/0033-external-order-portal.md` (declared status: **draft**)
Task dir: **none** (validated spec ↔ code directly; no tasks invented)

## Status

- Implementation status: **Missing / not-startable** (hard-blocked by 0032)
- Confidence: **High**
- Risk level: **Low** (no external surface exists → no live exposure; but external-access is the single most security-sensitive part when built)

Verification: full search across schema/repositories/modules/SDL/permissions/activity + `apps/web` — **no order-portal surface exists**. 14 of 19 acceptance criteria are **Missing**; the 3 "Implemented" rows are absence/precondition confirmations (the activity metadata denylist already rejects token/hash/url; no portal uploads; no portal RBAC keys — correctly, since the token is the only credential). `apps/web` is a static marketing site with no GraphQL client, so the portal is **not** there.

This portal is **hard-blocked by 0032** (Partner Orders), which is itself draft and unbuilt at the data-model layer: no `orders`/`order_portal_tokens` tables, no `attendees.order_id`/`assigned_items.order_id` FKs, `canSubmitOrder` still a stub. The portal consumes 0032's order + portal-token model for fail-closed token verification, so **0032 must be implemented first**. The spec also has unresolved blocking Open Questions (public-surface choice, transport, portal-editable field config) that must be decided before task planning.

## Scope reviewed (confirming absence)

`packages/database/src/schema/` (all 40 files — no orders/order_portal_tokens/order_guestlist_access/order_item_allocations; `attendees.ts`/`assigned-items.ts` have no `order_id`); `repositories/` (no order repos); `apps/api/src/modules/` (no orders or order-portal module); `apps/api/schema/` (no `order.schema.graphql`); `core/{activity/{types,metadata},permissions/{permissions,roles}}.constants.ts`; `billing/entitlements/can-submit-order.ts` (stub); `invitations/queries/invitation-by-token.ts` (the cited token-auth pattern — exists, reusable); `apps/api/src/app/build-app.ts` + rate-limit infra; `apps/web/src` (static marketing, no urql/graphql/portal); `packages/email/definitions.ts` (no order_invite template); `plan-catalog.ts` (`partner_orders_per_event` defined, unenforced).

## Spec/task implementation matrix

14 Missing, 3 Implemented (precondition/absence confirmations), 2 Partial (reserved-but-unwritten enum seams):

| Item | Status | Evidence |
|---|---|---|
| Public token-authenticated portal surface (route group + `portalOrder` query + 7 portal* mutations) | Missing | none exist (DIFF-1) |
| Consumes 0032 `order_portal_tokens` (hash-at-rest verify) + orders/allocations + `order_id` FKs | Missing | 0032 unbuilt (DIFF-2) |
| `partner_contact` activity actor value + order-level `actor_label` | Missing | `activityActorTypeValues=['user','system']` (DIFF-3) |
| Portal-editable custom-field path (`portal_editable` config) | Missing/Partial | 0026 didn't expose `portal_editable` controls (DIFF-4) |
| Portal-created attendees (`source=order_portal`, `order_id`, default pending) | Partial | `source` enum *includes* `order_portal` but it's never written; `attendees.order_id` absent |
| Portal item requests (pending within allocation; `assigned_item.requested` activity) | Partial | status enum has pending/declined/revoked; `assigned_items.order_id` absent; no `assigned_item.requested` type |
| Activity metadata denylist rejects token/hash/url | Implemented | `core/activity/metadata.ts:5-21` (precondition satisfied) |
| No portal uploads (Non-Goal); no portal RBAC keys (Non-Goal) | Implemented | trivially satisfied by absence (token is the only credential) |

## Implementation vs spec differences

DIFF-1…DIFF-4 are all "spec requires X; code has nothing", **expected for a draft spec hard-blocked by 0032**:
- **DIFF-1/DIFF-2 — portal API + frontend + 0032 dependency tables all absent.** Per the owner directive these are real gaps, but the blocker is a **genuine, explicitly-named cross-spec dependency (0032)** — so the correct action is **build 0032 first**, not build the portal against a missing foundation.
- **DIFF-3 — `partner_contact` actor type absent** (`activityActorTypeValues=['user','system']`); needed so portal activity is attributable. Resolve the spec's actor Open Question when implementing.
- **DIFF-4 (unclear) — No `portal_editable` custom-field config** (0026 intentionally didn't expose it). Needs a config-path decision.

## Code quality findings

### Critical / High / Medium — none (no portal code).

### Low
- **CQ-1 (dead-code) — `canSubmitOrder` no-op stub** (a 0032 dependency gap, not a 0033 defect).
- **CQ-2 (dead-code) — `order_portal` attendee source + assigned_item pending/declined/revoked statuses are reserved-but-unwritten** forward seams. Become live when 0032/0033 land.

## Test coverage findings

- **Existing:** none for the portal.
- **Missing:** everything — and when built, the **external-access isolation suite must be a merge gate** (single-order token scoping with zero workspace/event leakage; enumeration-safe failures; `requireAuth` never satisfied by a portal token; dedicated rate-limit buckets + portal-origin allowlist; token/referrer/path redaction; concurrent-submit allocation under a per-order advisory lock).

## Dead code and duplication

- Reserved-but-unwritten enum seams (CQ-2). The `invitation-by-token` token-auth pattern is a reusable precedent for portal token verification.

## Readability, comments, and JSDoc

- N/A (no portal code). `assigned-items.ts` correctly comments that order columns are intentionally absent.

## Security, permissions, and data consistency

All **Low / gap-by-absence** — these are the requirements to implement with extreme care (and are why this must not be rushed):
- **SEC-1 (external-access):** the entire unauthenticated portal boundary is unbuilt — **the most security-sensitive part of the spec.** When built: strictly token-scoped to a single order/partner, zero workspace-data leakage, hash-at-rest token, expiry/rotation, rate limiting, no enumeration; `requireAuth` must never be satisfiable by a portal token; never broaden `DASHBOARD_ORIGIN`.
- **SEC-2 (data-consistency):** allocation/over-allocation concurrency safety (per-order advisory lock on submit; multiple contacts share one token and could race) — unbuilt.
- **SEC-3 (authorization):** the `order.*`/`order.portal.*` keys 0032 should define are absent — a **0032 gap**, not a 0033 violation (0033 correctly adds no portal RBAC keys).

## Recommended action plan

1. **Must fix before production:** **0033 is not startable — build 0032 first** (orders model, portal-token table, allocations, `order_id` FKs, review queues). The portal's unimplemented ACs are blocked by this named cross-spec dependency. Then resolve the spec's blocking Open Questions (below) before task planning.
2. **Should fix soon (when implemented):** make the external-access isolation suite a **merge gate** (token scoping / no leakage / enumeration-safe / dedicated rate-limit + origin allowlist / redaction); enforce allocation under a per-order advisory lock on submit (block, don't silently approve, over-allocation) with a concurrent-submit test.
3. **Nice to have:** none until the foundation lands.
4. **Spec/documentation updates:** add a prominent **precondition banner** to 0033 ("cannot start until 0032 lands the order + portal-token data model"); record the `partner_contact` actor decision; note that the activity metadata denylist (token/hash/url) is already in place.

## Open questions for Gijs

> **All open questions resolved 2026-06-17.** Decisions are recorded in [the overall summary](0000-overall-validation-summary.md#resolved-decisions-2026-06-17-owner) (§Resolved decisions); the questions below are retained as the record of what was decided.


1. **Sequencing:** confirm **0032 is scheduled first** — 0033 cannot begin until the order + portal-token model exists.
2. **Public surface (spec Open Question):** token-auth route group inside `apps/dashboard` vs a small standalone public app vs extending `apps/web`? (Changes routing, CORS/CSRF, rate-limiting, client architecture.)
3. **Transport (spec Open Question):** token-scoped GraphQL subset vs dedicated public REST routes?
4. **Portal-editable fields (spec Open Question):** add a config UI/API for `portal_editable` custom fields, or a backend default? (0026 didn't expose these controls.)
5. **Partner-contact actor:** add `partner_contact` to the actor set with order-level `actor_label` (deferring `actor_partner_contact_id`), or per-contact tokens (a larger 0032 token-model change)?
6. **Deadline behavior:** does a past `deadline_at` block portal edits/submit, or only warn (and does 0032 reopen extend it)?
