# 12. Backend tests + Stripe CLI setup

## Goal

Comprehensive backend test coverage for billing mutations, webhook
handlers, lifecycle wiring, and activity logging. Plus
documentation for using the Stripe CLI to test webhooks locally.

## Dependencies

- Tasks 05–10, 22, and 23 (everything that needs testing).

## Scope

### Backend integration tests

Under `apps/api/src/modules/billing/__tests__/` and
`apps/api/src/modules/billing/**/*.integration.test.ts`:

- **planCatalog**: returns the locked four-plan catalog with
  correct prices, limits, and features (snapshot test).
- **workspaceBilling**:
  - Owner reads successfully.
  - Admin reads successfully.
  - Lesser roles return `FORBIDDEN`.
  - Cross-workspace ID returns `NOT_FOUND`.
  - Paid workspace maps mocked Stripe summary fields
    (`billingEmail`, payment method brand/last4/expiry,
    `nextPaymentAttemptAt`).
  - Stripe summary fetch failure returns core billing state with null
    summary fields and a redacted warning.
- **workspaceBillingUsage**:
  - Counts match server-side state.
  - Per-event "largest" computation is correct.
- **workspaceBillingInvoices**:
  - Free / no-customer workspaces return an empty connection.
  - Paid workspaces fetch mocked Stripe invoices with default
    `first=10`, max `first=25`, `first + 1` pagination, and opaque
    cursors.
  - Invalid cursor returns `INVALID_INPUT`.
  - GraphQL responses do not expose raw Stripe invoice, customer, or
    subscription IDs as standalone fields or cursors. Hosted invoice
    / PDF URLs returned by Stripe are allowed.
- **startWorkspaceCheckout** (mocked Stripe SDK):
  - Lazily creates Stripe customer if absent.
  - Returns checkout URL with correct params.
  - Rejects FREE / ENTERPRISE with `INVALID_INPUT`.
  - Rejects on deactivated workspace.
  - Permission gate enforced.
  - Concurrent calls: only one customer created (lock test).
- **openWorkspaceBillingPortal**:
  - Returns portal URL when customer exists.
  - Returns `INVALID_INPUT` when no customer.
  - Permission gate enforced.
- **cancelWorkspaceSubscription**:
  - Stripe API called with `cancel_at_period_end: true`.
  - Local state updated; activity row written.
  - `INVALID_INPUT` when no subscription.
  - Stripe failure rolls back local update.
- **reactivateWorkspaceSubscription**:
  - Stripe API called; activity row written.
  - `INVALID_INPUT` when not pending-cancel.
- **Webhook handlers** (mocked Stripe SDK + raw-body payloads):
  - Valid signature + each of seven event types → correct side
    effects, correct activity rows / structured logs.
  - `customer.subscription.created` after
    `checkout.session.completed` for the same subscription does not
    duplicate subscription-started activity or email.
  - `customer.subscription.updated` after
    `changeWorkspaceSubscriptionPlan` does not duplicate
    `billing.plan_changed`; scheduled phase-boundary webhook clears
    `pending_*` without a second plan-changed activity row.
  - `customer.subscription.deleted` after an in-app cancel does not
    duplicate subscription-canceled activity or email; Stripe-originated
    deletes still notify once.
  - Invalid signature → 400.
  - Expired signature older than the Stripe SDK tolerance → 400 from
    `constructEvent`. No additional event-age cutoff exists.
  - Duplicate event with `processing_status='processed'` → 200,
    idempotent, no side effects.
  - Duplicate event with `processing_status='failed'` → row resets
    to `pending`, handler retries, success on second attempt.
  - Duplicate event with `processing_status='pending'` and lock
    contention → 5xx so Stripe retries.
  - Handler failure → 500, `processing_status='failed'`.
  - Unknown event type → 200, logged.
  - Customer not found → 200, gracefully skipped.
- **createWorkspace extension**: new workspace has a
  `workspace_billing` row with `plan_key='free'`.
- **deactivateWorkspace extension**: `billing_action_outbox` row
  written when applicable; no Stripe call is made inside the
  mutation; Stripe failure in the worker does not roll back
  deactivation.
- **billing_action_outbox worker**: claim / success / failure /
  backoff / exhaustion / stale-processing reclaim behavior covered.
- **restoreWorkspace**: no Stripe API call; subscription state
  unchanged.
- **Activity assertions**: every billing activity row passes the
  metadata denylist; no Stripe IDs present.
- **Permission assertions**: each of the five new permission keys
  gates the corresponding mutation/query.

### Stripe CLI documentation

Update `docs/dev/operating-manual.md` (or add a new short doc
`docs/dev/billing.md`) covering:

- Stripe CLI install: `brew install stripe/stripe-cli/stripe` or
  equivalent.
- Local-dev webhook forwarding:
  `stripe listen --forward-to localhost:4000/webhooks/stripe`.
- Triggering test events: `stripe trigger checkout.session.completed`
  (and the other six supported events).
- Stripe test-mode API keys location.
- Test-mode webhook secret rotation (different from production
  secret; surfaced by `stripe listen` output).

### Operational recovery notes

Document, but do not implement in this task, the operator recovery
queries for:

- Identifying `workspace_billing` rows with a paid subscription and
  `last_synced_at` older than 24h.
- Finding deactivated workspaces with an active subscription where
  no `cancel_subscription_at_period_end` outbox row has succeeded.
- Finding `billing_action_outbox` rows in `exhausted` and deciding
  whether to reset `attempts` / `next_retry_at` / `status` or cancel
  manually in Stripe.

A scheduled reconciliation job is out of scope for 0020 and should be
its own follow-up spec/task if needed.

## Non-scope

- Frontend tests (task 18).
- Manual QA (task 19).
- Load testing.

## Implementation Notes

- The Stripe SDK mock must respond with realistic Stripe response
  shapes (use Stripe's published TypeScript types).
- Raw-body integration tests must hit the actual Fastify route to
  exercise the parser-disabled config; testing the handler in
  isolation misses the most common bug class.
- Webhook signature verification can be tested with Stripe's
  `webhooks.constructEvent` against a synthesized payload + the
  test webhook secret.
- Use existing test fixtures from `apps/api/test/helpers/` for
  workspace + user + Owner-membership setup.

## Likely Files / Modules

- `apps/api/src/modules/billing/**/*.integration.test.ts`
- `apps/api/src/modules/billing/__tests__/webhook-fixtures/` (raw
  payload fixtures)
- `docs/dev/operating-manual.md` (Stripe CLI section)
  or `docs/dev/billing.md` (new file)

## Acceptance Criteria

- All listed test cases pass.
- Webhook signature verification verified end-to-end against
  Fastify's actual route handler (raw-body confirmed).
- Test coverage report shows the billing module is well-tested.
- Stripe CLI documentation is present and accurate.
- Operational recovery notes for failed webhooks and exhausted outbox
  rows are documented.

## Test Expectations

- This task IS the test task.

## Permission / Security Notes

- Test fixtures never use production Stripe keys; tests are
  hermetic with mocked SDK.

## Activity Logging Notes

- Test assertions verify activity rows are written with correct
  metadata and no Stripe IDs.

## Handoff Notes

- Task 19 (manual QA) uses the Stripe CLI documented here.
- Any scheduled reconciliation job is outside this task and requires
  its own follow-up spec/task.
