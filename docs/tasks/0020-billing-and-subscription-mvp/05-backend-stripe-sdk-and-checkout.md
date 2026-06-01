# 05. Backend Stripe SDK install + Checkout

## Goal

Install the Stripe server SDK, wire env vars, lazily create the
Stripe Customer per workspace on first checkout, and expose the
`startWorkspaceCheckout` GraphQL mutation.

## Dependencies

- Task 04 (permissions + GraphQL reads).

## Scope

### Dependency install

- Add `stripe` to `apps/api/package.json` dependencies (lock to a
  specific minor version; document upgrade cadence in the
  operating manual update from task 01).
- Run `pnpm install` and lockfile update.

### Env vars

Document in `apps/api/.env.example`:

- `STRIPE_SECRET_KEY` (required)
- `STRIPE_WEBHOOK_SECRET` (required; used by task 07)

Add boot-time validation: `STRIPE_SECRET_KEY` must be present and
must start with `sk_test_` or `sk_live_` (defense in depth).

### Stripe client wrapper

Create the Stripe client wrapper. Worker runtime migration moved this to
`packages/billing/src/stripe-client.ts`; older notes in this task used an
API-local path.
singleton `stripeClient` constructed with `apiVersion` pinned to a
specific Stripe API version. Pin the version explicitly so future
SDK upgrades don't change runtime behavior.

### Customer creation

Add a helper `getOrCreateStripeCustomer(repos, workspaceId): Promise<string>`:

1. SELECT FOR UPDATE on `workspace_billing` for the workspace.
2. If `stripe_customer_id IS NOT NULL`, return it.
3. Otherwise, fetch the workspace's Owner user (the only one in MVP
   per the 0001 invariant).
4. Call `stripe.customers.create` with:
   - `email`: the Owner's email
   - `metadata`: `{ workspaceId, workspaceSlug }`
5. Persist the returned `id` to `workspace_billing.stripe_customer_id`.
6. Return the id.

### Mutation

`startWorkspaceCheckout(workspaceId, planKey, interval): CheckoutSessionPayload!`:

Used **only for Free → paid** transitions. Paid-to-paid plan
changes (Pro ↔ Scale) must use `changeWorkspaceSubscriptionPlan`
(task 22).

1. `requireWorkspacePermission(ctx, workspaceId, "workspace.billing.change_plan")`.
2. Reject `planKey = FREE` or `planKey = ENTERPRISE` with
   `INVALID_INPUT`.
3. Reject with `BILLING_SUBSCRIPTION_ALREADY_EXISTS` if
   `workspace_billing.stripe_subscription_id IS NOT NULL` (a paid
   subscription already exists; the caller must use
   `changeWorkspaceSubscriptionPlan`).
4. Reject when `workspaces.deactivated_at IS NOT NULL` (the central
   guard does this for us by default).
5. Call `getOrCreateStripeCustomer`.
6. Look up Stripe price id from `PLAN_CATALOG` based on planKey +
   interval.
7. Call `stripe.checkout.sessions.create` with:
   - `mode: 'subscription'`
   - `customer`: the customer id
   - `line_items`: one item with `price` + `quantity: 1`
   - `success_url`: `${dashboardOrigin}/${workspaceSlug}/settings/billing?checkout=success`
   - `cancel_url`: `${dashboardOrigin}/${workspaceSlug}/settings/billing?checkout=cancelled`
   - `metadata`: `{ workspaceId, planKey, interval }`
   - `client_reference_id`: `workspaceId`
8. Return `{ checkoutUrl: session.url }`.

## Non-scope

- Customer Portal mutation (task 06).
- Webhook handling (task 07).
- Cancel / reactivate (task 08).
- Billing emails (task 09).
- CSP (task 11).
- Frontend wiring (task 13).

## Implementation Notes

- The SELECT FOR UPDATE inside `getOrCreateStripeCustomer` prevents
  the race where two concurrent calls would each create a Stripe
  customer.
- If the Stripe API call fails after the customer has been
  persisted, the next call returns the existing customer id and
  retries the Checkout Session creation. Idempotent on retry.
- Never log raw Stripe secret keys. The Stripe SDK logs API calls
  at debug level; configure production log levels to exclude that
  by default.
- The Owner-email lookup must handle workspaces where the
  Owner-of-record has changed (post-ownership-transfer). Use the
  current Owner at the time of checkout; the Stripe customer email
  is informational and can be updated later via the Customer
  Portal.

## Likely Files / Modules

- `apps/api/package.json` (Stripe dependency)
- `apps/api/.env.example`
- `apps/api/src/app/config.ts` (env var addition + validation)
- `packages/billing/src/stripe-client.ts` (worker-runtime migration location)
- `apps/api/src/modules/billing/helpers/get-or-create-stripe-customer.ts` (new)
- `apps/api/src/modules/billing/mutations/start-workspace-checkout.ts` (new)
- `apps/api/schema/billing.schema.graphql` (extend Mutation)

## Acceptance Criteria

- Stripe SDK installed and the lockfile reflects the new
  dependency.
- Boot-time validation rejects missing or malformed
  `STRIPE_SECRET_KEY`.
- `getOrCreateStripeCustomer` is idempotent under concurrent
  calls.
- `startWorkspaceCheckout` returns a valid Stripe Checkout URL for
  PRO/SCALE + MONTHLY/YEARLY combinations.
- FREE and ENTERPRISE plan keys rejected with `INVALID_INPUT`.
- Permission check enforced; without
  `workspace.billing.change_plan`, mutation returns `FORBIDDEN`.
- Cross-workspace access returns `NOT_FOUND`.
- No secret key appears in any log output.

## Test Expectations

- Backend integration test mocks the Stripe SDK to verify:
  - Customer is created on first call; reused on second.
  - Checkout session is created with correct line item + success/
    cancel URLs.
  - FREE / ENTERPRISE rejected with `INVALID_INPUT`.
  - Permission gate enforced.

## Permission / Security Notes

- `STRIPE_SECRET_KEY` is server-side only; never exposed via
  GraphQL or sent to the dashboard.
- `STRIPE_PUBLISHABLE_KEY` is not part of MVP. Do not add it to
  `apps/api/.env.example` or `apps/dashboard/.env.example`, do not
  expose it via GraphQL, and do not wire a dashboard build variable
  until a future embedded Stripe.js / Elements spec exists.
- The Stripe SDK enforces TLS for outbound calls; no extra hardening
  needed for the SDK itself.

## Activity Logging Notes

- This task writes no activity rows. Activity for subscription
  lifecycle is written by webhook handlers (task 07) when the
  `checkout.session.completed` event arrives.

## Handoff Notes

- Task 06 adds the Customer Portal mutation, reusing the same
  Stripe client.
- Task 07 handles the webhook that finalizes the subscription
  state after checkout completes.
- Task 11 enables CSP. MVP does **not** add `js.stripe.com` to
  the allowlist — Checkout and Customer Portal are top-level
  navigations, and no Stripe.js is loaded in the dashboard.
- Task 13 adds the dashboard GraphQL document / hook; task 16 wires
  the redirect helper.
