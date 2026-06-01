# 20. Dashboard change-plan modal

## Goal

Implement the change-plan modal (desktop) / full-screen sheet
(mobile) that opens from billing settings CTAs and Plans & Pricing
card CTAs. The modal covers the self-service target-path groups:

- Free → Pro
- Free → Scale
- Pro → Scale (upgrade)
- Scale → Pro (scheduled downgrade)
- Pro / Scale → Free (scheduled cancellation; use the Pro-named
  design file for the paid-to-Free UI)

This task wires the UI and the mutation calls per spec §Change-Plan
Modal; it does not implement the mutations themselves.

Enterprise is not selectable in this modal. Enterprise CTAs live as
contact-only links outside the modal and never call Checkout,
Customer Portal, or `changeWorkspaceSubscriptionPlan`.

## Design references

- `docs/designs/billing/change-plan.free-to-pro.html` — Free → Pro
- `docs/designs/billing/change-plan.pro-to-scale.html`,
  `change-plan.pro-to-scale.mobile.html` — Pro → Scale
- `docs/designs/billing/change-plan.pro-to-free.html`,
  `change-plan.pro-to-free.mobile.html` — paid → Free (design file
  name is Pro-specific but is reused for Scale → Free)

See [spec §Change-Plan Modal](../../specs/0020-billing-and-subscription-mvp.md#change-plan-modal)
and [docs/designs/billing/README.md](../../designs/billing/README.md).

## Dependencies

- Task 13 (`useStartWorkspaceCheckout`,
  `useChangeWorkspaceSubscriptionPlan`,
  `useCancelWorkspaceSubscription` hooks).
- Task 14 (Plans & Pricing page that opens the modal).
- Task 22 (`changeWorkspaceSubscriptionPlan` backend mutation).

## Scope

### Form factor

- Desktop: centered modal dialog using the existing
  `@runsheet/ui` `Dialog` primitive. ESC closes; clicking outside
  closes.
- Mobile: full-screen sheet using the existing `Sheet` primitive
  (or equivalent). Explicit close button at the top-left.

### Body composition

- Header copy:
  - Upgrade direction → `billing.modal.title.upgrade` ("Upgrade to
    {plan}").
  - Downgrade direction → `billing.modal.title.downgrade`
    ("Downgrade to {plan}").
- Current plan summary card on the left (desktop) / top (mobile)
  using the same `PlanCard` primitive as the Plans & Pricing page.
- Target plan summary card on the right (desktop) / below (mobile).
- Monthly / yearly interval toggle when the target is Pro or Scale.
- Inline over-limit warning when downgrading and the 0020
  display-only downgrade preflight reports that current
  `workspaceBillingUsage` exceeds the target plan's catalog limits.
  Copy: `billing.modal.downgrade.warning.overLimit`. This warning
  does not block submission and must not call or implement 0022
  enforcement.

### Target-plan behavior

| From → To | Mutation | Primary CTA | Notes |
| --- | --- | --- | --- |
| Free → Pro | `startWorkspaceCheckout(planKey: PRO, interval)` → redirect to `checkoutUrl` | `Continue to checkout` (`billing.actions.continueToCheckout`) | Top-level navigation to Stripe Checkout. On return, task 21 handles `?checkout=success`. |
| Free → Scale | `startWorkspaceCheckout(planKey: SCALE, interval)` → redirect to `checkoutUrl` | `Continue to checkout` | Same. |
| Pro → Scale | `changeWorkspaceSubscriptionPlan(planKey: SCALE, interval)` | `Confirm upgrade` (`billing.actions.confirmUpgrade`) | Synchronous; no redirect. Modal closes on success; billing settings page refetches `workspaceBilling`. |
| Scale → Pro | `changeWorkspaceSubscriptionPlan(planKey: PRO, interval)` | `Confirm downgrade` (`billing.actions.confirmDowngrade`) | Synchronous; no redirect. Backend schedules the change at period end via Stripe Subscription Schedule. UI shows current Scale plan stays active until `pendingEffectiveAt`. |
| Pro / Scale → Free | `cancelWorkspaceSubscription(workspaceId)` | `Schedule downgrade` (`billing.actions.scheduleDowngrade`) | Synchronous; no redirect. Sets `cancel_at_period_end=true`. Over-limit warning rendered when applicable. |

Before locking the Enterprise target, grep for an existing in-app
contact route in repo conventions
(`rg "contact|sales" apps/dashboard/src/routes`); if one exists,
swap the mailto for that route.

### Permission gating

- Modal only opens when the user holds
  `workspace.billing.change_plan`.
- Read-only billing viewers (per spec §Read-Only State) cannot
  open the modal; the parent page renders the trigger button
  disabled with helper text `billing.readonly.helper`.
- The mutation hooks call the backend, which re-checks permission
  and rejects with `FORBIDDEN` if the frontend
  state is bypassed.

### Error handling

- Map backend error codes to user-friendly i18n keys per task 17's
  `billing.errors.*`:
  - `BILLING_NO_SUBSCRIPTION`
  - `BILLING_INVALID_TARGET_PLAN`
  - `BILLING_STRIPE_UPDATE_FAILED`
  - `BILLING_SUBSCRIPTION_ALREADY_EXISTS` (rare; surfaces when the
    backend rejects `startWorkspaceCheckout` because a paid
    subscription already exists — should not normally happen if
    the page state is current).
- Errors render inline at the modal's footer above the CTAs;
  retry remains possible.
- For Free → Pro / Free → Scale: if Stripe Checkout creation
  fails, the modal stays open with the error and a `Try again`
  CTA.

### Mobile-specific

- Full-screen sheet (no backdrop fade).
- CTAs render full-width at the bottom of the sheet, pinned to
  viewport.
- All touch targets ≥ 44pt.
- Layout per `change-plan.pro-to-free.mobile.html` and
  `change-plan.pro-to-scale.mobile.html`.

## Non-scope

- Implementing `changeWorkspaceSubscriptionPlan` backend (task 22).
- Implementing `startWorkspaceCheckout` backend (task 05).
- Implementing `cancelWorkspaceSubscription` backend (task 08).
- Billing settings page (task 15) and Plans & Pricing page (task
  14) — they open this modal but the modal itself is here.
- Billing success / pending-webhook page (task 21).
- i18n key catalog and a11y polish (task 17).

## Implementation Notes

- The modal accepts `{ currentPlanKey, targetPlanKey, currentInterval }`
  as props; the parent decides which target to open it for.
- The CTA dispatch logic is a pure helper at
  `change-plan-modal-target.ts` so task 18 can unit-test the
  matrix.
- Monthly/yearly toggle is hidden when the target is Free
  (no interval) or Enterprise (no self-service interval).
- The over-limit warning component uses the already-loaded
  `workspaceBillingUsage` data plus `planCatalog` limits to compute
  a local display-only overrun predicate for the target plan. Keep it
  as a pure helper so task 18 can unit-test it. Do not import 0022
  enforcement helpers or block the mutation in 0020.

## Likely Files / Modules

- `apps/dashboard/src/modules/workspaces/billing/components/change-plan-modal.tsx` (new)
- `apps/dashboard/src/modules/workspaces/billing/components/change-plan-modal.mobile.tsx` (new — full-screen sheet variant; or the desktop component switches form factor responsively)
- `apps/dashboard/src/modules/workspaces/billing/components/downgrade-warning.tsx` (new)
- `apps/dashboard/src/modules/workspaces/billing/lib/change-plan-modal-target.ts` (new — pure helper that maps `(current, target)` → mutation + CTA copy)

## Acceptance Criteria

- Modal opens from billing settings page (task 15) and Plans &
  Pricing page (task 14) CTAs.
- Header copy switches between Upgrade and Downgrade based on
  direction.
- All six target-path groups invoke the correct mutation (or mailto)
  with the correct CTA copy.
- Pro → Scale and Scale → Pro never trigger Stripe Checkout.
- Pro / Scale → Free uses `cancelWorkspaceSubscription` only and shows
  `Schedule downgrade` CTA.
- Enterprise target opens mailto (or configured contact route)
  and invokes no mutation.
- Over-limit warning renders when the display-only downgrade preflight
  finds current usage over the target plan limits on paid → Free or
  Scale → Pro paths.
- Read-only billing viewers cannot open the modal; backend
  mutations reject regardless.
- Backend errors render inline with retry CTA.
- Desktop layout matches the corresponding `change-plan.*.html`
  files; mobile layout matches the `.mobile.html` files.

## Test Expectations

- Pure-helper Vitest tests (in task 18) for the matrix and
  CTA-copy mapping, including the display-only downgrade-overrun
  predicate.
- Manual: walk every target path through Stripe test mode (task
  19).
- Design QA against each design file (task 24).

## Permission / Security Notes

- Permission gating is convenience; backend mutations remain
  authoritative.
- The Enterprise mailto target does not transmit any workspace
  state; it is a static `mailto:` link.

## Activity Logging Notes

- Activity rows are written by the underlying backend mutations
  (`billing.plan_changed` from task 22;
  `billing.subscription_canceled` from task 08); this task does
  not write activity directly.

## Handoff Notes

- Task 22 must ship before this task to wire Pro ↔ Scale paths.
- Task 21 owns the post-Checkout success / pending-webhook view
  that the Free → Pro / Free → Scale paths return to.
- Task 24 runs the design QA against every modal state.
