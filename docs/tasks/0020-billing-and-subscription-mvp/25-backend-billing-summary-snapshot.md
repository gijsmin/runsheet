# 25. Backend billing-summary snapshot

## Goal

Persist the safe Stripe billing-summary fields that the dashboard
shows on the billing settings page: billed-to email, card brand/last4
with optional expiry, and next payment retry date. `workspaceBilling`
must read this persisted snapshot only; it must not call Stripe during
normal page loads.

## Scope

- Add nullable summary columns to `workspace_billing`.
- Map `billingEmail`, `defaultPaymentMethod`, and
  `nextPaymentAttemptAt` from the row.
- Add focused repository methods for summary writes, explicit clears,
  and stale-write-guarded authoritative sync writes.
- Add `sync_billing_summary` to `billing_action_outbox`.
- Add a sync service that retrieves Stripe Customer/Subscription
  expansions outside DB transactions and writes the safe projection
  with a stale-write guard.
- Update webhooks so safe inline payloads update the snapshot and
  default-payment-method-changing events enqueue authoritative sync.
- Add a rerunnable operational backfill command that enqueues sync
  rows through application code.

## Security Rules

- Do not store raw Stripe objects.
- Do not store payment method ids, charge ids, payment intent ids,
  fingerprints, authorization codes, network transaction ids, card
  checks, funding, country, billing addresses, receipt URLs, or raw
  webhook payloads.
- Do not write card or payment details into activity metadata.
- Do not expose Stripe ids in GraphQL payment-summary fields.
- Do not hold DB row locks while calling Stripe.
- Do not enqueue backfill outbox rows from the migration.

## Acceptance Criteria

- Migration adds nullable summary columns only.
- `WorkspaceBilling.defaultPaymentMethod` is null unless brand and
  last4 are both present.
- `charge.succeeded` can fast-write the last paid card summary but is
  not authoritative for current default payment method.
- Authoritative sync resolves Subscription default payment method
  before Customer invoice-settings default payment method.
- `payment_method.*`, `customer.updated`, Checkout, and subscription
  webhooks enqueue `sync_billing_summary` as documented.
- Invoice webhooks update or clear `next_payment_attempt_at`.
- `customer.subscription.deleted` clears payment method summary and
  retry timestamp while keeping billing email.
- The dashboard renders Billed to, Payment method, and Payment retry
  from translated helper-driven display states.
- Backend, webhook, repository, mapper, sync-service, and dashboard
  helper tests cover the snapshot model.

## Verification

- `pnpm db:generate`
- Review generated migration for nullable column additions only.
- `pnpm codegen`
- `pnpm typecheck`
- `pnpm lint`
- Relevant API billing unit and integration tests.
- Relevant dashboard billing helper tests.
