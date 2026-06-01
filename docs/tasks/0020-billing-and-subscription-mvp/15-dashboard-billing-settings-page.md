# 15. Dashboard billing settings page

## Goal

Build the authenticated billing settings page at
`/$workspaceSlug/settings/billing` with current-plan card, usage
panel, action row, and invoice list. The page must render **nine**
distinct UI states (see §UI state catalog) matching the
`docs/designs/billing/current-plan.*` files. The change-plan modal
itself is owned by **task 20**; this task only wires its CTAs.

Gated by `workspace.billing.view`. Action-row buttons further
gated by specific billing permissions; read-only billing viewers
see the page with actions disabled.

## Design references

All current-plan and portal-state designs:

- `docs/designs/billing/current-plan.loading.html` — Loading
- `docs/designs/billing/current-plan.free.mobile.html` — Free (mobile reference; same composition on desktop)
- `docs/designs/billing/current-plan.free.limits-reaching.html` — Free, limits-reaching
- `docs/designs/billing/current-plan.pro-yearly.html`,
  `current-plan.pro-yearly.mobile.html` — Active Pro yearly
- `docs/designs/billing/current-plan.scale-yearly.html`,
  `current-plan.scale-yearly.mobile.html` — Active Scale yearly
- `docs/designs/billing/current-plan.pro.overdue.html` — Past due
- `docs/designs/billing/current-plan.pro.overlimit.html` — Over-limit display
- `docs/designs/billing/current-plan.readonly.html` — Read-only viewer
- `docs/designs/billing/current-plan.stripe-portal-retry-open.html` — Portal retry

See [spec §Design References](../../specs/0020-billing-and-subscription-mvp.md#design-references),
[spec §Billing Settings Page UI State Catalog](../../specs/0020-billing-and-subscription-mvp.md#billing-settings-page),
and [docs/designs/billing/README.md](../../designs/billing/README.md).

## UI state catalog

The page must render all **nine** states below; each is verified
against its design file during task 24 design QA:

1. **Loading** — skeleton (`current-plan.loading.html`).
   `aria-busy="true"` on container. No layout shift on hydration.
2. **Free** — `current-plan.free.mobile.html`. No Stripe customer
   block; no `Open billing portal` action; Payment & Invoices
   section uses `billing.free.paymentMethods.note`.
3. **Free, limits-reaching** —
   `current-plan.free.limits-reaching.html`. Calm upgrade banner
   appears at ≥ 80% utilization on any tracked row.
4. **Active Pro yearly** — `current-plan.pro-yearly.html`.
5. **Active Scale yearly** — `current-plan.scale-yearly.html`.
6. **Past due** — `current-plan.pro.overdue.html`. Banner copy
   uses `billing.pastDue.banner.*`; current-plan card shows
   `Next retry` (Stripe-provided) instead of `Next renewal`;
   failed-invoice row visible.
7. **Over-limit display** — `current-plan.pro.overlimit.html`.
   Display only; 0022 enforces. Highlight only over-limit rows;
   partner-orders row helper uses `billing.overLimit.row.orders`.
8. **Read-only viewer** — `current-plan.readonly.html`. All action
   buttons rendered with `aria-disabled="true"` and
   `aria-describedby` pointing at helper text
   `billing.readonly.helper`.
9. **Portal retry** — `current-plan.stripe-portal-retry-open.html`.
   Inline alert after `openWorkspaceBillingPortal` mutation
   failure; `Try again` re-runs the mutation.

## Dependencies

- Task 13 (GraphQL hooks).
- Task 14 (Plans & Pricing page that the `Change plan` /
  `Upgrade plan` CTAs link to or the modal opens from).
- Task 20 (change-plan modal owned there; this task only opens it).
- Task 21 (billing-success page) — handles `?checkout=success`
  return URL; this task only links to it.

## Scope

### Route

Add `apps/dashboard/src/routes/_app/$workspaceSlug/settings/billing.tsx`
(or the equivalent TanStack Router file). Gated by
`workspace.billing.view` (per task 04's permission catalog).
Lesser-permission users redirected to the workspace settings index.

### Page structure

Per spec §UI Notes → Billing settings page:

- Page header: "Billing" + subtitle "Manage your plan, payment,
  and invoices."
- **Current plan card** (always visible to view-permission users):
  - Plan display name + badge.
  - Billing interval (monthly / yearly).
	  - Subscription status badge using `billing.status.*` keys:
	    Free / Active / Past due / Canceling on {date} / Over limit.
	    Free state hides Stripe-only fields.
	  - Billing email and default payment method summary (brand, last4,
	    expiry) from nullable `workspaceBilling` Stripe summary fields
	    when present.
	  - Current period end date (or `Next retry: {date}` when past
	    due, using `workspaceBilling.nextPaymentAttemptAt` when Stripe
	    provides it).
  - `cancel_at_period_end` notice: "Your subscription cancels on
    {date}" rendered using `billing.status.canceling`.
  - Past-due banner (`billing.pastDue.banner.*`) when status =
    `past_due`.
  - Over-limit banner (`billing.overLimit.banner.*`) when
    `workspace_billing.over_limit=true` or any
    `workspaceBillingUsage` row shows `count > limit`.
  - Pending-change notice when `workspaceBilling.pendingPlanKey`
    is non-null: "Scheduled change to {pending plan} on
    {pendingEffectiveAt}".
- **Usage summary panel** (from `workspaceBillingUsage`):
  - One row per resource (active events / largest-event attendees /
    largest-event guestlists / largest-event partner orders /
    workspace users).
  - Unlimited rows (limit `null`): show `billing.usage.unlimited`
    copy `{count} used · Unlimited`; no progress bar.
  - Limited rows: progress bar + `{count} / {limit}`; `Near
    limit` badge at ≥ 80%; `Limit reached` at 100%.
  - Highlight only rows where `count > limit` per spec
    §Over-Limit Display Semantics.
- **Actions row** (each button gated by its permission):
  - **Upgrade plan** / **Change plan** (`workspace.billing.change_plan`):
    opens the change-plan modal (task 20). Copy switches based
    on current plan (`billing.actions.upgradePlan` for Free /
    Free limits-reaching; `billing.actions.changePlan` for paid
    plans).
  - **Manage billing** (`workspace.billing.open_portal`): calls
    `openWorkspaceBillingPortal` and opens the returned URL in a
    new window. On failure renders the **Portal retry** inline
    alert (state 9 above) with `Try again` CTA.
  - **Update payment method** (`workspace.billing.open_portal`,
    past-due variant): same mutation, but rendered as the primary
    CTA on the past-due banner.
  - **Reactivate subscription**: visible only when
    `cancel_at_period_end = true`; calls
    `reactivateWorkspaceSubscription`.
  - For **read-only viewers** (state 8), every action renders
    `aria-disabled="true"` with helper text
    `billing.readonly.helper`.
- **Invoice list** (gated by `workspace.billing.view_invoices`):
  - Uses the `workspaceBillingInvoices` GraphQL query / hook from
    tasks 06 and 13. Do not add a REST invoice proxy in 0020.
  - Each row: date, amount, status, "View invoice" (Stripe
    hosted URL), "Download PDF" (Stripe PDF URL).
  - "Load more" pagination.
  - On Free / no-Stripe-customer state, the list is hidden and
    the Payment & Invoices section shows
    `billing.free.paymentMethods.note`.

### Workspace settings sidebar update

Add a "Billing" entry to the workspace-settings sidebar /
navigation (in the existing settings layout). Label uses
`billing.nav.billingAndPlan`. Gated by `workspace.billing.view`.
Mirrors the existing `/roles` sub-route pattern.

### Redirect handling

When the route loads with `?checkout=success` or
`?checkout=cancelled` query parameters (from the Stripe Checkout
redirect):

- `success`: hand off rendering to the **billing success page**
  view (task 21) — same route, different sub-component selected
  by query param. The success page polls `workspaceBilling` and
  flips between confirmed and pending-webhook states.
- `cancelled`: silently strip the query param; no banner (the
  user intentionally backed out).

### Loading / error / empty

- Skeleton blocks per section (state 1).
- Mutation errors: inline toast + actionable retry where
  applicable. The `openWorkspaceBillingPortal` failure path
  renders the dedicated Portal retry inline alert (state 9).
- Invoice list empty state: "No invoices yet" (Free workspaces).

### Mobile

- Sections stack vertically.
- Usage progress bars remain legible at narrow widths.
- Per spec §Mobile Variants: minimum 44pt touch targets.

## Non-scope

- The Plans & Pricing page (task 14).
- The change-plan modal itself (task 20).
- The billing-success / pending-webhook page (task 21).
- Stripe Elements UI (out of MVP; task 16 only wires redirects to
  Stripe-hosted flows for Checkout / Portal).
- A/B testing.

## Implementation Notes

- The `Upgrade plan` / `Change plan` CTA opens the change-plan
  modal owned by task 20. The button reads
  `workspaceBilling.planKey` to pick the appropriate target plan
  card to highlight on open, but the modal itself decides the
  mutation per spec §Change-Plan Modal.
- Status badge colors per spec §UI Notes:
  - Free / Active: neutral / positive
  - Past due / Unpaid / Incomplete / Canceling: warning
  - Over limit: warning (red highlight on affected rows only)
- The status-to-banner mapping is implemented as a pure helper at
  `format-status-banner.ts` so task 18 can unit-test the matrix.
- Usage progress bar uses the existing UI primitive (or builds a
  small one if none exists).
- The "Manage billing" button opens the portal in a new window to
  avoid losing dashboard state if the user navigates inside the
  portal.
- Portal-retry inline alert preserves all current page state; the
  retry mutation runs in place without unmounting the page.

## Likely Files / Modules

- `apps/dashboard/src/routes/_app/$workspaceSlug/settings/billing.tsx` (new)
- `apps/dashboard/src/modules/workspaces/billing/components/billing-settings-page.tsx` (new)
- `apps/dashboard/src/modules/workspaces/billing/components/current-plan-card.tsx` (new)
- `apps/dashboard/src/modules/workspaces/billing/components/usage-panel.tsx` (new)
- `apps/dashboard/src/modules/workspaces/billing/components/billing-actions-row.tsx` (new)
- `apps/dashboard/src/modules/workspaces/billing/components/invoice-list.tsx` (new)
- `apps/dashboard/src/modules/workspaces/billing/components/portal-retry-alert.tsx` (new)
- `apps/dashboard/src/modules/workspaces/billing/components/past-due-banner.tsx` (new)
- `apps/dashboard/src/modules/workspaces/billing/components/over-limit-banner.tsx` (new)
- `apps/dashboard/src/modules/workspaces/billing/lib/format-status-banner.ts` (new)
- `apps/dashboard/src/modules/workspaces/billing/lib/format-status-label.ts` (new)
- `apps/dashboard/src/components/shell/workspace-settings-sidebar.tsx` (extend with Billing entry)

## Acceptance Criteria

- Route renders for users with `workspace.billing.view`; redirects
  others.
- Page renders correctly for **all nine** UI states listed in
  §UI state catalog. Each state verified against its design file
  during task 24 design QA.
- Current plan card shows the right state per plan and status.
- Usage panel renders per-resource counts vs limits; unlimited
  rows show `Unlimited` without progress bars.
- Past-due banner and "Next retry" date render when
  `subscription_status='past_due'`.
- Active paid states render billing email and payment-method summary
  when the nullable Stripe summary fields are present; they degrade
  cleanly when those fields are null.
- Over-limit banner renders when `over_limit=true` or any usage
  row exceeds the plan limit; only over-limit rows are
  highlighted.
- Pending-change notice renders when `pendingPlanKey` is set.
- Action row buttons each gated by their specific permission.
  Read-only billing viewers see disabled buttons with helper
  text.
- `Change plan` / `Upgrade plan` CTA opens the change-plan modal
  (task 20).
- `Manage billing` opens the portal in a new window; failures
  render the inline Portal retry alert.
- Reactivate button visible only when `cancel_at_period_end=true`.
- Invoice list paginates correctly; hidden / placeholder for Free.
- Invoice list uses opaque GraphQL invoice ids / cursors and never
  displays raw Stripe IDs.
- `?checkout=success` hands off to the billing-success view (task
  21); `?checkout=cancelled` silently strips the param.
- Workspace settings sidebar gains the `Billing & plan` entry.
- Mobile variants match the corresponding `.mobile.html` files.

## Test Expectations

- Pure-helper Vitest tests:
  - Status-to-banner mapper (input `subscription_status`,
    `over_limit`, `cancel_at_period_end`, `pending_plan_key` →
    output banner identifier).
  - Status badge label mapping.
  - Cancel / Reactivate visibility predicate.
  - Permission-state helper for the action row (input role +
    permission set → output enabled/disabled state for each
    action button).
- Manual: visual verification against every state's design file
  during task 24.

## Permission / Security Notes

- Each action button uses its specific permission key via the
  helpers from task 13.
- Frontend permission gates are convenience; backend remains
  authoritative (every mutation re-checks).
- Read-only billing viewers must see disabled CTAs; backend
  mutations reject regardless.

## Activity Logging Notes

- Cancel / reactivate / plan-change mutations write activity rows
  via the backend (tasks 08 and 22); this page does not write
  activity directly.

## Handoff Notes

- Task 17 owns the i18n + accessibility polish.
- Task 18 covers the test additions.
- Task 19 runs the full manual QA.
- Task 20 owns the change-plan modal that this page opens.
- Task 21 owns the success / pending-webhook view that this page
  hands off to on `?checkout=success`.
- Task 24 runs the design QA checklist.
