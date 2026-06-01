# 16. Dashboard Stripe redirect wiring (Checkout + Customer Portal)

## Goal

Wire the dashboard's Stripe redirect flows for Checkout and Customer
Portal. MVP uses **top-level navigation only** to Stripe-hosted
pages — no Stripe Elements, no embedded Checkout, no Stripe.js.

The page is responsible for sending the user to the URL returned
by `startWorkspaceCheckout` / `openWorkspaceBillingPortal` and
handling the `?checkout=success` / `?checkout=cancelled` return
URL.

## Dependencies

- Task 11 (CSP plugin).
- Task 13 (dashboard hooks for `startWorkspaceCheckout`,
  `changeWorkspaceSubscriptionPlan`, `openWorkspaceBillingPortal`).
- Task 15 (billing settings page that handles the redirect query
  params).

## Scope

### Publishable key and Stripe.js — NOT in MVP

- `STRIPE_PUBLISHABLE_KEY` is **not** wired to the dashboard build
  in MVP. MVP does not load `@stripe/stripe-js`. Per spec
  §Decisions Applied — Stripe publishable key, the env var is
  not part of MVP.
- Do **not** add `VITE_STRIPE_PUBLISHABLE_KEY` to
  `apps/dashboard/.env.example` in this task.
- If a future spec introduces embedded Stripe Elements or
  embedded Checkout, that spec wires the publishable key, installs
  `@stripe/stripe-js`, and adds the corresponding CSP entry.

### CSP — `js.stripe.com` NOT in the MVP allowlist

- Per spec §Decisions Applied — CSP, `js.stripe.com` is **not**
  required in the MVP CSP allowlist. Checkout
  (`https://checkout.stripe.com`) and Customer Portal
  (`https://billing.stripe.com`) are top-level navigations and do
  not need CSP entries (the user is fully navigated off-domain).
- Task 11 owns the CSP plugin install; this task only verifies
  the smoke path below.

### Checkout redirect

- After `startWorkspaceCheckout` returns a URL: `window.location.href = url`
  (same-window redirect). The user lands on Stripe's hosted
  Checkout page. Success URL is
  `/$workspaceSlug/settings/billing?checkout=success`; cancel URL
  is `/$workspaceSlug/settings/billing?checkout=cancelled`.
- After `changeWorkspaceSubscriptionPlan` (paid-to-paid): there is
  no redirect. The mutation completes synchronously; the change-
  plan modal (task 20) closes and the billing settings page
  refetches `workspaceBilling`.

### Customer Portal redirect

- After `openWorkspaceBillingPortal` returns a URL: open in a new
  window / tab so the dashboard state is preserved. If the mutation
  fails, render the Portal retry inline alert per task 15 state 9.

### Return URL handling

- Defined on the billing settings page (task 15). This task only
  ensures the Checkout success/cancel URLs configured server-side
  (task 05) match the dashboard's expected query parameters.

### CSP smoke verification

- Smoke-test that loading `/$workspaceSlug/settings/billing` and
  clicking `Manage billing` triggers a top-level navigation to
  `https://billing.stripe.com` without CSP violations.
- Smoke-test that clicking `Upgrade plan` → modal → `Continue to
  checkout` triggers a top-level navigation to
  `https://checkout.stripe.com` without CSP violations.

## Non-scope

- Stripe Elements / `@stripe/stripe-js` install (out of MVP).
- Saved payment method picker (defer).
- Custom payment forms (Stripe Elements vs Checkout is a fixed
  decision in 0020 — Checkout / Portal only).
- `STRIPE_PUBLISHABLE_KEY` wiring to the dashboard (future spec).
- `js.stripe.com` CSP entry (future spec).

## Implementation Notes

- Stripe Checkout's success/cancel URLs (set in task 05) include
  the workspace slug + query parameters; the billing settings page
  (task 15) handles the redirect cleanly. Task 21 owns the
  rendered confirmed / pending-webhook view.
- Stripe Customer Portal's return URL (set in task 06) is
  `/$workspaceSlug/settings/billing`; the page refetches state on
  return so payment-method or invoice-history updates are reflected
  when applicable. MVP Portal configuration disables plan switching
  and subscription cancellation; those flows are in-app GraphQL
  mutations.
- Document the same-window vs new-window decision in the PR
  description so future maintainers know why.

## Likely Files / Modules

- `apps/dashboard/src/modules/workspaces/billing/lib/redirect-to-checkout.ts` (new)
- `apps/dashboard/src/modules/workspaces/billing/lib/open-customer-portal.ts` (new)

## Acceptance Criteria

- Checkout redirect works end-to-end (same-window).
- Customer Portal opens in a new window; on failure the inline
  Portal retry alert renders (per task 15).
- CSP enforced; Stripe-hosted Checkout and Portal pages load via
  top-level navigation without CSP violations. `js.stripe.com` is
  **not** in the CSP allowlist.
- `STRIPE_PUBLISHABLE_KEY` is **not** wired to the dashboard build.
- No client-side Stripe SDK (`@stripe/stripe-js`) installed.

## Test Expectations

- Smoke: load the billing page, click Manage billing, verify
  portal opens in a new window.
- Smoke: click Change plan → Free → Pro → Continue to checkout →
  verify same-window redirect to Checkout → complete a
  test-mode purchase → verify return to billing page with the
  success or pending-webhook state (per task 21).
- Smoke: force `openWorkspaceBillingPortal` failure → verify the
  inline Portal retry alert renders and `Try again` re-runs the
  mutation.

## Permission / Security Notes

- Stripe-hosted pages handle PCI-scope card data; Runsheet never
  sees raw card data.
- Top-level navigation prevents Stripe's pages from being framed,
  which is the recommended security posture for Checkout / Portal.

## Activity Logging Notes

- N/A.

## Handoff Notes

- Task 19 includes the full Stripe-test-mode QA pass.
- Task 21 renders the post-Checkout `?checkout=success` view.
- Task 20 owns the change-plan modal that triggers Checkout from
  Free → Pro / Free → Scale via this task's redirect helper.
- A future spec adds Stripe.js / Elements; that spec re-opens this
  task's scope to wire `STRIPE_PUBLISHABLE_KEY` and add
  `js.stripe.com` to CSP.
