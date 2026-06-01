# 17. Dashboard i18n + accessibility

## Goal

Add English i18n keys for every billing dashboard surface and
polish accessibility on the Plans & Pricing page, billing settings
page, change-plan modal, billing-success page, and shared status
badges / confirmation dialogs.

## Dependencies

- Tasks 14 (Plans & Pricing page), 15 (billing settings page), 20
  (change-plan modal), 21 (billing success / pending-webhook).

## Scope

### i18n keys

The full catalog is locked in
[spec §Copy & i18n Keys](../../specs/0020-billing-and-subscription-mvp.md#copy--i18n-keys).
Register every key listed there with its default English copy.
Use dot-separated nested keys consistent with existing patterns
in the current English locale structure (for example
`packages/i18n/src/locales/en/` in the current repo).

Cover (at minimum):

- `billing.nav.*` — sidebar labels (`billingAndPlan`,
  `plansAndPricing`).
- `billing.status.*` — status-badge / banner labels (`free`,
  `active`, `pastDue`, `canceling`, `overLimit`).
- `billing.actions.*` — every CTA label, including `upgradePlan`,
  `changePlan`, `manageBilling`, `openBillingPortal`,
  `updatePaymentMethod`, `scheduleDowngrade`, `confirmUpgrade`,
  `confirmDowngrade`, `contactUs`, `continueToCheckout`,
  `continueToWorkspace`, `goToBillingSettings`,
  `compareAllPlans`, `viewUsage`, `tryAgain`.
- `billing.success.*` — confirmed + pending titles and body.
- `billing.portal.error.*` — Portal retry alert.
- `billing.overLimit.banner.*` and `billing.overLimit.row.orders`.
- `billing.pastDue.banner.*` and `billing.pastDue.nextRetry`.
- `billing.readonly.helper`.
- `billing.free.paymentMethods.note`.
- `billing.usage.unlimited`, `billing.usage.nearLimit`,
  `billing.usage.limitReached`.
- `billing.modal.title.upgrade`, `billing.modal.title.downgrade`,
  `billing.modal.downgrade.warning.overLimit`.
- `billing.plans.*` — per-plan display names, descriptions,
  audience taglines.
- `billing.limits.*` — per-resource labels ("Attendees per event",
  "Active events", "Workspace users", etc.). Use `Unlimited` as
  the placeholder for `null` limits.
- `billing.features.*` — per-feature-flag display labels (for
  the comparison table).
- `billing.errors.*` — error code → user-friendly mapping
  (`BILLING_NO_SUBSCRIPTION`,
	  `BILLING_INVALID_TARGET_PLAN`,
	  `BILLING_STRIPE_UPDATE_FAILED`,
	  `BILLING_SUBSCRIPTION_ALREADY_EXISTS`,
	  `INVALID_INPUT`, generic Stripe errors). `PLAN_LIMIT_EXCEEDED`
	  and enforcement-specific copy are owned by 0022.

Under `email.billing.*` (extending the existing email namespace):

- `email.billing.<template>.subject` — one subject per template.
- `email.billing.<template>.body.*` — body content per template
  (`subscription_started`, `payment_succeeded`, `payment_failed`,
  `subscription_canceled`, `subscription_reactivated`,
  `trial_ending`).
- The `payment_failed` template's CTA links to the authenticated
  `/$workspaceSlug/settings/billing` page (per spec §Email footer);
  do not embed a pre-generated Stripe Portal URL.
- Reuse `email.footer.*` for the footer (already present in 0010).

### Accessibility polish

- **Status badges**: include `aria-label` with the status string
  (e.g. `aria-label="Subscription active"`,
  `aria-label="Subscription past due"`).
- **Past-due banner**: rendered with `role="alert"`.
- **Over-limit banner**: rendered with `role="alert"` plus
  `aria-live="polite"` (it can appear asynchronously when usage
  changes).
- **`cancel_at_period_end` / canceling notice**: rendered with
  `role="status"`.
- **Read-only disabled CTAs**: rendered with
  `aria-disabled="true"` and `aria-describedby` pointing at the
  helper text containing `billing.readonly.helper`. Each button
  must still be focusable so screen readers announce both the
  label and the helper text.
- **Pending-webhook polling indicator (task 21)**: status
  container marked with `aria-live="polite"` so transition from
  pending → confirmed is announced.
- **Loading skeletons**: containers marked with `aria-busy="true"`
  during fetch and removed on hydration.
- **Pricing toggle (monthly / yearly)**: keyboard-operable with
  Space; `aria-checked` reflects selection.
- **Plan card CTAs**: `aria-label` includes plan name + price (
  `aria-label="Upgrade to Pro, €49 per month, billed annually"`).
- **Usage progress bars**: `role="progressbar"` with
  `aria-valuenow`, `aria-valuemax`, `aria-valuetext`.
- **Change-plan modal**: focus trap via existing `@runsheet/ui`
  `Dialog` / `Sheet` primitives; primary action gets default
  focus. ESC closes only on desktop modal variant; on mobile
  full-screen sheet, an explicit close button is provided.
- **Confirmation dialogs (cancel / reactivate)**: focus trap;
  primary action is default focus.
- **Manage billing button**: `aria-label="Manage billing in
  Stripe (opens new window)"`.
- **Portal retry alert**: rendered with `role="alert"` so screen
  readers announce it when it appears.

## Non-scope

- Other language translations (English only).
- Visual design polish beyond accessibility (designs are the
  canonical UI reference; see task 24 for design QA).

## Implementation Notes

- Per [docs/i18n.md](../../i18n.md), each new namespace is a
  separate file under `packages/i18n/src/locales/en/`. The
  `useTranslation` hook resolves keys; the existing helpers
  handle interpolation.
- Status badge mapping helper lives in task 15's
  `format-status-label.ts`; this task ensures the i18n keys for
  every status are present.
- Email template strings are consumed by the React Email
  components in task 09; this task adds the keys and the
  components reference them via `translate(...)` calls.

## Likely Files / Modules

- `packages/i18n/src/locales/en/billing.ts` (new or extended)
- `packages/i18n/src/locales/en/email.ts` (extend with
  `billing.*`)
- Existing component files updated to reference new keys (touch
  multiple files from tasks 14, 15, 20, 21)

## Acceptance Criteria

- Every key from spec §Copy & i18n Keys is registered with the
  default English copy listed.
- All consumer components reference i18n keys (no hardcoded
  strings).
- All listed accessibility annotations are in place.
- Keyboard-only navigation works through Plans & Pricing,
  billing settings, change-plan modal (incl. mobile sheet
  variant), and billing-success pages.
- Screen reader announcements (manually verified with VoiceOver
  or NVDA) are correct for status badges, banners, polling
  status, and disabled read-only CTAs.

## Test Expectations

- i18n: lint / type-check ensures every consumer reference
  resolves to an existing key.
- Accessibility: a manual pass with a screen reader against
  Plans & Pricing, billing settings, change-plan modal, and the
  billing-success page (covers all nine billing-settings UI
  states).

## Permission / Security Notes

- N/A.

## Activity Logging Notes

- N/A.

## Handoff Notes

- Task 19 includes accessibility verification in the manual QA
  checklist.
- Task 24 (design QA) confirms every state matches its design
  file; i18n copy is part of that confirmation.
