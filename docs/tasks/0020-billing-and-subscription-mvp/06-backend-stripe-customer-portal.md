# 06. Backend Stripe Customer Portal

## Goal

Expose the `openWorkspaceBillingPortal` GraphQL mutation that
generates a Stripe Customer Portal session URL for self-service
billing management of payment methods and invoice history, and add
the live `workspaceBillingInvoices`
GraphQL query that reads invoice history from Stripe.

## Dependencies

- Task 05 (Stripe SDK + Checkout).

## Scope

### Mutation

`openWorkspaceBillingPortal(workspaceId: ID!): BillingPortalPayload!`:

1. `requireWorkspacePermission(ctx, workspaceId, "workspace.billing.open_portal")`.
2. Reject if `workspaces.deactivated_at IS NOT NULL` (central
   guard).
3. Reject if `workspace_billing.stripe_customer_id IS NULL` with
   `INVALID_INPUT` and error message instructing the caller to
   subscribe first.
4. Call `stripe.billingPortal.sessions.create` with:
   - `customer`: the stripe customer id
   - `return_url`: `${dashboardOrigin}/${workspaceSlug}/settings/billing`
5. Return `{ portalUrl: session.url }`.

### Invoice query

Add `workspaceBillingInvoices(workspaceId, first, after)` to the
billing GraphQL surface:

1. `requireWorkspacePermission(ctx, workspaceId, "workspace.billing.view_invoices")`.
2. If `workspace_billing.stripe_customer_id IS NULL`, return an empty
   connection.
3. Fetch live invoices from Stripe for the customer. Do not denormalize
   invoices into Postgres in MVP.
4. Pagination: `first` defaults to 10 and is capped at 25. Fetch
   `first + 1` to compute `pageInfo.hasNextPage`. The connection has
   no `totalCount`; Stripe does not provide a cheap exact total for
   this live list, and the schema does not require one.
5. `after` is an opaque API cursor using the repo's existing cursor
   convention. It carries Stripe invoice id material internally because
   Stripe pagination requires `starting_after`, but invalid cursors
   return `INVALID_INPUT`. Do not expose raw Stripe invoice, customer,
   or subscription IDs as standalone fields, cursors, node `id`, or
   logs. Stripe-hosted invoice / PDF URLs returned by Stripe are
   allowed.
6. Map Stripe invoices to the spec's `Invoice` shape:
   `id` (opaque API id), `amountDueCents`, `currency`, `status`,
   `createdAt`, `hostedInvoiceUrl`, `invoicePdfUrl`.

### Stripe summary enrichment

Extend the `workspaceBilling` resolver from task 04 so paid /
customer-backed rows include nullable live Stripe summary fields:

- `billingEmail`
- `defaultPaymentMethod` (`brand`, `last4`, `expMonth`, `expYear`
  only)
- `nextPaymentAttemptAt`

If the Stripe summary fetch fails, return the core `workspace_billing`
state with these fields null and emit a redacted structured warning.
Do not fail the whole billing settings page because payment-method
summary metadata is temporarily unavailable.

### Portal configuration

Stripe allows configuring the Portal's allowed features via Stripe
Dashboard or the API. For MVP, configure the Portal for hosted
payment-method management and invoice history only. Do **not** enable
Portal plan switching or subscription cancellation unless a future
spec re-opens that decision and can exactly match the in-app scheduled
change semantics. Document in `apps/api/.env.example` or
`docs/dev/operating-manual.md` that the Portal must be configured in
Stripe Dashboard before production use.

## Non-scope

- Stripe Checkout (task 05).
- Webhook handling (task 07).
- Cancel/reactivate mutations (task 08).
- Frontend wiring (task 13).
- Persisting invoices locally.
- Exposing raw Stripe payment method, invoice, customer, or
  subscription IDs.

## Implementation Notes

- The portal URL is single-use and expires after a short window
  (Stripe-controlled, typically 1 hour). Frontend opens it in a
  new window/tab to avoid losing dashboard state.
- Configure the Stripe Portal in the dashboard to:
  - Allow customers to update payment method.
  - Allow customers to view invoice history.
  - Disable customer plan switching for MVP.
  - Disable customer subscription cancellation for MVP; in-app
    `cancelWorkspaceSubscription` owns the Pro / Scale → Free
    scheduled downgrade path.
  - Block free-form invoice generation (we don't support custom
    invoices).
- Stripe-Portal-driven changes arrive as `customer.subscription.updated`
  / `customer.subscription.deleted` webhook events if the Stripe
  Dashboard configuration drifts or staff make manual changes; task
  07 handles those defensively.

## Likely Files / Modules

- `apps/api/src/modules/billing/mutations/open-workspace-billing-portal.ts` (new)
- `apps/api/src/modules/billing/queries/workspace-billing-invoices.ts` (new)
- `apps/api/src/modules/billing/helpers/get-stripe-billing-summary.ts` (new)
- `apps/api/src/modules/billing/helpers/invoice-cursor.ts` (new, or
  equivalent existing cursor helper)
- `apps/api/schema/billing.schema.graphql` (extend Mutation + Query)
- `apps/api/.env.example` (documentation note)

## Acceptance Criteria

- Mutation returns a valid Stripe Portal URL for workspaces with a
  `stripe_customer_id`.
- Mutation rejects workspaces without a `stripe_customer_id` with
  a clear error.
- Permission check enforced (`workspace.billing.open_portal`).
- Cross-workspace access returns `NOT_FOUND`.
- `workspaceBillingInvoices` returns an empty connection for Free /
  no-customer workspaces.
- `workspaceBillingInvoices` pages through Stripe invoices with
  default `first=10`, max `first=25`, opaque cursors, no `totalCount`,
  and no raw Stripe IDs exposed as standalone fields or cursors.
- `workspaceBilling` enriches paid/customer-backed rows with nullable
  billing email, payment-method brand/last4/expiry, and next payment
  attempt date; failures degrade to null summary fields with a
  redacted warning.
- Portal configuration notes explicitly say payment methods and
  invoice history only; plan switching and cancellation are disabled
  in MVP.

## Test Expectations

- Backend integration test (mocked Stripe SDK) verifies:
  - Portal session is created with the correct customer + return URL.
  - Workspaces without a customer return `INVALID_INPUT`.
  - Permission gate enforced.
  - Invoice query returns empty for no-customer workspaces.
  - Invoice query maps mocked Stripe invoices and rejects invalid
    cursors.
  - Billing summary enrichment maps mocked payment method / next retry
    values and degrades to null fields on Stripe failure.

## Permission / Security Notes

- The portal URL is single-use; opening it grants Stripe-controlled
  billing access. Permission gating prevents non-Owner users from
  accessing billing surfaces.
- Frontend opens the URL in a new window to avoid the user losing
  unsaved dashboard state.
- Invoice cursors and node ids are opaque. Never expose raw Stripe
  invoice, customer, or subscription IDs to the dashboard as
  standalone data fields. Stripe-hosted invoice / PDF URLs are the
  only allowed Stripe-provided invoice links.
- Payment method summary exposes only brand, last4, and expiry. It
  never exposes payment method IDs, cardholder name, or raw card data.

## Activity Logging Notes

- This task writes no activity rows. Opening the portal is not a
  state change.

## Handoff Notes

- Task 07 handles any defensive webhook events triggered by manual
  Stripe Dashboard changes or accidental Portal configuration drift.
- Task 13 adds the `openWorkspaceBillingPortal` and
  `workspaceBillingInvoices` documents / hooks. Task 16 owns the
  browser helper that opens the portal URL in a new window.
