# 19. Manual QA with Stripe test mode

## Goal

Run end-to-end manual QA against the spec acceptance criteria using
Stripe test mode (test-mode API keys + Stripe CLI for local-dev
webhook forwarding).

## Dependencies

- All earlier tasks (12 for backend tests; 14, 15, 20, 21 for
  dashboard surfaces; 17 for i18n/a11y; 18 for dashboard tests;
  22 for the paid-to-paid mutation; 23 for the outbox; 24 for
  design QA).

## Scope

### Setup

- Stripe test-mode API keys configured in the local environment:
  `STRIPE_SECRET_KEY=sk_test_...`, `STRIPE_WEBHOOK_SECRET=whsec_...`
  (from `stripe listen`). `STRIPE_PUBLISHABLE_KEY` is not part of
  MVP because no Stripe.js is loaded.
- Stripe products + prices created in test mode matching the locked
  catalog (Pro / Scale; monthly + yearly each). No Stripe price
  IDs for Free or Enterprise.
- Price IDs configured in env vars per task 03.
- Stripe CLI forwarding webhooks:
  `stripe listen --forward-to localhost:4000/webhooks/stripe`.
- Stripe Customer Portal configured in test mode (per task 06).

### Test scenarios

For each scenario, verify per the spec acceptance criteria:

#### Sign up + start on Free
- Register → workspace created → billing page shows Free plan,
  status "Free", no subscription, all limits visible.

#### Upgrade Free → Pro (yearly)
- Click Upgrade plan → Plans & Pricing page → click "Upgrade to Pro" →
  Stripe Checkout opens → use test card `4242 4242 4242 4242` →
  complete → redirect back with success banner → billing page
  shows Pro, status Active, billing interval Yearly, period end
  date visible.
- Verify `workspace.billing.subscription_started` activity row
  written.
- Verify `system.billing.subscription_started.v1` email enqueued
  (if user preference enabled).
- Verify Stripe customer + subscription IDs persisted on
  `workspace_billing`.

#### Pro → Scale upgrade (in-app, via `changeWorkspaceSubscriptionPlan`)
- Open the billing settings page → click `Change plan` → modal
  opens with current plan Pro and target plan Scale (`Confirm
  upgrade` CTA).
- Confirm → modal closes; **no Stripe Checkout redirect occurs**.
- Verify Stripe receives `subscriptions.update` with
  `proration_behavior='always_invoice'`. The customer is invoiced
  for the proration immediately.
- Verify the billing page reflects Scale and writes
  `billing.plan_changed` activity.

#### Scale → Pro scheduled downgrade (in-app)
- Click `Change plan` on Scale → modal opens with `Confirm
  downgrade` CTA targeting Pro.
- Confirm → modal closes; billing page still shows Scale as the
  current plan with a "Scheduled change to Pro on
  {current_period_end}" notice.
- Verify Stripe receives a Subscription Schedule create / update
  call; verify local `workspace_billing` populates
  `pending_plan_key='pro'`, `pending_interval`,
  `pending_effective_at`, `stripe_subscription_schedule_id`.
- Trigger schedule advance via Stripe CLI (or wait for period
  end in test mode); verify `customer.subscription.updated`
  webhook applies the change and clears the `pending_*` fields.

#### Cancel subscription / paid → Free scheduled downgrade (in-app)
- Click `Change plan` on Pro or Scale → Free card → modal opens with
  `Schedule downgrade` CTA. If a downgrade would over-limit the
  workspace, verify the inline warning renders.
- Confirm → modal closes; status updates to show
  `cancel_at_period_end=true` with the period-end date.
- Verify `billing.subscription_canceled` activity row.
- Verify `system.billing.subscription_canceled.v1` email enqueued
  (configurable).

#### Reactivate subscription (in-app)
- Click Reactivate → button-only confirmation → status reverts.
- Verify `billing.subscription_reactivated` activity row.
- Verify `system.billing.subscription_reactivated.v1` email
  enqueued.

#### Enterprise contact block
- Click `Contact us` in the Enterprise block.
- Verify the CTA opens `mailto:sales@runsheet.events` (or the
  configured in-app contact route).
- Verify Enterprise is not shown as a selectable change-plan row,
  no modal target is selected, **no GraphQL mutation is invoked**,
  and the workspace state does not change.

#### End of paid period after canceled (simulate)
- Use Stripe CLI: `stripe trigger customer.subscription.deleted`
  (or wait for period end in test mode).
- Verify billing page reverts to Free.

#### Payment failed (past-due state)
- Use Stripe CLI: `stripe trigger invoice.payment_failed`.
- Verify billing page shows the past-due banner per
  `current-plan.pro.overdue.html`: title "Payment failed", body
  "Your workspace remains available, but billing needs attention."
  Current-plan card shows "Next retry: {date}" sourced from Stripe.
  Failed-invoice row visible.
- Verify `system.billing.payment_failed.v1` email enqueued
  (mandatory — sent even if user opted out).
- Verify no `activity_log` row written; structured log present.
- Click "Resolve payment" in email → opens
  `/$workspaceSlug/settings/billing` in the authenticated
  dashboard. Verify the email does **not** embed a pre-generated
  Stripe Portal URL; the Portal session is generated at click
  time via the authenticated `openWorkspaceBillingPortal`
  mutation.

#### Payment succeeded
- Use Stripe CLI: `stripe trigger invoice.payment_succeeded`.
- Verify invoice appears in list.
- Verify `system.billing.payment_succeeded.v1` email enqueued
  (configurable; only if user preference enabled).

#### Webhook idempotency
- Replay the same Stripe event twice via CLI: `stripe events
  resend <event_id>`.
- Verify the second delivery is a no-op when the row's
  `processing_status='processed'` (200 returned, no duplicate
  side effects).
- Force the handler to fail (e.g. temporary DB constraint) →
  verify the row sets to `failed`; replay → row resets to
  `pending` and the retry succeeds. `failed` is not a permanent
  block.

#### Webhook signature failure
- Send a malformed webhook (curl with wrong signature) →
  verify 400 response.
- Verify the Stripe SDK's default 5-minute timestamp tolerance
  rejects sufficiently old signatures. No additional event-age
  cutoff is applied; legitimate Stripe retries (which arrive
  with fresh signatures) succeed.

#### Workspace deactivation interaction
- Deactivate a workspace with an active subscription → verify a
  `billing_action_outbox` row is created with
  `action_type='cancel_subscription_at_period_end'` in the same
  DB transaction as the workspace deactivation.
- Verify the outbox worker picks up the row post-commit and
  calls Stripe `subscriptions.update` with
  `cancel_at_period_end=true`.
- Verify deactivation succeeds even if Stripe call fails
  (simulate via mocked failure or temporary network block); the
  outbox retries with backoff. Deactivation is never rolled back
  due to Stripe unreachability.

#### Restore workspace
- Restore the deactivated workspace.
- Verify the Stripe subscription is NOT auto-reactivated.
- Owner must re-checkout to resubscribe.

#### Permission gating (read-only billing viewer)
- Member without `workspace.billing.view` cannot access
  `/$workspaceSlug/settings/billing` (redirects).
- Admin (canonical read-only billing viewer) can view the page
  but all action buttons render `aria-disabled="true"` with
  helper text "You can view billing, but only a workspace owner
  can manage the subscription." Confirm screen reader announces
  helper text alongside the disabled label.
- Calling `changeWorkspaceSubscriptionPlan`,
	  `cancelWorkspaceSubscription`,
	  `reactivateWorkspaceSubscription`, or
	  `openWorkspaceBillingPortal` directly via GraphQL as Admin
	  returns `FORBIDDEN`.
- Custom-role user with subset permissions: spot-check at least
  two custom-role permutations.

#### Free plan boundaries
- Free workspace: try to create a 2nd active event → behavior
  per 0022 (not part of 0020; should NOT block until 0022 ships;
  banner may not yet appear).
- Free workspace works end-to-end without any Stripe customer.
- Free billing settings page renders the Free design
  (`current-plan.free.mobile.html` composition): no payment-
  method block, no "Open billing portal" CTA, Payment & Invoices
  section uses `billing.free.paymentMethods.note`.

#### Free limits-reaching
- Increase usage on a Free workspace until ≥ 80% on any tracked
  row → verify the calm upgrade banner renders per
  `current-plan.free.limits-reaching.html`.

#### Over-limit display
- Use a repo test helper to flip `workspace_billing.over_limit=true`
  (simulating 0022) or push usage beyond a plan limit → verify
  the over-limit banner renders per
  `current-plan.pro.overlimit.html`, only over-limit rows are
  highlighted, and partner-orders row helper renders the
  locked copy.
- Verify the page does NOT block any create/publish mutation in
  0020 scope.

#### Portal retry
- Force `openWorkspaceBillingPortal` failure (e.g. revoke Stripe
  test key temporarily) → verify the inline alert renders per
  `current-plan.stripe-portal-retry-open.html`; `Try again`
  re-runs the mutation; on subsequent success the portal opens.

#### Billing success — confirmed
- Complete a Stripe Checkout in test mode → land on
  `?checkout=success` → if webhook has already arrived, see the
  confirmed billing success state per `billing-success.html`.

#### Billing success — pending webhook
- Pause the webhook listener by stopping the `stripe listen
  --forward-to localhost:4000/webhooks/stripe` process temporarily →
  complete Checkout → return to
  `?checkout=success` while `workspaceBilling.subscriptionStatus`
  is still `free` → verify the pending state renders per
  `billing-success.pending-webhook.html` and polls every 2
  seconds for up to 60 seconds.
- Resume the listener → verify the pending state transitions to
  the confirmed state mid-poll.
- Re-test with the listener still paused past 60 seconds →
  verify the timeout fallback with a manual refresh CTA.

#### Loading state
- Throttle network in browser devtools → reload billing settings
  page → verify the skeleton renders without layout shift.

#### Plans & Pricing page (`/$workspaceSlug/settings/billing/upgrade`)
- Page header reads `Plans & pricing`.
- Authenticated user with `workspace.billing.change_plan` →
  route renders Free, Pro, and Scale as self-service cards, plus
  Enterprise as a compact contact-only block.
- Anonymous user → redirected to login (route is authenticated;
  there is no public `/pricing` page in MVP).
- Authenticated user without `workspace.billing.change_plan` →
  redirected to `/$workspaceSlug/settings/billing` (view-only).
- Toggle monthly/yearly → prices update; "Save X%" hint adjusts.
- Confirm every cell of the current-plan-aware CTA matrix from
  task 14 — for each `(card, current plan)` pair, verify the
  rendered CTA copy and target opens the correct change-plan
  modal state.

#### Mobile rendering checklist
- Walk every `.mobile.html` design at a mobile viewport size
  (~390px wide) and confirm the implementation matches:
  - `billing-success.mobile.html`
  - `change-plan.pro-to-free.mobile.html`
  - `change-plan.pro-to-scale.mobile.html`
  - `current-plan.free.mobile.html`
  - `current-plan.pro-yearly.mobile.html`
  - `current-plan.scale-yearly.mobile.html`
  - `plans-pricing.current-pro-yearly.mobile.html`
- Confirm change-plan modal renders as a full-screen sheet, CTAs
  are full-width, comparison table collapses to accordion, and
  touch targets are ≥ 44pt.

#### Email preferences
- Toggle `system.billing.payment_succeeded.v1` off in 0019
  Notifications tab → trigger payment_succeeded → email NOT
  enqueued.
- Toggle `system.billing.payment_failed.v1` (mandatory) → toggle
  is disabled/pinned; cannot be turned off.

### Verification checklist

- [ ] Stripe test mode setup documented and reproducible by another
  engineer.
- [ ] All scenarios above pass.
- [ ] No regressions in non-billing flows (smoke-test workspace
  creation, member invitation, activity feed).
- [ ] CSP enforced; no console violations on any page.
  `js.stripe.com` is NOT in the MVP CSP allowlist; verify
  Checkout / Portal top-level navigation still works.
- [ ] CSRF: API mutations include `X-CSRF-Token` header (per 0021).
- [ ] Webhook signature verification end-to-end with Stripe CLI;
  no additional event-age cutoff beyond the SDK's default
  timestamp tolerance.
- [ ] Activity rows for billing pass the metadata denylist (no
  Stripe IDs).
- [ ] No raw Stripe IDs leak to client as standalone GraphQL fields
  or cursors. Stripe-hosted invoice / PDF URLs are allowed because
  they are the user-facing invoice links.
- [ ] Spec acceptance criteria all green (current count covers
  every locked decision and design state).
- [ ] Design QA checklist (task 24) initialled by reviewer for
  every MVP `.html` design file.

## Non-scope

- Load testing.
- Real-money production validation (separate go-live checklist).

## Implementation Notes

- The QA pass is run by a developer (or QA engineer) with access
  to Stripe test mode. Production deployment requires a separate
  go-live checklist not covered here.
- Log the QA pass results in the PR description with a checklist
  and any issues found / deferred.

## Likely Files / Modules

- N/A (manual QA; no code changes).

## Acceptance Criteria

- The full checklist passes.
- Issues found are either fixed in scope or filed as follow-ups.

## Test Expectations

- This task IS the QA task.

## Permission / Security Notes

- All test mode; no production data touched.

## Activity Logging Notes

- Activity rows verified manually as part of the scenarios.

## Handoff Notes

- Production go-live requires:
  - Stripe live-mode API keys.
  - Stripe live-mode products + prices matching the catalog.
  - Stripe live-mode Customer Portal configuration.
  - Production webhook endpoint configured in Stripe Dashboard
    with the live `STRIPE_WEBHOOK_SECRET`.
  - CSP enforce-mode confirmation.
  - Legal sign-off on cancellation/refund policy (referenced in
    spec §Open Items).
