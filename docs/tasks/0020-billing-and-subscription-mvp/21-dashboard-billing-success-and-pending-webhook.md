# 21. Dashboard billing success + pending-webhook return page

## Goal

Render the billing success return page at
`/$workspaceSlug/settings/billing?checkout=success` with two
variants — confirmed and pending-webhook — plus a graceful fallback
after the polling timeout. The page polls `workspaceBilling`
between Stripe Checkout return and the webhook arrival, then
switches to the confirmed state when `subscriptionStatus` becomes
`active`.

## Design references

- `docs/designs/billing/billing-success.html` — Desktop, confirmed
- `docs/designs/billing/billing-success.mobile.html` — Mobile,
  confirmed
- `docs/designs/billing/billing-success.pending-webhook.html` —
  Desktop, pending webhook

See [spec §Billing Success Return Flow](../../specs/0020-billing-and-subscription-mvp.md#billing-success-return-flow)
and [docs/designs/billing/README.md](../../designs/billing/README.md).

## Dependencies

- Task 13 (`useWorkspaceBilling` query hook with polling
  support).

## Scope

### Trigger

This task exports the billing-success view and polling state machine.
The billing settings route from task 15 detects the
`?checkout=success` query parameter on mount and renders this view
instead of the standard current-plan card. The query parameter is
stripped from the URL after the first render to avoid replay if the
user navigates back.

### State machine

On mount, read `workspaceBilling.subscriptionStatus`:

| Initial status | Variant rendered | Behavior |
| --- | --- | --- |
| `active` | Confirmed | Render the confirmed UI immediately. |
| `free` | Pending | Render the pending UI and start polling. |
| `past_due` / `canceled` / any other | Confirmed | Stripe processed the event but produced a non-active state; render confirmed UI with the actual status (don't loop). |

Pending-state polling:

- Refetch `workspaceBilling` every **2 seconds** for up to
  **30 attempts (60 seconds)**.
- On status transition to anything other than `free` mid-poll →
  switch to the confirmed UI immediately.
- On 60s timeout while still `free` → render fallback state with
  a manual `Refresh` CTA. Emit structured warning
  `billing.checkout_return.pending_timeout` for ops visibility.
- Manual `Refresh` triggers a single immediate refetch and, if
  still `free`, restarts the 30-attempt polling cycle.

### Confirmed variant

Layout per `billing-success.html` / `billing-success.mobile.html`:

- Title: `billing.success.title` ("Your plan is active").
- Plan summary: plan name, billing interval, current period end,
  workspace name.
- Amount-paid line: render only when
  `workspaceBillingInvoices(first: 1)` has returned an invoice
  amount from Stripe (do **not** hardcode a EUR amount, and do not
  block the success screen while invoices load).
- Primary CTA: `Continue to workspace`
  (`billing.actions.continueToWorkspace`) — navigates to
  `/$workspaceSlug` (workspace home).
- Secondary CTA: `Go to billing settings`
  (`billing.actions.goToBillingSettings`) — re-renders the
  current-plan card on the same route without the query
  parameter.
- Stripe security footer.

### Pending variant

Layout per `billing-success.pending-webhook.html`:

- Title: `billing.success.pending.title` ("Confirming your
  subscription").
- Body: `billing.success.pending.body` ("We're confirming your
  subscription with Stripe. This usually takes a moment.").
- Polling indicator (subtle spinner or progress bar). Container
  marked with `aria-live="polite"` so screen readers announce the
  transition to confirmed.
- No CTAs while polling (other than the manual refresh that
  appears at timeout).
- On timeout, the polling indicator is replaced with a
  `Refresh` CTA and helper text: "Still waiting? Try refreshing.
  Your subscription will appear once Stripe confirms the
  payment."

### Mobile variant

`billing-success.mobile.html` mirrors the desktop confirmed
layout with mobile-specific spacing. The pending-webhook design
does not have a separate mobile file; reuse the same mobile
layout from the confirmed variant with the pending copy.

## Non-scope

- The billing settings page itself (task 15).
- The change-plan modal (task 20).
- `?checkout=cancelled` handling — the billing settings page
  silently strips that parameter without rendering this view.
- Implementing the polling hook (task 13 exposes the underlying
  query; this task wraps it with the polling state machine).

## Implementation Notes

- The polling state machine is a pure helper at
  `checkout-return-poller.ts` so task 18 can unit-test transitions
  (`polling` / `done` / `timeout` / manual-refresh restart).
- The `Refresh` CTA does not reload the page; it re-runs the
  query.
- The "amount paid" line in the confirmed UI is intentionally
  conservative. If the first invoice edge is unavailable, omit the
  line — never invent a number.
- The polling indicator must not steal focus from the page; users
  with assistive tech should hear the polite live region but not
  be interrupted.
- If the user reloads the page during pending state, the query
  parameter remains until success or until the user clicks a CTA
  — restart the polling cycle on reload.

## Likely Files / Modules

- `apps/dashboard/src/modules/workspaces/billing/components/billing-success-page.tsx` (new)
- `apps/dashboard/src/modules/workspaces/billing/components/billing-success-confirmed.tsx` (new)
- `apps/dashboard/src/modules/workspaces/billing/components/billing-success-pending.tsx` (new)
- `apps/dashboard/src/modules/workspaces/billing/lib/checkout-return-poller.ts` (new — pure state machine)

## Acceptance Criteria

- Page renders the confirmed variant when
  `workspaceBilling.subscriptionStatus` is `active` on mount.
- Page renders the pending variant when status is `free` on mount
  and starts polling.
- Polling refetches every 2 seconds for up to 30 attempts (60
  seconds total).
- On transition to `active` mid-poll, the page switches to the
  confirmed variant immediately.
- On 60s timeout the page renders the manual refresh fallback
  and emits a structured warning.
- `Continue to workspace` and `Go to billing settings` CTAs work
  as documented.
- Amount-paid line never renders a hardcoded value; only the latest
  invoice amount from `workspaceBillingInvoices(first: 1)` appears.
- Mobile layout matches `billing-success.mobile.html`.
- The query parameter `?checkout=success` is stripped from the
  URL after the first render.

## Test Expectations

- Pure-helper Vitest tests (task 18) for the polling state
  machine.
- Manual: complete a Stripe Checkout in test mode and verify the
  page transitions correctly. Pause the webhook listener to
  exercise the pending and timeout variants (task 19).

## Permission / Security Notes

- The page only renders for the workspace context the user is
  already in (existing route guard from the settings layout). No
  additional permission check.

## Activity Logging Notes

- Activity rows are written by the webhook handler (task 07) on
  `checkout.session.completed`; this page does not write activity.

## Handoff Notes

- Task 19 manual QA exercises both variants and the timeout
  fallback.
- Task 24 design QA verifies confirmed (desktop + mobile) and
  pending (desktop) against the design files.
