# 09. Backend billing email templates

## Goal

Register five new transactional email templates with the 0010
outbox + React Email registry. Wire them from the webhook handlers
(task 07) and cancel mutation (task 08). Respect 0019 email-
preferences for configurable types; mandatory types bypass the
preference check.

## Dependencies

- Task 07 (webhook handlers that enqueue some of these emails).
- Task 08 (cancel mutation that may enqueue).
- 0010 (transactional email infrastructure).
- 0019 (email-preferences catalog; payment_failed mandatory, rest
  configurable).

## Scope

### New templates

Register in `packages/email/src/registry.ts`:

| Template key | Trigger | Criticality (per 0019) |
|---|---|---|
| `system.billing.subscription_started.v1` | `checkout.session.completed` webhook | configurable |
| `system.billing.payment_succeeded.v1` | `invoice.payment_succeeded` webhook | configurable |
| `system.billing.payment_failed.v1` | `invoice.payment_failed` webhook | **mandatory** |
| `system.billing.subscription_canceled.v1` | `cancelWorkspaceSubscription` mutation (task 08); `customer.subscription.deleted` webhook only when cancellation was Stripe-originated and not already notified | configurable |
| `system.billing.subscription_reactivated.v1` | `reactivateWorkspaceSubscription` mutation (task 08) | configurable |
| `system.billing.trial_ending.v1` (placeholder for future trials/coupons spec) | (none in MVP — registered as a placeholder) | configurable |

### React Email components

Create one component per template under
`packages/email/src/templates/billing/`. Each component follows the
existing template structure (Shell header, Main card, footer with
notification-settings link). Content per template:

- **subscription_started**: "Welcome to {planName}. Your
  subscription is active." + plan details.
- **payment_succeeded**: "Receipt for {planName}." + amount, period,
  link to the authenticated billing settings page for invoice access.
- **payment_failed**: "Your payment couldn't be processed." +
  amount, retry guidance, link to the authenticated billing settings
  page.
- **subscription_canceled**: "Your subscription will end on {date}." +
  effective date, link to reactivate.
- **subscription_reactivated**: "Welcome back. Your subscription is
  active again." + plan details.
- **trial_ending** (placeholder): minimal content; will be filled
  in when the trials/coupons follow-up spec lands.

### Enqueue integration

- Webhook handlers (task 07) and the cancel mutation (task 08) call
  the existing 0010 outbox enqueue helper. Use the current 0019
  catalog / preference enforcement path in `enqueueEmail` with
  `recipientUserId` set for every configurable billing type; do not
  invent a separate `shouldSendEmail` bypass helper.
- The `payment_failed` template is registered as mandatory in the
  email catalog and always enqueues through the existing mandatory
  classification path.
- Recipients are the **workspace Owner** for billing emails
  (locked: billing communications go to the Owner of record, not
  the deactivating user or the actor). Future spec may extend to
  Admins.
- If the Owner recipient cannot be resolved from an active Owner
  membership, log a structured safe warning and skip the email rather
  than failing the webhook or mutation flow.

### Email-template strings

Add i18n keys under `email.billing.*` in
`packages/i18n/src/locales/en/email.ts` (or the equivalent file
per repo convention).

### Email package key support

The existing email package may only accept two-segment system keys
such as `system.workspace_deactivated.v1`. This task owns expanding
the email template-key parser, schemas, registry definitions, and
tests so dotted billing keys such as
`system.billing.payment_failed.v1` are valid everywhere before the
new templates are registered.

## Non-scope

- Workspace deactivation email (already exists from 0015).
- Other transactional emails outside billing.
- Frontend rendering of email previews (handled by the existing
  email preview infrastructure from 0010).

## Implementation Notes

- The `payment_failed` email's "Resolve payment" CTA links to the
  authenticated dashboard at
  `/$workspaceSlug/settings/billing`. **The email does NOT
  embed a pre-generated Stripe Customer Portal URL** — Portal
  sessions expire in minutes and would leak access if the email
  is forwarded. The Portal session is created at click time when
  the authenticated user invokes `openWorkspaceBillingPortal`
  (per spec §Email footer).
- This rule applies to every billing email that needs to link
  back to the billing surface: link to the authenticated page,
  never to a pre-generated Stripe URL.
- All templates inherit the existing 0010 footer layout, including
  the "Manage email preferences" link that resolves to
  `/workspaces?account=notifications` (per 0019/current dashboard
  convention).
- Mandatory-type templates skip the preference check at enqueue
  time AND skip the unsubscribe-link generation at render time.
- The trial-ending template is a placeholder so the registry
  reserves the slot without breaking type-safety; it ships with
  minimal content and is filled in by the future trials spec.
- Billing email payloads must contain only safe product data: workspace
  name, plan display name, billing interval, relevant dates, safe
  amount/currency display strings, and the authenticated billing
  settings URL. They must not include Stripe customer IDs,
  subscription IDs, event IDs, raw invoice IDs, card data, or hosted
  Checkout/Portal/invoice URLs.
- Cancellation emails are deduped by workspace + effective date so
  `cancelWorkspaceSubscription` and a later
  `customer.subscription.deleted` webhook do not notify twice for the
  same cancellation. Deactivation-triggered billing outbox
  cancellation does not send a user-facing cancellation email.

## Likely Files / Modules

- `packages/email/src/templates/billing/subscription-started/index.tsx` (new)
- `packages/email/src/templates/billing/payment-succeeded/index.tsx` (new)
- `packages/email/src/templates/billing/payment-failed/index.tsx` (new)
- `packages/email/src/templates/billing/subscription-canceled/index.tsx` (new)
- `packages/email/src/templates/billing/subscription-reactivated/index.tsx` (new)
- `packages/email/src/templates/billing/trial-ending/index.tsx` (new, placeholder)
- `packages/email/src/template-key.ts` (extend dotted system template
  key parsing)
- `packages/email/src/schemas.ts` (schema update for dotted keys)
- `packages/email/src/registry.ts` (register all six)
- `packages/email/src/definitions.ts` (add definitions)
- `packages/email/src/types.ts` (extend TemplateKey union)
- `packages/i18n/src/locales/en/email.ts` (extend with `billing.*` keys)
- Apps/api webhook handlers (task 07) — enqueue calls
- `apps/api/src/modules/billing/mutations/cancel-workspace-subscription.ts` (task 08) — enqueue call

## Acceptance Criteria

- Six new templates registered with documented keys, criticality,
  and retention.
- `payment_failed` is classified mandatory and bypasses 0019
  preferences.
- Other five (or four post-launch; the placeholder doesn't ship
  emails) are configurable and respect 0019 preferences.
- All templates render correctly in the email preview app.
- Dotted `system.billing.*.v1` keys pass email package parsing,
  schema validation, registry typing, and preview rendering.
- Billing CTAs link to authenticated dashboard billing routes, not
  pre-generated Stripe Customer Portal URLs.
- Recipients are the workspace Owner of record (not the actor).
- New i18n keys under `email.billing.*`.

## Test Expectations

- Email template snapshot tests verify rendered HTML matches
  the design.
- Email package unit tests verify dotted `system.billing.*.v1`
  template keys parse, validate, and register correctly.
- Backend integration tests verify:
  - `payment_failed` is enqueued regardless of preference.
  - Other templates respect the preference.
- Manual preview verification of each template in the email
  preview app (existing 0010 surface).

## Permission / Security Notes

- Mandatory emails CANNOT be opted-out via 0019 preferences.
- Billing emails must not include pre-generated Customer Portal URLs.
  Portal sessions are created only by the authenticated
  `openWorkspaceBillingPortal` mutation.
- No card data appears in any email. Hosted Stripe Checkout and
  Customer Portal own card collection.

## Activity Logging Notes

- N/A in this task (the activity rows are written by task 07 and
  task 08 alongside the email enqueue).

## Handoff Notes

- 0019 owns the dashboard email-preferences UI. This task registers
  the billing email types so the existing preferences surface can show
  the configurable billing entries.
- Task 17 polishes the i18n + accessibility of the templates.
