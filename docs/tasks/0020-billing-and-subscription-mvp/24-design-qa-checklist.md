# 24. Design QA checklist

## Goal

Run a final manual design-QA pass before merging the 0020 stack.
For every MVP billing design file, a reviewer compares the
implementation against the canonical `.html` (and matching `.png`
screenshot) and initials the row. Any mismatch is a blocker.

Reference-only files (`plans-pricing.html` and
`plans-pricing.mobile.html`) are explicitly excluded from this
checklist because they are not part of MVP acceptance (see
§Future in the spec).

## Dependencies

- All UI tasks: 14 (Plans & Pricing page), 15 (billing settings
  page), 20 (change-plan modal), 21 (billing success +
  pending-webhook).
- Task 17 (i18n keys must be in place so the rendered copy is the
  same that designs document).

## Scope

### Pre-flight

- Pull the latest 0020 branch into a local dev environment.
- Run the dashboard at a desktop viewport (≥ 1280px) and a
  representative mobile viewport (390 × 844, e.g. iPhone 14
  Pro).
- Sign in as a workspace owner and an Admin (read-only billing
  viewer). Configure Stripe test mode if any state requires a
  live Checkout.
- Open the matching `.html` and `.png` design file alongside the
  rendered implementation. Use the spec
  [§Design References](../../specs/0020-billing-and-subscription-mvp.md#design-references)
  table for the route / trigger of each state.

### Checklist

Each row is a single design file (or design pair) plus its URL
or trigger. The reviewer enters their initials in the **Match**
column on confirmation and adds notes for any discrepancies.

| # | Design file(s) | Variant | UI state | URL / trigger | Match (initials) | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `billing-success.html`, `billing-success.mobile.html` | Desktop + mobile | Billing success — confirmed | Complete Stripe Checkout in test mode; land on `/$workspaceSlug/settings/billing?checkout=success` with webhook already applied. |  |  |
| 2 | `billing-success.pending-webhook.html` | Desktop | Billing success — pending webhook | Same route, with webhook listener paused so `subscriptionStatus` is still `free` on return. |  |  |
| 3 | `change-plan.free-to-pro.html` | Desktop | Change-plan modal — Free → Pro | On Free workspace, click `Upgrade plan` → modal opens with Pro target. |  |  |
| 4 | `change-plan.pro-to-scale.html`, `change-plan.pro-to-scale.mobile.html` | Desktop + mobile | Change-plan modal — Pro → Scale (upgrade) | On Pro workspace, click `Change plan` on Scale card. |  |  |
| 5 | `change-plan.pro-to-free.html`, `change-plan.pro-to-free.mobile.html` | Desktop + mobile | Change-plan modal — paid → Free (scheduled downgrade; Pro-named design reused for Scale) | On Pro and Scale workspaces, click `Change plan` on Free card. Verify over-limit warning when applicable. |  |  |
| 6 | `plans-pricing.enterprise-contact.html` | Desktop | Plans & pricing — Enterprise contact block | On Pro workspace, click `Contact us` in the Enterprise block. Verify no Enterprise modal target. |  |  |
| 7 | `current-plan.loading.html` | Desktop | Billing settings — Loading skeleton | Throttle network in devtools and reload `/$workspaceSlug/settings/billing`. |  |  |
| 8 | `current-plan.free.mobile.html` | Mobile | Billing settings — Free | Free workspace; mobile viewport; navigate to billing settings. |  |  |
| 9 | `current-plan.free.limits-reaching.html` | Desktop | Billing settings — Free, limits-reaching | Use a Free workspace where any usage ratio is ≥ 80%. |  |  |
| 10 | `current-plan.pro-yearly.html`, `current-plan.pro-yearly.mobile.html` | Desktop + mobile | Billing settings — Active Pro yearly | Workspace on Pro yearly; navigate to billing settings. |  |  |
| 11 | `current-plan.scale-yearly.html`, `current-plan.scale-yearly.mobile.html` | Desktop + mobile | Billing settings — Active Scale yearly | Workspace on Scale yearly. |  |  |
| 12 | `current-plan.pro.overdue.html` | Desktop | Billing settings — Past due | Trigger `invoice.payment_failed` via Stripe CLI; reload billing settings. |  |  |
| 13 | `current-plan.pro.overlimit.html` | Desktop | Billing settings — Over-limit display | Flip `workspace_billing.over_limit=true` via repo helper or push usage past a plan limit. |  |  |
| 14 | `current-plan.readonly.html` | Desktop | Billing settings — Read-only viewer | Sign in as Admin (read-only billing viewer) and load billing settings. |  |  |
| 15 | `current-plan.stripe-portal-retry-open.html` | Desktop | Billing settings — Portal retry | Force `openWorkspaceBillingPortal` to fail (e.g. revoke Stripe test key temporarily) and click `Manage billing`. |  |  |
| 16 | `plans-pricing.current-pro-yearly.html`, `plans-pricing.current-pro-yearly.mobile.html` | Desktop + mobile | Plans & pricing — authenticated, current Pro yearly | Workspace on Pro yearly; navigate to `/$workspaceSlug/settings/billing/upgrade`. |  |  |

The two reference-only files (`plans-pricing.html` and
`plans-pricing.mobile.html`) are **not** included in this
checklist.

### Cross-cutting checks (also reviewer-initialled)

- [ ] Page header reads `Plans & pricing` (not "Pricing page" or
  "In-app upgrade").
- [ ] Status badges use `billing.status.*` copy (not hardcoded).
- [ ] Unlimited usage rows show `{count} used · Unlimited` (no
  progress bar; no `∞`).
- [ ] `Near limit` badge appears only ≥ 80%; `Limit reached`
  only at 100%.
- [ ] Read-only billing viewer sees `aria-disabled="true"` action
  buttons with helper text from `billing.readonly.helper`.
- [ ] Past-due banner appears with `role="alert"`; over-limit
  banner appears with `role="alert"` + `aria-live="polite"`.
- [ ] Mobile change-plan modal renders as a full-screen sheet
  with full-width CTAs and ≥ 44pt touch targets.
- [ ] No console CSP violations on any state.
- [ ] No console errors on any state.

### Recording results

- Save the completed checklist as a markdown comment on the PR
  (or paste into the PR description), with initials per row.
- Any mismatch becomes a blocker — open a sub-issue or fix
  in-scope before requesting re-review.

## Non-scope

- Stripe end-to-end test-mode QA (task 19).
- Accessibility deep dive (task 17 covers the polish; this task
  spot-checks ARIA annotations as part of the cross-cutting
  checks).
- Performance / load testing.

## Implementation Notes

- This task is performed by a developer or QA engineer, not
  Claude / AI.
- The reviewer should be someone other than the implementer of
  tasks 14 / 15 / 20 / 21 to provide fresh eyes.
- For state #2 (pending-webhook) and state #15 (portal retry),
  document the exact steps to reproduce in the PR so the
  reviewer can re-run them deterministically.

## Likely Files / Modules

- N/A (manual QA; no code changes). The completed checklist is
  attached to the PR.

## Acceptance Criteria

- Every row in the checklist is initialled by the reviewer.
- Every cross-cutting check is initialled.
- Any mismatch has been resolved or filed as a follow-up with
  product / design approval.

## Test Expectations

- This task IS the design QA pass.

## Permission / Security Notes

- N/A (read-only manual verification).

## Activity Logging Notes

- N/A.

## Handoff Notes

- Task 19 manual QA (Stripe test mode) runs after this checklist
  is initialled. The two QA passes are complementary: design QA
  confirms the implementation matches the canonical UI; Stripe
  QA confirms the backend behaviors end-to-end.
- Production deployment requires both QA passes to be complete.
