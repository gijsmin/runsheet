# Validation: 0020 - Billing and Subscription MVP

Source spec: `./docs/specs/0020-billing-and-subscription-mvp.md`
Task dir: `./docs/tasks/0020-billing-and-subscription-mvp/` (25 tasks)

## Status

- Implementation status: **Complete**
- Confidence: **High**
- Risk level: **Medium**

Verification: typecheck/lint/unit PASS (incl. `packages/billing/*` + ~50 dashboard billing lib tests); `apps/api` integration PASS incl. `stripe-webhook.integration.test.ts`, `stripe-mutations.integration.test.ts`, `stripe-subscription-management.integration.test.ts`; `packages/database` integration PASS incl. `billing-action-outbox.repo.integration.test.ts`, `workspace-billing.repo.integration.test.ts`.

This is a large, well-built spec. **Webhook idempotency is strong** (`stripe_events` UNIQUE + ON CONFLICT branches + advisory xact lock; stable Stripe idempotency keys per row/operation; DB re-read guards make every Stripe-mutating path replay-safe — confirmed by tests). Authorization, raw-body signature verification, and secret redaction are correct. The Medium risk comes from **two consistency gaps**: the billing-action outbox has **no poller fallback** (a swallowed publish can leave a deactivated workspace's subscription never cancelled → continued charging), and there is **no out-of-order guard** on subscription-state webhook sync. One Low contract issue (decodable invoice cursor).

## Scope reviewed

`schema/{workspace-billing,stripe-events,billing-action-outbox}.ts` + repos; `packages/billing/src/**` (plan-catalog, stripe-client, outbox dispatch/handlers/worker, sync-billing-summary, redact-stripe-error, over-limit); `apps/api/src/modules/billing/**` (webhook route+process+dispatch+13 handlers, 5 mutations incl. change-plan subdir, queries, helpers incl. idempotency/invoice-cursor/billing-email-enqueue/publish-billing-action-requested, activity); `workspaces/mutations/deactivate-workspace.ts`; `core/permissions/*`; `app/{build-app,security/csrf,config/stripe}.ts`; `apps/worker/src/{handlers/billing-action-requested,billing/start}.ts`; `packages/email` billing templates + catalog; dashboard `modules/workspaces/billing/**` + routes; tests above.

## Spec/task implementation matrix

All AC1–AC38 **Implemented**, except AC15 **Different** (CSP disabled) and the out-of-order-guard row **Missing**. Highlights:

| Item | Status | Evidence | Notes |
|---|---|---|---|
| AC1: PLAN_CATALOG server-side single source of truth | Implemented | `plan-catalog.ts:128-263` | matches spec grid; locked by test |
| AC2: 3 tables + indexes + free backfill | Implemented | `schema/{workspace-billing,stripe-events,billing-action-outbox}.ts` | partial UNIQUEs on customer/subscription/schedule |
| AC5: `/webhooks/stripe` raw-body verify + idempotency + CSRF-exempt; failed retryable | Implemented | `routes/webhook.ts:16-23`; `process.ts:29-68` ON CONFLICT; `csrf.ts:11` | advisory xact lock for pending contention |
| AC6: all webhook events handled | Implemented | `webhook/dispatch.ts:21-35` (13 types) | |
| AC7: 5 permission keys seeded (Owner=all, Admin excludes manage/change_plan/open_portal) | Implemented | `permissions.constants.ts:44-48`; `roles.constants.ts:15-31` | |
| AC10–AC12: checkout / portal / cancel / reactivate | Implemented | `start-workspace-checkout.ts`, `open-...-portal.ts`, cancel/reactivate | FREE/ENTERPRISE rejected |
| AC14: hybrid activity logging, no Stripe IDs | Implemented | `activity.ts:6-97` (typed helpers exclude Stripe IDs) | |
| AC15: CSP enabled; js.stripe.com not in allowlist | **Different** | `build-app.ts:46` `contentSecurityPolicy:false` | CSP disabled (DIFF-3, coordinated with 0018) |
| AC16/17: deactivate enqueues cancel via outbox; restore no auto-reactivate | Implemented | `deactivate-workspace.ts:59-90` (in-tx enqueue + post-commit publish) | durability caveat — DIFF-1/SEC-5 |
| AC29/31/32: paid→paid via changePlan; Pro→Scale immediate `always_invoice`; Scale→Pro Subscription Schedule + `pending_*` | Implemented | `get-or-create-stripe-customer.ts:38-43`; `apply-stripe-change.ts:33-93` | |
| AC34: pending-webhook poll 2s up to 60s | Implemented | `checkout-return-poller.ts` | |
| AC38: outbox drained for post-commit only | **Different** | `apps/worker/.../billing/start.ts:13-21` poller removed, Valkey-stream trigger only | DIFF-1 |
| Webhook idempotency (replay no-op, failed-retry, pending-lock) | Implemented | `stripe-webhook.integration.test.ts:180,221,279` | strong coverage |
| Out-of-order webhook ordering guard | **Missing** | `workspace-billing/subscription.ts` no event-timestamp guard | CQ-2 (latent, not spec-required) |
| Secrets never logged; Stripe errors redacted | Implemented | `redact-stripe-error.ts` | |

## Implementation vs spec differences

- **DIFF-1 — Billing-action outbox is stream-trigger-only (poller removed).** Spec AC38 described a draining worker; code processes rows only via the `billing.action.requested.v1` Valkey stream handler, and `publishBillingActionRequested` **swallows** publish failures (`manualRecoveryRequired=true`). *Spec outdated* (matches the repo-wide Valkey migration) — but the durability gap is real (SEC-5). Update spec wording + add a backstop.
- **DIFF-2 — Webhook handlers call `recomputeOverLimit` (0022 code).** Spec said 0020 doesn't write `over_limit` "until 0022 ships." 0022 is shipped, so this is expected. *Spec clause historical.*
- **DIFF-3 — API CSP is `false` (disabled).** Spec AC15 said CSP enabled. *Both acceptable* — the API serves GraphQL/REST not dashboard HTML; CSP ownership is an open 0018/dashboard coordination item. Track there, not 0020.
- **DIFF-4 — Canonical route slug is `plans`** (`upgrade` is a redirect alias), spec said the slug "stays `upgrade`." *Both acceptable* — cosmetic; header reads "Plans & pricing", gating correct.
- **DIFF-5 — Stripe env vars in root `.env.example`, required only in production.** *Spec path outdated.*
- **DIFF-6 — `billing/activity.ts` calls core `recordActivity` directly** (typed helpers, not a distinct enforcement layer). *Both acceptable* — type signatures structurally exclude Stripe IDs.

## Code quality findings

### Critical / High — none.

### Medium
- **CQ-2 (bug, *verified*) — No out-of-order guard on subscription-state webhook sync.** Stripe doesn't guarantee delivery order; `syncStripeSubscription`/`setSubscriptionStatusFromStripe`/`downgradeToFreeFromStripe` apply the event payload **unconditionally** with no recency comparison (`subscription.ts:188-296`; `dispatch.ts:72-77` passes the event-payload snapshot, no live re-fetch). An older `customer.subscription.updated` delivered after a newer one (delayed retry) overwrites newer plan/status/period with stale values. The summary path's `expected*Id` checks are *identity* guards, not recency guards. **Impact:** transient incorrect plan/status/`current_period_end` (wrong plan limits / resurrected past_due) until the next correctly-ordered event re-syncs; self-healing, low frequency. **Rec:** persist the last-applied Stripe `event.created` and skip events predating it (`WHERE last_event_at < :eventCreated`); add an out-of-order integration test. *Spec doesn't require it (relies on SDK 5-min tolerance) — hardening.* Medium refactor.

### Low
- **CQ-1 (security, *verified*) — Invoice cursor/node id is base64-only (decodable).** Spec §workspaceBillingInvoices: "the client must never receive raw Stripe invoice/customer/subscription IDs as standalone fields or cursors." `invoice-cursor.ts:33-52` does `base64url(JSON.stringify({k,i:stripeInvoiceId}))` with no HMAC/encryption, so `in_...` is recoverable from the cursor and `Invoice.id`. Low real severity (spec §Token Handling classes Stripe IDs low-sensitivity; hosted invoice URLs already exposed) but a contract-intent violation. **Rec:** HMAC/encrypt the cursor with `TOKEN_SECRET` (mirroring the idempotency-hash pattern), or amend the spec to "obfuscated, not opaque." Small change.
- **CQ-3 (readability) — `classify→stripe→persist` releases the FOR UPDATE lock between phases in changePlan.** The lock acquired in `classify-change.ts:11-53` provides no cross-phase protection (Stripe call runs unlocked; `persist-change.ts` re-locks + re-reads + short-circuits if already applied). Safe via stable idempotency keys. **Rec:** drop the decorative FOR UPDATE in classify (plain read) or comment it. Small change.
- **CQ-4 (performance) — `recomputeOverLimit` runs inside the webhook transaction.** `customer.subscription.updated/deleted` handlers do a full workspace usage scan synchronously inside the webhook tx, lengthening lock hold for large workspaces. **Rec:** move recompute to the existing 0022 reconciliation worker/outbox rather than the hot webhook path. Medium refactor.

## Test coverage findings

- **Existing (strong):** `stripe-webhook.integration.test.ts` (raw-signature verify, invalid/missing sig → 400, duplicate → 200 side-effects-once, failed → retry → processed with redacted errors, pending-lock contention via real `pg_advisory_xact_lock`, all subscription transitions); `stripe-mutations.integration.test.ts` (checkout customer reuse + exactly-one-customer race + permission/enumeration + deactivated); `stripe-subscription-management.integration.test.ts` (change-plan immediate/scheduled + pending_* + stable idempotency keys + replay-safe); `billing-action-outbox.repo.integration.test.ts` (claim/retry/lease/no-double-claim); `packages/billing` unit tests; ~50 dashboard lib tests.
- **Missing:** **out-of-order webhook** test (CQ-2 — would fail today); concurrent webhook + user mutation race on the same billing row; a test that the invoice cursor is non-decodable (it isn't — CQ-1); a test that `publishBillingActionRequested` failure leaves the outbox row recoverable (DIFF-1/SEC-5 durability path unverified).
- **Weak:** the pending-lock test holds the advisory lock from the test's own tx rather than a genuine concurrent handler (adequate proxy).
- **Recommended:** out-of-order event B-then-A integration test (motivates CQ-2); cancel-racing-webhook concurrency test; cursor-opacity test if CQ-1 fixed.

## Dead code and duplication

- **Not dead (correctly annotated):** the entitlements layer + over-limit worker under `apps/api/.../billing` and `packages/billing` are 0022 code (`@public` forward-seam annotations are correct; 0022 is shipped).
- `billing-emails.ts` is an acceptable barrel over the real `billing-email-enqueue.ts`. Minor `recomputeOverLimit` call duplication across two webhook handlers (ties to CQ-4).

## Readability, comments, and JSDoc

- `classify-change.ts:11-53` — comment that the lock is read-only and cross-phase safety relies on idempotency keys + the persist re-read (CQ-3).
- `upgrade.tsx:21-30` — note the canonical slug is `plans` and `upgrade` is a backward-compatible alias (DIFF-4).

## Security, permissions, and data consistency

- **SEC-1 (external-access) — Low:** raw Stripe invoice id recoverable from the cursor (CQ-1). HMAC/encrypt or formally accept (low-sensitivity).
- **SEC-2 (authorization) — Low/positive:** all 5 mutations + queries gate via `requireWorkspacePermission` with correct keys; read-only viewers can't mutate; cross-ws → NOT_FOUND (enumeration-safe). Tested.
- **SEC-3 (csrf-session-token) — Low/positive:** webhook CSRF + origin exempt, verified via SDK `constructEvent` (5-min tolerance) on the raw body; secrets never logged; Stripe errors redacted (URLs + `cus_/sub_/evt_/in_/pi_/pm_/ch_/card_`). (CSRF currently report-only per 0021 rollout.)
- **SEC-4 (idempotency) — Low/positive:** `stripe_events` dedup + ON CONFLICT + advisory xact lock; stable Stripe idempotency keys per row/operation (`billing:cancel-at-period-end:<row.id>`; mutations key on workspace+subscription+price/schedule); persist short-circuits when already applied. **Strong.** Only residual is ordering (CQ-2), a separate concern.
- **SEC-5 (data-consistency) — Medium:** state change + outbox + activity in one tx and triggers published post-commit, but a **swallowed Pub/Sub publish leaves a committed `billing_action_outbox` row never processed** (no poller fallback). For workspace-deactivation cancel, a missed publish means the **Stripe subscription is never cancelled → continued charging** until manual recovery. `deactivate-workspace.ts:36-90`; `publish-billing-action-requested.ts:34-52`; `apps/worker/.../billing/start.ts:13-21`. **Rec:** confirm an ops alert fires on `manualRecoveryRequired=true`, or add a low-frequency reconciliation sweep over stale pending/failed outbox rows.

## Recommended action plan

_Owner directive 2026-06-17: where the spec requires something, do it — no MVP exclusions. Dispositions below reflect that; code lands separately (this pass is validation-only)._

1. **Must fix (do now):**
   - **SEC-5 / DIFF-1 — restore the outbox durability the spec (AC38) promises.** Add a low-frequency **reconciliation sweep** over stale `pending`/`failed` `billing_action_outbox` rows that re-publishes/re-dispatches them, so a swallowed Pub/Sub publish can never leave a deactivated workspace's Stripe subscription uncancelled (continued charging). Also wire an ops alert on `manualRecoveryRequired=true`. (Restoring the draining guarantee — not just alerting — is what AC38 requires.)
   - **CQ-1 / SEC-1 — meet the spec's "never expose raw Stripe IDs as cursors" contract.** HMAC-sign or encrypt the invoice cursor/node-id payload (mirror the existing idempotency-hash pattern) so the raw `in_…` is not recoverable. (No spec amendment — implement the opacity the spec mandates.)
2. **Should fix soon (hardening beyond spec):** CQ-2 — add an out-of-order subscription-event guard (last-applied `event.created` timestamp) + an out-of-order integration test. *(The spec is silent on ordering, so this is hardening, not a spec requirement — but it's a real consistency gap.)*
3. **Nice to have:** CQ-4 (move recompute off the webhook tx onto the 0022 reconciler), CQ-3 (clarify/drop the decorative classify lock), concurrent-webhook-vs-mutation test.
4. **Spec/documentation updates:** DIFF-1 (push-trigger model / poller removed — but keep the durability sweep above), DIFF-2 (over_limit now written by shipped 0022), DIFF-3 (CSP disabled — owned by 0018/dashboard), DIFF-4 (`plans` slug + `upgrade` redirect), DIFF-5 (root `.env.example` + production-only Stripe vars).

## Open questions for Gijs

_Resolved 2026-06-17 (owner: do what the spec requires, no MVP exclusions):_

1. **SEC-5 / DIFF-1 — RESOLVED: restore durability.** Add the reconciliation sweep + ops alert (must-fix §1). The spec's AC38 draining guarantee must hold; an alert alone is insufficient.
2. **CQ-1 / SEC-1 — RESOLVED: enforce opacity.** Sign/encrypt the invoice cursor (must-fix §1) to meet the spec's no-raw-Stripe-IDs contract; do not relax the spec.
3. **CQ-2 — RESOLVED: should-fix hardening.** The spec doesn't mandate ordering protection, so the out-of-order guard is recommended hardening (§2), not a must-fix. (Genuine consistency gap; self-heals on the next event.)
4. **DIFF-3 (CSP ownership)** — the only remaining coordination item: confirm whether enabling production CSP is owned by 0018 or a dashboard-level CSP task, so AC15 can be marked satisfied/re-scoped. (Carried to the Phase 8 cross-cutting summary.)
