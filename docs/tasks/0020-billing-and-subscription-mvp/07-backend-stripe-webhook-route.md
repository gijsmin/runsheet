# 07. Backend Stripe webhook route + handlers

## Goal

Add the `POST /webhooks/stripe` REST route, verify Stripe signatures
on the raw request body (the Stripe SDK enforces a default 5-minute
signature timestamp tolerance), and implement the per-event
handlers for the seven listed webhook events. Persist processed event
IDs for idempotency with the precise ON CONFLICT behavior locked in
the spec (`processed` → 200; `failed` → reset to `pending` and
retry; `pending` → 5xx so Stripe retries).

## Dependencies

- Task 02 (`stripe_events` table).
- Task 05 (Stripe SDK installed).
- Task 21 from spec 0021 CSRF hardening — coordinate so the
  `/webhooks/stripe` path is on the CSRF-exempt list. If 0021 has
  not yet shipped, document the dependency in the PR and ship the
  exemption as a temporary in-route bypass that is removed when
  0021 lands.

## Scope

### REST route

Add `POST /webhooks/stripe` as a billing module Fastify route plugin
(for example `apps/api/src/modules/billing/routes/webhook.ts`) and
register it through the repo's central HTTP route aggregator:

- **Disable Fastify's content-type parser** for this route only.
  Stripe signature verification requires the raw request body, not
  a parsed JSON.
- The route is CSRF-exempt per 0021's exempt-path list (or the
  temporary in-route bypass mentioned above).
- The route does NOT require authentication.
- `build-app.ts` should only own shared middleware and the CSRF
  exemption plumbing. Do not put domain-specific billing route logic
  directly in `build-app.ts` unless the repo's route aggregator cannot
  support the raw-body parser requirement.

### Handler

For each request:

1. Read raw body bytes from the request.
2. Read `Stripe-Signature` header.
3. Call `stripe.webhooks.constructEvent(rawBody, signature, env.STRIPE_WEBHOOK_SECRET)`
   to verify the signature. The SDK enforces a default 5-minute
   timestamp tolerance and rejects expired or mismatched
   signatures. On failure, return HTTP 400 with a generic message.
   **Do not apply any additional event-age cutoff** — Stripe
   retries with fresh signatures and the SDK already rejects
   stale ones.
4. Attempt to insert a new row into `stripe_events`:
   `stripe_event_id`, `event_type`, `processing_status='pending'`.
   Use `ON CONFLICT (stripe_event_id) DO NOTHING ... RETURNING`
   to determine the next branch:
   - **No conflict (new row)** → proceed to dispatch.
   - **Conflict, existing row `processing_status='processed'`** →
     return HTTP 200 immediately (idempotent replay).
   - **Conflict, existing row `processing_status='failed'`** →
     reset the row to `processing_status='pending'` (clear
     `processed_at` and `error_message_redacted`), then proceed
     to dispatch. This is the retry path.
   - **Conflict, existing row `processing_status='pending'`** →
     another invocation owns the row. Acquire a Postgres advisory
     lock keyed on `stripe_event_id`; if not acquired, return
     HTTP 5xx so Stripe retries with backoff. Do not silently
     drop the event.
5. Dispatch to the per-event handler inside a DB transaction.
6. On success: mark `processed_at = now()`,
   `processing_status = 'processed'`. Return HTTP 200.
7. On handler failure: mark `processing_status = 'failed'` and
   persist `error_message_redacted`. Return HTTP 500 so Stripe
   retries; the next retry takes the failed → pending branch
   above.
8. Steps 4–6 run inside a single DB transaction so partial state
   is never persisted.

### Per-event handlers

| Event type | Handler logic |
|---|---|
| `checkout.session.completed` | Look up workspace by `event.data.object.metadata.workspaceId`. Update `workspace_billing`: `stripe_subscription_id`, `plan_key` (from session metadata), `billing_interval` (from session metadata), `subscription_status` based on subscription's status ('active' typical), `current_period_end`. Write `billing.subscription_started` activity row (metadata: `{ plan_key, interval }`). Enqueue `system.billing.subscription_started.v1` email through the 0010 outbox; respect 0019 preferences (configurable). |
| `customer.subscription.created` | Same as `checkout.session.completed` when not preceded by it (rare, defense-in-depth). |
| `customer.subscription.updated` | Sync `subscription_status`, `current_period_end`, `cancel_at_period_end`, `plan_key`, `billing_interval` from the event payload. Detect Stripe-originated plan changes by comparing pre-update plan_key with post-update; if changed and not already recorded by `changeWorkspaceSubscriptionPlan`, write `billing.plan_changed` activity row (metadata: `{ from_plan_key, to_plan_key, from_interval, to_interval, effective_at }`). If this event applies a previously scheduled phase change (Stripe Subscription Schedule advancing into the target phase), clear `pending_plan_key`, `pending_interval`, `pending_effective_at`, `stripe_subscription_schedule_id` and do not duplicate the future-effective plan-changed activity that was written when the schedule was created. |
| `customer.subscription.deleted` | Downgrade to Free at period end: set `plan_key='free'`, `subscription_status='free'`, clear `stripe_subscription_id`, `billing_interval`, `current_period_end`, `cancel_at_period_end`. Write `billing.subscription_canceled` activity row and enqueue `system.billing.subscription_canceled.v1` only if not already written/notified by `cancelWorkspaceSubscription` or another already-recorded cancellation path. |
| `invoice.payment_succeeded` | Structured log only (`billing.invoice_payment_succeeded`). No activity row. Enqueue `system.billing.payment_succeeded.v1` email (configurable per 0019). |
| `invoice.payment_failed` | Update `workspace_billing.subscription_status = 'past_due'`. Structured log only (`billing.invoice_payment_failed`). Enqueue `system.billing.payment_failed.v1` email (mandatory per 0019). |
| `customer.updated` | Structured log only. No state change. |

Workspace lookup rules:

- `checkout.session.completed` uses
  `event.data.object.metadata.workspaceId` from the Checkout Session,
  then verifies the session customer matches or can be persisted to
  that workspace.
- Customer / subscription / invoice events look up the workspace by
  `stripe_customer_id` or `stripe_subscription_id` via the partial
  UNIQUE indexes, depending on which identifier the event payload
  reliably contains.
- If no workspace matches, skip the event and mark processed
  (defensive — the event arrived for a customer / subscription we
  don't track).

### Activity wrapper

Create a small `apps/api/src/modules/billing/activity.ts` that
wraps `recordActivity` calls for billing types. The wrapper enforces
the no-Stripe-IDs rule at the type level (the wrapper's function
signature accepts only `plan_key`, `interval`, `cancel_at_period_end`,
`from_plan_key`, `to_plan_key`, `from_interval`, `to_interval`,
`effective_at` and never accepts a Stripe ID).

## Non-scope

- Cancel/reactivate mutations (task 08) — these write activity via
  the wrapper but are separate flows from webhook handling.
- Email template registration (task 09).
- Frontend changes (task 13+).

## Implementation Notes

- Set Fastify's `BODY_LIMIT_BYTES` per-route if Stripe payloads
  exceed the default (1 MB default; Stripe events are usually
  well under). Use Stripe Dashboard's event-payload-size docs.
- The raw-body requirement is the most common cause of signature-
  verification bugs. Add a regression test that posts a known-good
  Stripe event payload + signature against the actual production
  parser-disabled route.
- Stripe sends retries with exponential backoff for HTTP 5xx
  responses; HTTP 4xx is treated as "stop retrying". Match the
  conventions:
  - 200: success
  - 400: invalid signature
  - 500: handler error (retry)
- No additional event-age cutoff is applied beyond the Stripe
  SDK's default 5-minute signature timestamp tolerance. Stripe
  retries with fresh signatures, so legitimate delayed retries
  succeed.
- `customer.subscription.created` must be idempotent relative to
  `checkout.session.completed`: if the same Stripe subscription is
  already linked to the workspace, update missing fields if needed
  but do not duplicate `billing.subscription_started` activity or
  email.
- `customer.subscription.updated` must be idempotent relative to
  `changeWorkspaceSubscriptionPlan`: immediate updates usually find
  the local row already changed, and scheduled phase-boundary updates
  match `pending_*`. In both cases, do not double-write
  `billing.plan_changed`.
- Log `error_message_redacted` is, well, redacted: never persist
  raw event payloads. The log captures the event type, the
  `stripe_event_id_hash` (HMAC), and the error message stripped of
  any payload-derived strings.

## Likely Files / Modules

- `apps/api/src/modules/billing/routes/webhook.ts` (new — Fastify
  plugin)
- `apps/api/src/modules/billing/routes.ts` (new — registers billing
  REST routes, if that is the current module pattern)
- `apps/api/src/core/http/routes.ts` (or current route aggregator;
  register the billing route plugin)
- `apps/api/src/modules/billing/webhook/dispatch.ts` (new)
- `apps/api/src/modules/billing/webhook/handlers/checkout-session-completed.ts` (new)
- `apps/api/src/modules/billing/webhook/handlers/subscription-created.ts` (new)
- `apps/api/src/modules/billing/webhook/handlers/subscription-updated.ts` (new)
- `apps/api/src/modules/billing/webhook/handlers/subscription-deleted.ts` (new)
- `apps/api/src/modules/billing/webhook/handlers/invoice-payment-succeeded.ts` (new)
- `apps/api/src/modules/billing/webhook/handlers/invoice-payment-failed.ts` (new)
- `apps/api/src/modules/billing/activity.ts` (new wrapper)
- `apps/api/src/app/build-app.ts` (CSRF exemption / raw-body support
  only if required by existing middleware wiring)

## Acceptance Criteria

- `/webhooks/stripe` route exists, accepts raw body, verifies
  Stripe signature.
- Replay protection: the Stripe SDK rejects expired signatures via
  its default 5-minute timestamp tolerance; no additional
  event-age cutoff is applied by the handler.
- Idempotency: duplicate `processed` events return HTTP 200 with
  no side effects; duplicate `failed` events reset to `pending`
  and retry; duplicate `pending` events under concurrent
  processing return HTTP 5xx so Stripe retries with backoff.
- All seven listed events have working handlers with documented
  side effects.
- Handler failures mark `processing_status='failed'` and return
  HTTP 500 so Stripe retries.
- Workspace lookup misses are handled gracefully (skip event, mark
  processed).
- Activity wrapper enforces no-Stripe-IDs at the type level.
- All side effects run inside a single transaction with the
  `stripe_events` row update.
- CSP / CSRF exemption is in place (CSRF via 0021's exempt list).

## Test Expectations

- Backend integration tests with a mocked Stripe SDK + raw-body
  payloads:
  - Valid signature + each of the seven event types → correct side
    effects, correct activity rows (or structured logs).
  - Invalid signature → 400 from `constructEvent`.
  - Expired signature (older than the SDK's tolerance) → 400.
  - Duplicate event with `processing_status='processed'` → 200,
    no reprocessing.
  - Duplicate event with `processing_status='failed'` → row reset
    to `pending`, handler retries, success on second attempt.
  - Duplicate event with `processing_status='pending'` + advisory
    lock contention → 5xx (Stripe retries).
  - Handler failure → 500 (Stripe will retry; retry succeeds).
  - Unknown event type → 200 (logged but not erroring).
  - Customer not found → 200 (gracefully skipped).
- Tests assert that activity metadata contains no Stripe IDs and
  passes the existing activity-metadata denylist.

## Permission / Security Notes

- Webhook signature verification is the **single highest blast-
  radius mistake risk** in this spec (per 0020 §Risk Register).
  Add a CI check or smoke test that verifies the raw-body parsing
  works end-to-end against the production Fastify config.
- Never log raw event payloads or Stripe IDs in logs that aren't
  HMAC-hashed.
- The webhook secret is server-side only.

## Activity Logging Notes

- Four activity types are written here through the billing-
  activity wrapper: `billing.subscription_started`,
  `billing.subscription_canceled`, `billing.subscription_reactivated`
  (the latter from task 08, not this task), `billing.plan_changed`.
- Three structured-log-only events: `billing.invoice_payment_succeeded`,
  `billing.invoice_payment_failed`, `billing.webhook_processed`.
  These are NOT written to activity_log.

## Handoff Notes

- Task 08 reuses the activity wrapper for the cancel/reactivate
  mutations.
- Task 09 registers the email templates that handlers enqueue.
- Task 12 includes Stripe CLI documentation for local-dev webhook
  testing.
