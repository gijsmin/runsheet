# Billing & Subscription MVP

## Status

shipped

The billing & subscription MVP has landed on `main` (workspace_billing,
billing_action_outbox, stripe_events, Stripe SDK and Checkout/Customer
Portal mutations, webhook route + handlers, cancel/reactivate/change-plan
mutations, six billing email templates, billing settings page and
plans/upgrade pages, change-plan modal, success-pending polling, design
QA). Limit enforcement is owned by
[0022-plan-limits-and-enforcement.md](0022-plan-limits-and-enforcement.md);
this spec covers subscription state, billing UI, and Stripe wiring
without enforcing limits.

## Audit notes (2026-05-21)

- Final status: `shipped`.
- Evidence:
  - Schema: `packages/database/src/schema/workspace-billing.ts`,
    `billing-action-outbox.ts`, `stripe-events.ts`. Migration
    `0008_low_scourge.sql` introduces the billing-action outbox;
    `0009_small_vulcan.sql` adds the billing-summary snapshot columns.
  - Mutations: `start-workspace-checkout.ts`,
    `cancel-workspace-subscription.ts`,
    `change-workspace-subscription-plan.ts`,
    `open-workspace-billing-portal.ts`,
    `reactivate-workspace-subscription.ts` under
    [apps/api/src/modules/billing/mutations/](../../apps/api/src/modules/billing/mutations).
  - Webhook route at
    `apps/api/src/modules/billing/routes/webhook.ts` and handler set
    at `apps/api/src/modules/billing/webhook/` with integration test
    `stripe-webhook.integration.test.ts`.
  - Billing-action outbox worker at `packages/billing/src/outbox/` with tests;
    startup is owned by `apps/worker`.
  - Six billing email templates under
    `packages/email/src/templates/billing/` registered in
    `packages/email/src/registry.ts`.
  - Dashboard routes
    [apps/dashboard/src/routes/_app/$workspaceSlug/settings/billing/index.tsx](../../apps/dashboard/src/routes/_app/$workspaceSlug/settings/billing/index.tsx),
    `upgrade.tsx`, `plans.tsx`, plus component library at
    `apps/dashboard/src/modules/workspaces/billing/`.
  - Tests:
    `plan-catalog.test.ts`, `mapper.test.ts`,
    `stripe-client.test.ts`,
    `stripe-mutations.integration.test.ts`,
    `stripe-subscription-management.integration.test.ts`,
    `read-model.integration.test.ts`,
    `workspace-billing-invoices.integration.test.ts`,
    `sync-billing-summary.test.ts`.
- Remaining gaps: none material. Production cutover still depends on
  Stripe live-mode keys per the rollout notes.

## Context

Today the workspace record carries no billing or subscription state.
[docs/domains/workspaces.md §Billing Restrictions](../domains/workspaces.md)
explicitly defers billing:

> Billing is not part of MVP. No workspace actions are billing-gated
> in MVP. The MVP workspace record does not store billing or
> subscription state, and no MVP flow checks billing state before
> performing actions.

The `workspace.manage_billing (future)` permission key is reserved in
the permission catalog at
[docs/domains/users-roles-and-permissions.md](../domains/users-roles-and-permissions.md)
but never checked.
[0001-core-foundation.md §Non-Goals](0001-core-foundation.md) and
[0015-workspace-deactivation-and-deletion.md §D4](0015-workspace-deactivation-and-deletion.md)
both confirm billing is future-deferred.

Zero billing code exists today: no Stripe SDK, no env vars, no
GraphQL surface, no UI, no email templates beyond the existing
operational set, no migrations. This spec introduces all of those at
once for the first commercial launch.

Runsheet is a professional event operations platform; pricing is
B2B-oriented, not a generic ticket-marketplace. **Stripe is the
primary payment provider.** Mollie is not designed for in v1.
Pricing is displayed **excluding VAT, in EUR**. The marketing tagline
is "Start free. Upgrade when your event operations become serious."
Attendee limit is the **primary visible pricing metric**; active
event count is the secondary visible metric. The only order-related
billing metric is **Partner orders per event**; never describe it as
only "orders".

This spec covers **Runsheet's own SaaS subscriptions only**.
Organizer-to-attendee payment collection (Stripe Connect) is a
documented successor concern in §Future / out of scope.

Affected personas:

- **Owner** — initiates upgrades, downgrades, cancellations, and
  payment-method updates; receives billing emails.
- **Admin** — sees billing state in the workspace settings area when
  granted the view-only permission; cannot change plan or open
  portal.
- **Every workspace member** — implicitly affected by the workspace
  plan when 0022 enforces limits.

## Goals

- Introduce a Stripe Billing-backed subscription model with four
  plans (Free / Pro / Scale / Enterprise). Stripe Checkout supports
  only Pro and Scale; Free needs no Stripe customer; Enterprise is
  sales-led.
- Per-workspace subscription state stored on a `workspace_billing`
  row.
- Stripe Customer per workspace, created on first checkout.
- Stripe Checkout for paid upgrades (monthly + yearly).
- Stripe Customer Portal for hosted payment-method management and
  invoice history. In-app GraphQL mutations own plan changes,
  cancellations, and reactivation.
- Stripe webhook handling for subscription state synchronization,
  with raw-body signature verification and replay-protection.
- Permission-gated billing settings surface at
  `/$workspaceSlug/settings/billing` with usage display + invoice
  list for read-capable users and upgrade/portal/cancel actions for
  Owner-level billing permissions.
- In-app plan picker / upgrade page (sub-route under workspace
  billing settings) with the three self-service plans (Free / Pro
  / Scale) plus a separate Enterprise "Contact us" card, and the
  monthly/yearly toggle. **No public `/pricing` page in MVP** —
  pricing surface is dashboard-only.
- Five new billing permission keys in the permission catalog.
- Hybrid activity logging (lifecycle events to `activity_log`;
  payment events to structured logs only).
- Five new email templates for billing lifecycle events.
- Free plan works without Stripe (no customer, no payment method).
- Workspace deactivation enqueues a Stripe cancel-at-period-end
  action through `billing_action_outbox`; restore does not
  auto-reactivate.
- Reserve seams for 0022 plan-limit enforcement without enforcing
  limits in this spec.
- Localize new copy under `billing.*` and `email.billing.*`.

## Non-Goals / Out of Scope

- **Limit enforcement.** Owned by 0022. This spec exposes a usage
  query but does NOT hard-block resource creation. See §Boundary
  with 0022.
- **Trials & coupons.** Deferred to a small successor spec
  (`0020a-trials-and-coupons.md` or similar).
- **Per-seat metered billing.** Admin-user limits are static in MVP.
- **Tax compliance beyond Stripe Tax.** Manual VAT for EU customers
  initially; the cancellation/refund policy needs legal + finance
  sign-off before the spec is released for development.
- **Refunds API surface.** Handled via Stripe dashboard, not in-app.
- **Multi-currency.** EUR-only.
- **EU SCA / 3DS UI** beyond what hosted Stripe Checkout and
  Customer Portal provide.
- **Custom invoice branding beyond Stripe defaults.**
- **Organizer-to-attendee payments / Stripe Connect.** Documented
  successor concern; see §Future / out of scope.
- **One-off event passes (pay-per-event).** Optional future model;
  see §Future / out of scope.
- **Enterprise plan automation.** Enterprise is manually configured
  by Runsheet staff (sales-led); the Pricing card CTA is "Contact
  us", not a self-service checkout.
- **Workspace audit / export.** Explicitly out of this entire backlog
  (per the gap-analysis plan §E). Billing must not drag audit/export
  into scope.

## Product Docs Consulted

- [docs/README.md](../README.md)
- [docs/product/vision.md](../product/vision.md) §Workspace
- [docs/product/mvp.md](../product/mvp.md)
- [docs/product/glossary.md](../product/glossary.md)
- [docs/product/core-flows.md](../product/core-flows.md)

## Domain Docs Consulted

- [docs/domains/workspaces.md](../domains/workspaces.md) §Billing
  Restrictions, §Workspace Settings, §Permissions
- [docs/domains/users-roles-and-permissions.md](../domains/users-roles-and-permissions.md)
- [docs/domains/activity.md](../domains/activity.md) §Workspace
  Activity, §Security Rules
- [docs/ai/CONVENTIONS.md](../ai/CONVENTIONS.md) §Token Conventions,
  §Permission Naming, §Activity Conventions
- [docs/dev/operating-manual.md](../dev/operating-manual.md) §4, §6
  (REST exception sanction), §9
- [docs/dev/auth.md](../dev/auth.md)
- [docs/specs/0010-transactional-email-infrastructure.md](0010-transactional-email-infrastructure.md)
- [docs/specs/0015-workspace-deactivation-and-deletion.md](0015-workspace-deactivation-and-deletion.md)
- [docs/specs/0017-email-verification.md](0017-email-verification.md)
- [docs/specs/0019-transactional-email-preferences.md](0019-transactional-email-preferences.md)
- [docs/specs/0021-csrf-hardening.md](0021-csrf-hardening.md)
- [docs/specs/0022-plan-limits-and-enforcement.md](0022-plan-limits-and-enforcement.md)

## Decisions Applied

- **Plan catalog (locked).** Four plans: Free, Pro, Scale,
  Enterprise. EUR ex-VAT. See §Plan Catalog for the detailed grid.
- **Plan model.** Tiered (4 plans) with the locked limits per plan.
  Free is fully self-service and requires no Stripe customer; Pro
  and Scale are Stripe-Checkout-driven; Enterprise is sales-led
  ("Contact us") and manually configured by Runsheet staff.
- **Plan catalog source.** Hard-coded server-side `PLAN_CATALOG`
  constant + env-var Stripe price IDs. Not fetched live from Stripe
  Products in MVP (cheaper, simpler, deterministic).
- **Per-workspace billing.** Matches the existing workspace domain
  boundary. Cross-workspace organizations are out of scope.
- **Owner-only access.** Billing management permissions
  (`workspace.billing.manage`, `workspace.billing.change_plan`,
  `workspace.billing.open_portal`) are seeded **only** to the Owner
  system role. Read-only billing access
  (`workspace.billing.view`, `workspace.billing.view_invoices`) is
  seeded to Owner + Admin. The reserved `workspace.manage_billing
  (future)` placeholder concept is replaced by these five concrete
  keys; this is a docs/spec statement only (no code path migration
  needed since the placeholder was never wired).
- **Settings surface.** Dedicated route
  `/$workspaceSlug/settings/billing` (not an inline section). Cleaner
  permissions boundary; room for invoice-list density.
- **Workspace deactivation interaction.** `deactivateWorkspace`
  enqueues a Stripe subscription cancellation
  (`cancel_at_period_end = true`) **via the billing action outbox**
  (see next bullet) in the same DB transaction as the workspace
  state change. The Stripe call itself happens post-commit in the
  outbox worker. If Stripe is unreachable, the deactivation still
  succeeds and the outbox retries with backoff.
  `restoreWorkspace` does **not** auto-reactivate the subscription
  — the Owner must re-checkout if they want service. Spec 0015
  §Deferred Future Work is updated to reflect this.
- **Billing action outbox.** A `billing_action_outbox` table holds
  **non-webhook, non-interactive, post-commit** Stripe calls
  (workspace deactivation cancellation; background cleanup after
  scheduled changes). Producers write a row in the same DB
  transaction as the state change; a worker drains the outbox
  after commit. Interactive user-triggered mutations such as
  `changeWorkspaceSubscriptionPlan`, `cancelWorkspaceSubscription`,
  and `reactivateWorkspaceSubscription` call Stripe **synchronously**
  inside the mutation and return a deterministic result or error —
  they do not use the outbox unless they explicitly return a
  pending state and the UI is documented for that pending state.
- **Webhook idempotency.** `stripe_events` table with UNIQUE
  index on `stripe_event_id`. Webhook handler reads raw bytes for
  signature verification and relies on the Stripe SDK's default
  5-minute timestamp tolerance; no additional event-age cutoff is
  applied. ON CONFLICT behavior is documented in §REST routes:
  `processed` duplicates return 200 immediately; `failed`
  duplicates reset to `pending` and are retried by the handler;
  `pending` duplicates surface a 5xx so Stripe retries with
  backoff. `failed` is **not** a permanent block; the row remains
  retryable.
- **CSRF.** The `/webhooks/stripe` REST route is on the CSRF-exempt
  path list owned by 0021; it validates intent via Stripe signature.
- **CSP.** Enabled with first-party origins and the OAuth providers
  documented in 0018. MVP uses Stripe Checkout
  (`https://checkout.stripe.com`) and Customer Portal
  (`https://billing.stripe.com`) via **top-level navigation only**,
  which does not require CSP entries (the user is fully navigated
  off-domain). `js.stripe.com` is **not** required in MVP and is
  added only if Stripe Elements or embedded Checkout is later
  introduced (see §Future). Coordinated with 0018 OAuth's CSP
  enablement.
- **Activity logging — hybrid.** Lifecycle events (subscription
  started / cancelled / reactivated / plan changed) write
  `activity_log` rows visible in the workspace activity feed.
  Sensitive payment events (invoice payment succeeded / failed,
  webhook processed) are structured-log only and never write
  activity rows. See §Activity Log for the locked catalog and
  metadata shapes.
- **Email channel.** All billing emails reuse the existing 0010
  outbox + Resend provider. Mandatory / configurable classification
  per 0019 catalog: `payment_failed` is mandatory; the rest are
  configurable. Current 0020 send paths target the active workspace
  Owner; missing/deactivated owner recipients are logged safely and
  skipped rather than blocking webhook acknowledgement or mutation
  completion.

## Boundary with 0022

0020 owns billing state and the billing surface. **0022 owns
enforcement.** Specifically:

- 0020 exposes `workspaceBillingUsage(workspaceId)` for the
  billing-settings UI; this returns counts vs limits read-only.
- 0020 does NOT call the entitlements service from any create /
  publish mutation.
- 0020 does NOT set `workspace_billing.over_limit`; that boolean is
  written by 0022's enforcement layer.
- Until 0022 ships, `workspace_billing.over_limit` is always
  `false`. 0020 may still display over-limit UI when the live
  `workspaceBillingUsage` counts exceed the current plan's catalog
  limits, but that display is informational only and does not
  persist a flag or block mutations.
- Generated 0020 task-directory README repeats this boundary so the
  implementer does not blur the line.

## Design References

All billing UI is anchored on the design files at
[docs/designs/billing/](../designs/billing/) and the inventory in
[docs/designs/billing/README.md](../designs/billing/README.md). The
table below maps every MVP design file to the spec UI state it
represents, the route or surface it lives on, and the implementation
notes that constrain the build. Mobile variants implement the same
state as their desktop counterpart unless noted; see
[§Mobile Variants](#mobile-variants) for the rules that apply to all
`.mobile.html` files.

| Design file | UI state | Route or surface | Implementation notes |
| --- | --- | --- | --- |
| `billing-success.html`, `billing-success.mobile.html` | Billing success — confirmed payment | `/$workspaceSlug/settings/billing?checkout=success` after Stripe returns | Title `Your plan is active`. Primary CTA `Continue to workspace`. Secondary CTA `Go to billing settings`. Show plan, interval, current period end, workspace. Do not hardcode an amount paid; only show the latest invoice amount if `workspaceBillingInvoices(first: 1)` has returned one. |
| `billing-success.pending-webhook.html` | Billing success — pending webhook | Same route, while `workspaceBilling.subscriptionStatus` is still `free` after Checkout return | Title `Confirming your subscription`. Body `We're confirming your subscription with Stripe. This usually takes a moment.` Poll `workspaceBilling` every 2s for up to 60s; on timeout fall back to a manual refresh CTA and log `billing.checkout_return.pending_timeout`. |
| `change-plan.free-to-pro.html` | Change-plan modal — Free → Pro | Opened from `Upgrade plan` / `Change plan` CTAs on `/$workspaceSlug/settings/billing` and `/$workspaceSlug/settings/billing/upgrade` | Mutation: `startWorkspaceCheckout(planKey: PRO, interval)`. Primary CTA `Continue to checkout`. Redirects to Stripe Checkout. |
| `change-plan.pro-to-scale.html`, `change-plan.pro-to-scale.mobile.html` | Change-plan modal — Pro → Scale (upgrade) | Opened from `Change plan` CTA | Mutation: `changeWorkspaceSubscriptionPlan(planKey: SCALE, interval)`. Primary CTA `Confirm upgrade`. **No Stripe Checkout.** Replaces the existing Stripe subscription item price. Immediate charge requires `proration_behavior='always_invoice'`; otherwise copy must say "Prorations are added to your next invoice". |
| `change-plan.pro-to-free.html`, `change-plan.pro-to-free.mobile.html` | Change-plan modal — paid → Free (scheduled downgrade; design file is named Pro → Free but reused for Scale → Free) | Opened from `Change plan` → Free card | Mutation: `cancelWorkspaceSubscription`. Sets `cancel_at_period_end=true`. Primary CTA `Schedule downgrade`. Shows a display-only downgrade warning when current `workspaceBillingUsage` exceeds the Free catalog limits. Existing data preserved. No Checkout, no Portal redirect. 0022 owns enforcement. |
| `plans-pricing.enterprise-contact.html` | Plans & pricing — Enterprise contact block | Compact block below the self-service plans or comparison | `Contact us` opens `mailto:sales@runsheet.events` (or the documented in-app contact route if one exists in repo conventions; verify via grep before locking). Enterprise is not selectable in the change-plan dialog. No Checkout, no Portal, no subscription-update mutation. |
| `current-plan.loading.html` | Billing settings — Loading | `/$workspaceSlug/settings/billing` while `workspaceBilling` is fetching | Skeleton mirrors final layout. Avoid layout shift. `aria-busy="true"`. |
| `current-plan.free.mobile.html` | Billing settings — Free | `/$workspaceSlug/settings/billing` when `plan_key='free'` | No Stripe customer required. No payment-method block. No `Open billing portal` action. Payment & Invoices section: "Invoices and payment methods appear after upgrading to a paid plan." Primary CTA `Upgrade plan`; secondary `Compare all plans`. |
| `current-plan.free.limits-reaching.html` | Billing settings — Free, limits-reaching | `/$workspaceSlug/settings/billing` when `plan_key='free'` and any usage ratio ≥ 80% | Calm upgrade banner above the Free layout. Same CTAs as Free state. |
| `current-plan.pro-yearly.html`, `current-plan.pro-yearly.mobile.html` | Billing settings — Active Pro yearly | `/$workspaceSlug/settings/billing` when `plan_key='pro'` and `interval='yearly'` | Shows next renewal date, billed-to email, and payment method last4 (sourced from Stripe). Primary CTA `Manage billing` (opens Stripe Customer Portal); secondary `Change plan` (opens modal). |
| `current-plan.scale-yearly.html`, `current-plan.scale-yearly.mobile.html` | Billing settings — Active Scale yearly | Same as Pro yearly with `plan_key='scale'` | Same layout. Scale-specific limits (5,000 attendees, unlimited guestlists) shown. |
| `current-plan.pro.overdue.html` | Billing settings — Past due | `/$workspaceSlug/settings/billing` when `subscription_status='past_due'` | Banner: `Payment failed` / `Past due`. Body: "Your workspace remains available, but billing needs attention." Primary CTA `Update payment method`. Secondary `Open billing portal`. Current-plan card shows `Next retry` (Stripe-provided), not `Next renewal`. Failed-invoice row visible. |
| `current-plan.pro.overlimit.html` | Billing settings — Over-limit display | `/$workspaceSlug/settings/billing` when `workspace_billing.over_limit=true` (written by 0022) or when `workspaceBillingUsage` shows any count above its plan limit | **0020 displays only; 0022 enforces.** Banner copy: "Your workspace is over the limits of the current plan." Body locked under §Over-Limit Display Semantics. Highlight only over-limit rows. Partner-orders row helper: "Existing partner orders stay accessible. New submissions for this event may be blocked." Primary CTA depends on plan (`Upgrade to Scale` on Pro; `Contact us` on Scale). Secondary `View usage`. |
| `current-plan.readonly.html` | Billing settings — Read-only viewer | `/$workspaceSlug/settings/billing` for users with `workspace.billing.view` only (no `.manage`, `.change_plan`, `.open_portal`) | All action buttons rendered with `aria-disabled="true"`. Helper text via `aria-describedby`: "You can view billing, but only a workspace owner can manage the subscription." Backend mutations reject regardless of frontend state. |
| `current-plan.stripe-portal-retry-open.html` | Billing settings — Stripe portal retry | Inline alert on `/$workspaceSlug/settings/billing` after `openWorkspaceBillingPortal` mutation fails | Copy: "We couldn't open the billing portal. Try again." Inline `Try again` CTA re-runs the mutation. Page state preserved. |
| `plans-pricing.current-pro-yearly.html`, `plans-pricing.current-pro-yearly.mobile.html` | Plans & pricing — authenticated, current Pro yearly | `/$workspaceSlug/settings/billing/upgrade` | Internal route slug stays `upgrade`. Page header reads `Plans & pricing`. Cards: Free, Pro, Scale. Enterprise renders only as a compact contact block. Monthly/yearly toggle. Current-plan badge on Pro card. CTAs depend on current plan: Free → `Schedule downgrade`; Pro (current) → disabled; Scale → `Confirm upgrade`; Enterprise → `Contact us` link only. |
| `plans-pricing.html`, `plans-pricing.mobile.html` | Plans & pricing — public/unauthenticated | **Reference / future-marketing only.** Not in MVP acceptance. Documented in §Future. | Visual reference for a future public `/pricing` surface. Not built in MVP. |

## Plan Catalog

Stored as a server-side `PLAN_CATALOG` constant; Stripe price IDs
live in env vars per environment. Plan keys are stable identifiers:
`free`, `pro`, `scale`, `enterprise`. `null` means unlimited.

### Pricing (EUR, excluding VAT)

Four plans, three of which are primary self-service cards on the
authenticated plan picker (Free / Pro / Scale) plus Enterprise as a
separate "Contact us" card. Stripe Checkout supports only Pro and
Scale; Free needs no Stripe customer; Enterprise is sales-led and
manually assigned by Runsheet staff.

| Plan key | Display name | Yearly (per month) | Monthly | Audience |
|---|---|---|---|---|
| `free` | Free | €0 | €0 | Testing Runsheet / tiny events |
| `pro` | Pro | €49 | €59 | Organizers running real events |
| `scale` | Scale | €149 | €199 | Agencies, venues, festivals, larger recurring event teams |
| `enterprise` | Enterprise | custom (from €499) | custom | Complex / high-volume event operations |

### Limits per plan

| Limit | Free | Pro | Scale | Enterprise |
|---|---|---|---|---|
| Active events | 1 | 5 | unlimited | custom |
| Attendees per event | 50 | 750 | 5,000 | custom |
| Guestlists per event | 2 | 10 | unlimited | custom |
| Partner orders per event | 3 | 25 | unlimited | custom |
| Workspace users | 1 | 10 | unlimited | custom |

Source of truth: [`apps/api/src/modules/billing/plan-catalog.ts`](../../apps/api/src/modules/billing/plan-catalog.ts).
`null` in the catalog renders as **Unlimited** for self-service plans
and as **Custom** for Enterprise (whose limits are negotiated
individually). The dashboard comparison table sources every numeric
value from this catalog via GraphQL — never hardcoded on the client.

**Locked decision (2026-05-21):** Pro's `partnerOrdersPerEvent`
limit is 25 for MVP. The 100 alternative is discarded; do not
reintroduce it without a new product decision.

**Workspace users** is the pricing-metric term for any user holding
an active workspace membership (Owner / Admin / any custom role).
The basic RBAC roles already ship in 0007 and are NOT paid-only;
the limit here is purely a head-count limit, not a feature gate.

### Feature flags per plan

| Feature key | Free | Pro | Scale | Enterprise |
|---|:-:|:-:|:-:|:-:|
| `basicCheckIn` | ✓ | ✓ | ✓ | ✓ |
| `basicQrCodes` | ✓ | ✓ | ✓ | ✓ |
| `csvImportExport` | ✓ | ✓ | ✓ | ✓ |
| `runsheetBrandingRequired` | ✓ | — | — | — |
| `customEventBranding` | — | ✓ | ✓ | ✓ |
| `emailConfirmations` | — | ✓ | ✓ | ✓ |
| `basicAnalytics` | — | ✓ | ✓ | ✓ |
| `guestlistFilters` | — | ✓ | ✓ | ✓ |
| `duplicateDetection` | — | ✓ | ✓ | ✓ |
| `approvalWorkflows` | — | — | ✓ | ✓ |
| `customFields` | — | — | ✓ | ✓ |
| `advancedOrderForms` | — | — | ✓ | ✓ |
| `reusableTemplates` | — | — | ✓ | ✓ |
| `segmentedEmails` | — | — | ✓ | ✓ |
| `customSenderName` | — | — | ✓ | ✓ |
| `advancedAnalytics` | — | — | ✓ | ✓ |
| `advancedRolesAndPermissions` | — | — | ✓ | ✓ |
| `webhooksIntegrations` | — | — | ✓ | ✓ |
| `apiAccess` | — | — | ✓ | ✓ |
| `advancedExports` | — | — | ✓ | ✓ |
| `standardSupport` | — | ✓ | — | — |
| `prioritySupport` | — | — | ✓ | ✓ |
| `communitySupport` | ✓ | — | — | — |
| `advancedAuditLog` | — | — | — | ✓ |
| `auditExport` | — | — | — | ✓ |
| `extendedAuditRetention` | — | — | — | ✓ |
| `customDomain` | — | — | — | ✓ |
| `multiTeamPortals` | — | — | — | ✓ |
| `advancedAccessZones` | — | — | — | ✓ |
| `multiVenue` | — | — | — | ✓ |
| `sso` | — | — | — | ✓ |
| `dedicatedSupport` | — | — | — | ✓ |
| `hardwareSupport` | — | — | — | ✓ |
| `customSla` | — | — | — | ✓ |
| `dataProcessingReview` | — | — | — | ✓ |
| `dedicatedOnboarding` | — | — | — | ✓ |
| `customIntegrations` | — | — | — | ✓ |

Naming notes (locked):

- The paid feature is named `advancedRolesAndPermissions`, NOT
  `rolesAndPermissions`. Basic RBAC (Owner / Admin / Member /
  custom roles) already ships with 0007 and is available on every
  plan including Free. The paid flag gates advanced behaviors
  (e.g. finer-grained role authoring, role-based access policies)
  to be defined when the feature lands.
- Likewise, the paid audit feature is split into
  `advancedAuditLog`, `auditExport`, and `extendedAuditRetention`.
  Basic workspace activity feed (0013) ships on every plan;
  paid-only audit features layer on top.

### Plan-config object shape

Server-side TypeScript. Example for Scale:

```ts
{
  planKey: "scale",
  displayName: "Scale",
  prices: {
    yearlyMonthly: 149_00,  // cents
    monthly: 199_00,
    currency: "eur",
  },
  stripePriceIds: {
    yearly: env.STRIPE_PRICE_SCALE_YEARLY,
    monthly: env.STRIPE_PRICE_SCALE_MONTHLY,
  },
  limits: {
    activeEvents: null,
    attendeesPerEvent: 5000,
    guestlistsPerEvent: null,
    partnerOrdersPerEvent: null,
    workspaceUsers: null,
  },
  features: {
    customEventBranding: true,
    emailConfirmations: true,
    guestlistFilters: true,
    duplicateDetection: true,
    basicAnalytics: true,
    approvalWorkflows: true,
    customFields: true,
    advancedOrderForms: true,
    reusableTemplates: true,
    segmentedEmails: true,
    customSenderName: true,
    advancedAnalytics: true,
    advancedRolesAndPermissions: true,
    webhooksIntegrations: true,
    apiAccess: true,
    advancedExports: true,
    prioritySupport: true,
  },
}
```

Free, Pro, and Enterprise follow the same shape with their
corresponding limits + features (Enterprise's limits are stored
as `null` placeholders in the catalog and overridden per-customer
through the manual `workspace_billing` configuration set by
Runsheet staff).

## Domain Terminology (locked, used everywhere)

- **Active event** — an event that is not archived and can accept
  attendees, orders, or check-ins.
- **Attendee** — a person record attached to an event, regardless of
  check-in status.
- **Guestlist** — a named grouping or access list within an event.
- **Order workflow** — a configurable form/process for requests such
  as tickets, accreditations, catering, stakeholder requests, or
  item requests.
- **Partner order** — one externally delegated order for an event.
- **Workspace user** (also "team member") — a user holding an active
  workspace membership. Counts every active member regardless of
  role (Owner / Admin / Member / custom). Free is limited to 1
  workspace user; Pro is limited to 10; Scale / Enterprise are
  unlimited.
- **Workspace / account** — the billing owner entity. A workspace
  has exactly one subscription plan.

These terms are added to [docs/product/glossary.md](../product/glossary.md)
as part of the implementation amendments.

## Data Model Changes

### `workspace_billing` table

One row per workspace; lazily created on first checkout (or eagerly at
workspace creation with `plan_key='free'` defaults — implementation
chooses; see §Rollout/Migration Notes). Backfill on migration: insert
a `free` row for every existing workspace.

| Column | Type | Notes |
|---|---|---|
| `workspace_id` | uuid PK FK `workspaces.id` ON DELETE CASCADE | one-to-one with workspace |
| `plan_key` | text NOT NULL DEFAULT `'free'` | `free` / `pro` / `scale` / `enterprise` |
| `billing_interval` | text NULL | `monthly` / `yearly` / null (free / enterprise-custom) |
| `stripe_customer_id` | text NULL | created on first checkout |
| `stripe_subscription_id` | text NULL | null on Free |
| `subscription_status` | text NOT NULL DEFAULT `'free'` | `free` / `trialing` / `active` / `past_due` / `canceled` / `unpaid` / `incomplete` |
| `current_period_end` | timestamptz NULL | null on Free |
| `cancel_at_period_end` | bool NOT NULL DEFAULT false | |
| `over_limit` | bool NOT NULL DEFAULT false | written by 0022; this spec leaves it false |
| `last_synced_at` | timestamptz NULL | last successful webhook sync |
| `billing_email` | text NULL | safe display snapshot of Stripe customer billing email |
| `payment_method_brand` | text NULL | safe display snapshot; never a Stripe payment method id |
| `payment_method_last4` | text NULL | safe display snapshot; last four digits only |
| `payment_method_exp_month` | integer NULL | safe display snapshot; expiry month only |
| `payment_method_exp_year` | integer NULL | safe display snapshot; expiry year only |
| `next_payment_attempt_at` | timestamptz NULL | Stripe retry timestamp for past-due invoices |
| `billing_summary_synced_at` | timestamptz NULL | last successful billing-summary snapshot write |
| `pending_plan_key` | text NULL | scheduled-change target; cleared on apply |
| `pending_interval` | text NULL | scheduled-change target interval |
| `pending_effective_at` | timestamptz NULL | when the scheduled change takes effect (typically `current_period_end`) |
| `stripe_subscription_schedule_id` | text NULL | Stripe Subscription Schedule id; null when no pending change |
| `created_at` | timestamptz NOT NULL DEFAULT now() | |
| `updated_at` | timestamptz NOT NULL DEFAULT now() | |

The `pending_*` and `stripe_subscription_schedule_id` columns hold
the scheduled state for paid-to-paid downgrades (see §API or
Handler Changes — `changeWorkspaceSubscriptionPlan`). They are
populated when a Stripe Subscription Schedule is created and
cleared when the corresponding `customer.subscription.updated`
webhook fires at the phase boundary. The current paid plan
(`plan_key`, `billing_interval`) remains active until
`pending_effective_at`.

The billing-summary fields are a persisted display snapshot only.
`workspaceBilling` reads these columns directly and never performs live
Stripe reads on the normal billing page load. Stripe remains the
source of truth; webhook inline updates and the billing action outbox
refresh the snapshot. The snapshot may be briefly stale after hosted
Customer Portal changes until Stripe sends the relevant webhook and
the outbox sync completes.

Sensitive payment data is never stored in the snapshot. Do not store
Stripe payment method ids, charge ids, payment intent ids, card
fingerprints, authorization codes, network transaction ids, card
checks, funding, country, billing address, receipt URLs, raw webhook
payloads, or raw Stripe objects.

Indexes:

- PRIMARY KEY on `workspace_id`.
- Partial UNIQUE on `(stripe_customer_id) WHERE stripe_customer_id IS NOT NULL` — one workspace per Stripe customer.
- Partial UNIQUE on `(stripe_subscription_id) WHERE stripe_subscription_id IS NOT NULL` — one workspace per Stripe subscription.
- Partial UNIQUE on `(stripe_subscription_schedule_id) WHERE stripe_subscription_schedule_id IS NOT NULL` — one schedule per workspace.

### `stripe_events` table

Replay protection / idempotency. Independent table; never queried by
business logic except the webhook handler.

| Column | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `stripe_event_id` | text NOT NULL UNIQUE | source of idempotency |
| `event_type` | text NOT NULL | e.g. `customer.subscription.updated` |
| `received_at` | timestamptz NOT NULL DEFAULT now() | |
| `processed_at` | timestamptz NULL | |
| `processing_status` | text NOT NULL DEFAULT `'pending'` | `pending` / `processed` / `failed` |
| `error_message_redacted` | text NULL | redacted; never raw payloads |

Indexes:

- UNIQUE on `stripe_event_id`.
- Index on `(processing_status, received_at)` for the
  reconciliation job.

### `billing_action_outbox` table

Outbox for **non-webhook, non-interactive, post-commit** Stripe
calls. Used so that workspace state changes commit even when
Stripe is unreachable. Producers (`deactivateWorkspace`,
background cleanup after scheduled changes) write a row in the
same DB transaction as the state change; a worker drains the
outbox after commit and performs the Stripe call. **Interactive
user-triggered mutations such as `changeWorkspaceSubscriptionPlan`
do not use the outbox** — they call Stripe synchronously and
return a deterministic result or error.

```sql
CREATE TABLE billing_action_outbox (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  action_type text NOT NULL,           -- e.g. 'cancel_subscription_at_period_end'
  payload jsonb NOT NULL DEFAULT '{}', -- e.g. { plan_key, interval, effective_at }
  stripe_subscription_id text,         -- optional; null until known
  status text NOT NULL DEFAULT 'pending',  -- pending | processing | processed | failed | exhausted
  attempts integer NOT NULL DEFAULT 0,
  next_retry_at timestamptz NOT NULL DEFAULT now(),
  locked_at timestamptz,
  locked_by text,
  last_error_redacted text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  processed_at timestamptz
);
CREATE INDEX billing_action_outbox_drain_idx
  ON billing_action_outbox (next_retry_at)
  WHERE status IN ('pending', 'failed');
CREATE INDEX billing_action_outbox_processing_idx
  ON billing_action_outbox (locked_at)
  WHERE status = 'processing';
```

Worker behavior:

- Claim rows where `status IN ('pending','failed')` and
  `next_retry_at <= now()` in a short transaction using
  `FOR UPDATE SKIP LOCKED`, setting `status='processing'`,
  `locked_at=now()`, and `locked_by=<worker id>`. Commit the claim
  before making any Stripe network call.
- Perform the Stripe call outside the claim transaction, then settle
  the row in a second short transaction.
- On success: mark `processed`, set `processed_at = now()`.
- On failure: increment `attempts`, set
  `next_retry_at = now() + backoff(attempts)`, store
  `last_error_redacted` (no Stripe IDs, no PII). Backoff is
  exponential — implementation chooses the curve (e.g. 30s, 2m,
  10m, 1h, 6h, 24h, capped at 24h).
- Stale `processing` rows with `locked_at` older than the documented
  lease (default 10 minutes) are reclaimable by a later worker pass:
  increment `attempts`, set `status='failed'`, compute the next
  retry, and emit structured log `billing.outbox.reclaimed`.
- After a documented exhaustion threshold (e.g. 6 attempts),
  set `status='exhausted'`, structured-log
  `billing.outbox.exhausted`, and stop automatic retry. Operator
  intervention is required to reset the row to `failed` / `pending`
  after fixing the root cause, or to cancel / mark processed after a
  manual Stripe action.

### Backfill

Migration inserts a `workspace_billing` row with `plan_key='free'`
and defaults for every existing workspace. New workspaces created
post-migration get the row via the existing `createWorkspace` flow,
extended to insert the billing row in the same transaction.

## API or Handler Changes

After editing SDL, run `pnpm codegen`.

### GraphQL schema additions

```graphql
enum PlanKey {
  FREE
  PRO
  SCALE
  ENTERPRISE
}

enum BillingInterval {
  MONTHLY
  YEARLY
}

enum SubscriptionStatus {
  FREE
  TRIALING
  ACTIVE
  PAST_DUE
  CANCELED
  UNPAID
  INCOMPLETE
}

type BillingPaymentMethod {
  brand: String
  last4: String
  expMonth: Int
  expYear: Int
}

type WorkspaceBilling {
  workspaceId: ID!
  planKey: PlanKey!
  billingInterval: BillingInterval
  subscriptionStatus: SubscriptionStatus!
  currentPeriodEnd: DateTime
  cancelAtPeriodEnd: Boolean!
  overLimit: Boolean!
  lastSyncedAt: DateTime
  # Scheduled-change fields (populated when a paid-to-paid downgrade
  # or other scheduled change is queued via Stripe Subscription
  # Schedule). Current paid plan remains active until
  # `pendingEffectiveAt`. Cleared on schedule apply.
  pendingPlanKey: PlanKey
  pendingInterval: BillingInterval
  pendingEffectiveAt: DateTime
  # Live Stripe summary fields. Null for Free / no-customer workspaces
  # and null on Stripe fetch failure; never expose raw Stripe IDs.
  billingEmail: String
  defaultPaymentMethod: BillingPaymentMethod
  nextPaymentAttemptAt: DateTime
}

type WorkspaceBillingUsage {
  workspaceId: ID!
  activeEventsUsed: Int!
  activeEventsLimit: Int
  largestEventAttendeesUsed: Int!
  attendeesPerEventLimit: Int
  largestEventGuestlistsUsed: Int!
  guestlistsPerEventLimit: Int
  largestEventPartnerOrdersUsed: Int!
  partnerOrdersPerEventLimit: Int
  workspaceUsersUsed: Int!
  workspaceUsersLimit: Int
}

type Plan {
  key: PlanKey!
  displayName: String!
  yearlyMonthlyPriceCents: Int!
  monthlyPriceCents: Int!
  currency: String!
  limits: PlanLimits!
  features: PlanFeatures!
}

type PlanLimits {
  activeEvents: Int
  attendeesPerEvent: Int
  guestlistsPerEvent: Int
  partnerOrdersPerEvent: Int
  workspaceUsers: Int
}

type PlanFeatures {
  basicCheckIn: Boolean!
  basicQrCodes: Boolean!
  csvImportExport: Boolean!
  runsheetBrandingRequired: Boolean!
  customEventBranding: Boolean!
  emailConfirmations: Boolean!
  basicAnalytics: Boolean!
  guestlistFilters: Boolean!
  duplicateDetection: Boolean!
  approvalWorkflows: Boolean!
  customFields: Boolean!
  advancedOrderForms: Boolean!
  reusableTemplates: Boolean!
  segmentedEmails: Boolean!
  customSenderName: Boolean!
  advancedAnalytics: Boolean!
  advancedRolesAndPermissions: Boolean!
  webhooksIntegrations: Boolean!
  apiAccess: Boolean!
  advancedExports: Boolean!
  communitySupport: Boolean!
  standardSupport: Boolean!
  prioritySupport: Boolean!
  advancedAuditLog: Boolean!
  auditExport: Boolean!
  extendedAuditRetention: Boolean!
  customDomain: Boolean!
  multiTeamPortals: Boolean!
  advancedAccessZones: Boolean!
  multiVenue: Boolean!
  sso: Boolean!
  dedicatedSupport: Boolean!
  hardwareSupport: Boolean!
  customSla: Boolean!
  dataProcessingReview: Boolean!
  dedicatedOnboarding: Boolean!
  customIntegrations: Boolean!
}

type Invoice {
  id: ID!
  amountDueCents: Int!
  currency: String!
  status: String!
  createdAt: DateTime!
  hostedInvoiceUrl: String
  invoicePdfUrl: String
}

type InvoiceConnection {
  edges: [InvoiceEdge!]!
  pageInfo: PageInfo!
}

type InvoiceEdge {
  cursor: String!
  node: Invoice!
}

type CheckoutSessionPayload {
  checkoutUrl: String!
}

type BillingPortalPayload {
  portalUrl: String!
}

extend type Query {
  workspaceBilling(workspaceId: ID!): WorkspaceBilling!
  workspaceBillingUsage(workspaceId: ID!): WorkspaceBillingUsage!
  workspaceBillingInvoices(
    workspaceId: ID!
    first: Int
    after: String
  ): InvoiceConnection!
  planCatalog: [Plan!]!
}

extend type Mutation {
  startWorkspaceCheckout(
    workspaceId: ID!
    planKey: PlanKey!
    interval: BillingInterval!
  ): CheckoutSessionPayload!
  changeWorkspaceSubscriptionPlan(
    workspaceId: ID!
    planKey: PlanKey!
    interval: BillingInterval!
  ): WorkspaceBilling!
  openWorkspaceBillingPortal(workspaceId: ID!): BillingPortalPayload!
  cancelWorkspaceSubscription(workspaceId: ID!): WorkspaceBilling!
  reactivateWorkspaceSubscription(workspaceId: ID!): WorkspaceBilling!
}
```

`changeWorkspaceSubscriptionPlan` is used for **paid-to-paid** plan
changes (Pro ↔ Scale and same-plan interval changes). It updates
the existing Stripe subscription in place and never creates a
second Checkout session. See `startWorkspaceCheckout` for the
Free → paid path and `cancelWorkspaceSubscription` for paid → Free
(scheduled downgrade).

### Resolver behavior

`workspaceBilling(workspaceId)`:

1. `requireWorkspacePermission(ctx, workspaceId, "workspace.billing.view")`.
2. Return the `workspace_billing` row and persisted billing-summary
   columns only.
3. `defaultPaymentMethod` is emitted only when both persisted
   `payment_method_brand` and `payment_method_last4` exist. It exposes
   brand / last4 / optional expiry only, never Stripe ids or cardholder
   details.
4. No Stripe SDK call is made from this resolver or mapper.

`workspaceBillingUsage(workspaceId)`:

1. `requireWorkspacePermission(ctx, workspaceId, "workspace.billing.view")`.
2. Compute counts server-side:
   - Active events: count of events in workspace with status not `archived`.
   - Largest-event-per-resource: per metric, compute the max across all active events in the workspace (so the UI can flag "your biggest event is approaching the limit").
   - Workspace users: count of active workspace memberships (every active member regardless of role).
3. Return the computed shape; do not enforce.

`workspaceBillingInvoices(workspaceId)`:

1. `requireWorkspacePermission(ctx, workspaceId, "workspace.billing.view_invoices")`.
2. If `stripe_customer_id IS NULL`, return an empty connection.
3. Fetch the most recent invoices live from Stripe. MVP avoids
   denormalizing invoices into Postgres.
4. Pagination rules: `first` defaults to 10 and is capped at 25.
   Fetch `first + 1` invoices to compute `pageInfo.hasNextPage`.
   `InvoiceConnection` intentionally has no `totalCount`; Stripe does
   not provide a cheap exact total for this live list, and the schema
   does not require one. `after` is an opaque API cursor using the
   repo's existing cursor convention. The cursor carries Stripe invoice
   id material internally because Stripe pagination requires
   `starting_after`, but the client must never receive raw Stripe
   invoice, customer, or subscription IDs as standalone fields or
   cursors. Stripe-hosted invoice / PDF URLs are allowed because they
   are the user-facing links returned by Stripe. Invalid cursors return
   `INVALID_INPUT`.
5. Map to `Invoice` shape. `Invoice.id` is an opaque API id; Stripe
   invoice IDs are not exposed to the dashboard.

`planCatalog`:

1. No auth required (public).
2. Return the locked `PLAN_CATALOG` as-is. Prices in cents; currency
   in lowercase ISO.

`startWorkspaceCheckout(workspaceId, planKey, interval)`:

Used only for **Free → paid** transitions. Paid-to-paid changes
must use `changeWorkspaceSubscriptionPlan`.

1. `requireWorkspacePermission(ctx, workspaceId, "workspace.billing.change_plan")`.
2. Reject if `planKey = FREE` (no checkout needed) or `planKey = ENTERPRISE` (sales-led).
3. Reject with `BILLING_SUBSCRIPTION_ALREADY_EXISTS` if
   `stripe_subscription_id IS NOT NULL` (paid-to-paid plan changes
   must use `changeWorkspaceSubscriptionPlan`).
4. Reject if the workspace is deactivated.
5. If no `stripe_customer_id` yet, create one via Stripe API with
   email = workspace Owner's email + metadata
   `{ workspaceId, workspaceSlug }`. Persist on `workspace_billing`
   in the same transaction (use SELECT FOR UPDATE on the row).
6. Create a Stripe Checkout Session with the matching price id,
   success URL `/$workspaceSlug/settings/billing?checkout=success`,
   cancel URL `/$workspaceSlug/settings/billing?checkout=cancelled`,
   and metadata `{ workspaceId, planKey, interval }`.
7. Return `{ checkoutUrl: session.url }`.

`changeWorkspaceSubscriptionPlan(workspaceId, planKey, interval)`:

Used for **paid-to-paid** plan changes (Pro ↔ Scale and same-plan
interval changes). Updates the existing Stripe subscription in
place; never creates a second Checkout session.

1. `requireWorkspacePermission(ctx, workspaceId, "workspace.billing.change_plan")`.
2. Reject with `BILLING_INVALID_TARGET_PLAN` if `planKey = FREE`
   (use `cancelWorkspaceSubscription` for the scheduled
   cancel-at-period-end downgrade) or `planKey = ENTERPRISE` (no
   self-service path; use the contact CTA).
3. Reject with `BILLING_NO_SUBSCRIPTION` if
   `stripe_subscription_id IS NULL` (Free workspaces must use
   `startWorkspaceCheckout`).
4. Reject if the workspace is deactivated.
5. **Idempotency:** if the workspace is already on
   `(planKey, interval)` and there is no pending scheduled change,
   return the current `workspace_billing` row without calling
   Stripe.
6. Determine direction from the workspace's current plan tier:
   - **Upgrade (Pro → Scale, or same-plan interval upgrade
     monthly → yearly):** Call Stripe
     `subscriptions.update(stripe_subscription_id, {
        items: [{ id: <current item id>, price: <new price id> }],
        proration_behavior: 'always_invoice',  // required for immediate charge
        billing_cycle_anchor: 'now',
      })`. The Stripe customer is charged the prorated difference
     immediately. If product later decides to defer the charge,
     change `proration_behavior` to `'create_prorations'` and
     update the UI copy (see §Change-Plan Modal) — note that
     `create_prorations` alone does **not** charge immediately; it
     only adds a proration line item to the next invoice.
   - **Downgrade (Scale → Pro, or same-plan interval downgrade
     yearly → monthly):** Schedule the change at
     `current_period_end` via a Stripe Subscription Schedule
     (`subscriptionSchedules.create({ from_subscription: ... })`
     followed by `subscriptionSchedules.update(...)` with a phase
     change to the target price at the period boundary), or via an
     explicitly documented equivalent scheduled-change mechanism.
     Do **not** describe plain `subscriptions.update` with
     `proration_behavior: 'none'` as a scheduled change; that
     applies immediately. Persist on `workspace_billing`:
     `pending_plan_key`, `pending_interval`, `pending_effective_at`
     (= `current_period_end`), `stripe_subscription_schedule_id`.
     Current paid plan remains active until the effective date.
     On `customer.subscription.updated` (or schedule-released
     equivalent) at the phase boundary, apply the change and
     clear the pending fields.
7. Persist the resulting state in `workspace_billing` (plan_key,
   billing_interval, current_period_end if changed).
8. Write `billing.plan_changed` activity row with metadata
   `{ from_plan_key, to_plan_key, from_interval, to_interval,
   effective_at }`. `effective_at` is `now()` for immediate
   upgrades and `current_period_end` for scheduled downgrades.
9. Return the refreshed `workspace_billing`.

Error codes:

- `BILLING_NO_SUBSCRIPTION` — workspace has no active paid subscription.
- `BILLING_INVALID_TARGET_PLAN` — target is `FREE` or `ENTERPRISE`.
- `BILLING_STRIPE_UPDATE_FAILED` — Stripe API rejected the update.
- `BILLING_SUBSCRIPTION_ALREADY_EXISTS` — surfaced by
  `startWorkspaceCheckout` when a paid subscription already exists.

`openWorkspaceBillingPortal(workspaceId)`:

1. `requireWorkspacePermission(ctx, workspaceId, "workspace.billing.open_portal")`.
2. Reject if no `stripe_customer_id` (must subscribe first).
3. Create a Stripe Customer Portal session with return URL
   `/$workspaceSlug/settings/billing`.
4. Return `{ portalUrl: session.url }`.

Stripe Customer Portal is configured in MVP for hosted payment-method
management and invoice history. Do **not** enable Portal plan
switching or subscription cancellation for MVP unless a future spec
re-opens that decision and can exactly match the in-app scheduled
change semantics. Plan changes, paid → Free cancellation, and
reactivation are owned by the GraphQL mutations above. Webhooks still
handle Portal- or Dashboard-originated subscription changes
defensively in case Stripe configuration drifts or staff make manual
changes.

`cancelWorkspaceSubscription(workspaceId)`:

1. `requireWorkspacePermission(ctx, workspaceId, "workspace.billing.change_plan")`.
2. Reject if no `stripe_subscription_id`.
3. Call Stripe to set `cancel_at_period_end = true` on the
   subscription. Optimistically update local
   `workspace_billing.cancel_at_period_end = true`; the webhook will
   confirm.
4. Write `billing.subscription_canceled` activity row (see §Activity
   Log).
5. Return the refreshed `workspace_billing`.

`reactivateWorkspaceSubscription(workspaceId)`:

1. `requireWorkspacePermission(ctx, workspaceId, "workspace.billing.change_plan")`.
2. Reject if `cancel_at_period_end = false`.
3. Call Stripe to undo the cancellation.
4. Write `billing.subscription_reactivated` activity row.
5. Return the refreshed `workspace_billing`.

### REST routes

- `POST /webhooks/stripe` — Stripe webhook endpoint. CSRF-exempt per
  0021's exempt list. Reads **raw body** (Fastify content-type
  parser disabled for this route) for signature verification.
  Implement as a billing module Fastify route plugin (for example
  `apps/api/src/modules/billing/routes/webhook.ts`) and register it
  through the repo's central HTTP route aggregator; `build-app.ts`
  owns shared middleware and the CSRF exemption plumbing, not
  domain-specific route handlers.
  Steps:
  1. Verify `Stripe-Signature` against the raw body +
     `STRIPE_WEBHOOK_SECRET` using the Stripe SDK
     (`stripe.webhooks.constructEvent`). The SDK enforces a
     default 5-minute timestamp tolerance and rejects expired or
     mismatched signatures. **No additional event-age cutoff is
     applied.** Stripe retries delivered events with fresh
     signatures (exponential backoff for up to 3 days), so
     legitimate retries succeed.
  2. Attempt to insert a new row into `stripe_events` with
     `stripe_event_id`, `event_type`, `processing_status='pending'`.
     The UNIQUE index on `stripe_event_id` decides the next branch
     via `ON CONFLICT (stripe_event_id) DO NOTHING ... RETURNING`:
     - **No conflict (new row)** → proceed to handler dispatch.
     - **Conflict, existing row `processing_status='processed'`** →
       return 200 immediately. Idempotent replay.
     - **Conflict, existing row `processing_status='failed'`** →
       update the row to `processing_status='pending'` (reset
       `processed_at = NULL` and clear `error_message_redacted`),
       then proceed to handler dispatch. This is the retry path.
     - **Conflict, existing row `processing_status='pending'`** →
       another handler is still processing this event. Acquire an
       advisory lock keyed on `stripe_event_id`; if the lock is
       held by a concurrent invocation, return a 5xx so Stripe
       retries with backoff (do not silently drop). The lock-
       holder owns processing.
  3. Handle event by type (see §Webhook handling) inside a single
     DB transaction with the `stripe_events` row update.
  4. On success: `processed_at = now()`,
     `processing_status = 'processed'`. Return 200.
  5. On handler failure: `processing_status = 'failed'`,
     `error_message_redacted` populated (no Stripe IDs, no PII).
     Return 5xx so Stripe retries; the next retry will go through
     the failed → pending branch above.

### Webhook handling

Supported event types and side effects:

| Event type | Side effects |
|---|---|
| `checkout.session.completed` | Update `workspace_billing` with `stripe_subscription_id`, `plan_key`, `billing_interval`, `subscription_status='active'` (or `'trialing'` if applicable), `current_period_end`. Write `billing.subscription_started` activity. Enqueue `system.billing.subscription_started.v1` email (configurable). |
| `customer.subscription.created` | Same as above when not preceded by `checkout.session.completed` (rare). If the subscription is already linked from Checkout, update missing fields if needed but do not duplicate `billing.subscription_started` activity or email. Enqueue `sync_billing_summary`. |
| `customer.subscription.updated` | Sync `subscription_status`, `current_period_end`, `cancel_at_period_end`, `plan_key`, `billing_interval`. Detect Stripe-originated plan changes and write `billing.plan_changed` activity only when the same change has not already been recorded by `changeWorkspaceSubscriptionPlan`. If this event applies a previously scheduled phase change, clear `pending_*` and `stripe_subscription_schedule_id`. Enqueue `sync_billing_summary`. |
| `customer.subscription.deleted` | Downgrade to Free at period end: set `plan_key='free'`, `subscription_status='free'`, clear `stripe_subscription_id`, `billing_interval`, `current_period_end`, `cancel_at_period_end`, payment method summary, and retry timestamp. Keep `billing_email`. Write `billing.subscription_canceled` activity and enqueue `system.billing.subscription_canceled.v1` only if needed. |
| `invoice.payment_succeeded` / `invoice.paid` | Structured log only, clear `next_payment_attempt_at`, enqueue `system.billing.payment_succeeded.v1` email (configurable). |
| `invoice.payment_failed` | Set `subscription_status='past_due'`, update `next_payment_attempt_at`, soft-write billing email when local email is missing. Structured log. Enqueue `system.billing.payment_failed.v1` email (mandatory). |
| `invoice.updated` | Update `next_payment_attempt_at` when present; clear it when the invoice is paid or closed. |
| `customer.updated` | Soft-write non-empty billing email, enqueue `sync_billing_summary`, structured log only. |
| `charge.succeeded` | Fast inline source for the last paid card only. Resolve by linked customer, ignore Free/untracked rows, write only safe card brand/last4/expiry and soft billing email. Do not enqueue authoritative sync from this event. |
| `payment_method.attached` / `payment_method.automatically_updated` / `payment_method.detached` | Resolve by linked customer and enqueue `sync_billing_summary` if a workspace exists. |

All side effects run **inside a single transaction** with the
`stripe_events` row insert/update.

The authoritative `sync_billing_summary` outbox handler reads the
billing row without a write lock, retrieves the Stripe Customer with
`invoice_settings.default_payment_method` expanded, retrieves the
Subscription with `default_payment_method` and `latest_invoice`
expanded, and writes the safe snapshot with a stale-write guard on
`stripe_customer_id` and `stripe_subscription_id`. Subscription
default payment method wins over customer invoice-settings default
payment method. Charge fallback is intentionally not used in this
authoritative sync path.

### Existing flow changes

- `createWorkspace` mutation: extend to insert a `workspace_billing`
  row with `plan_key='free'` in the same transaction.
- `deactivateWorkspace` mutation: extend to enqueue a Stripe
  subscription cancellation (cancel-at-period-end) for the workspace
  if `stripe_subscription_id IS NOT NULL`. The Stripe call is **not
  made inside the deactivation DB transaction**. Instead, the
  mutation writes a row into `billing_action_outbox` with
  `action_type='cancel_subscription_at_period_end'` in the same
  transaction; a worker drains the outbox after commit and performs
  the Stripe call. This guarantees the workspace state change
  succeeds even if Stripe is unreachable, and the Stripe call is
  retried with backoff. See §Decisions Applied — Billing action
  outbox.
- `restoreWorkspace` mutation: no auto-reactivation. The Owner must
  re-checkout. No outbox row is written.

### Dashboard GraphQL documents

Under `apps/dashboard/src/graphql/`:

- `queries/workspace-billing.ts`
- `queries/workspace-billing-usage.ts`
- `queries/workspace-billing-invoices.ts`
- `queries/plan-catalog.ts`
- `mutations/start-workspace-checkout.ts`
- `mutations/change-workspace-subscription-plan.ts`
- `mutations/open-workspace-billing-portal.ts`
- `mutations/cancel-workspace-subscription.ts`
- `mutations/reactivate-workspace-subscription.ts`
- `fragments/workspace-billing.ts`
- `fragments/plan.ts`
- `fragments/invoice.ts`

Hooks live under `apps/dashboard/src/modules/workspaces/billing/api/`.

## Permissions

Five new permission keys added to the catalog
(`apps/api/src/core/permissions/permissions.constants.ts`):

| Key | Scope | Seeded to |
|---|---|---|
| `workspace.billing.view` | workspace | Owner, Admin |
| `workspace.billing.manage` | workspace | Owner only |
| `workspace.billing.change_plan` | workspace | Owner only |
| `workspace.billing.open_portal` | workspace | Owner only |
| `workspace.billing.view_invoices` | workspace | Owner, Admin |

Naming follows `domain.resource.action` per CONVENTIONS. The
reserved future placeholder concept `workspace.manage_billing`
(currently named only in `docs/domains/workspaces.md` and
`docs/domains/users-roles-and-permissions.md`, never wired into
code) is replaced by these five concrete keys. This is a docs/spec
statement only — there is no existing code path to migrate.

Owner system role: gains all five.
Admin system role: gains `workspace.billing.view` and
`workspace.billing.view_invoices`. **Admin is the canonical
read-only billing viewer in MVP.**
All other system roles: none.
Custom workspace roles: may include any of the five keys via the
existing role-permission editor; a custom role with only
`workspace.billing.view` (and optionally
`workspace.billing.view_invoices`) is treated identically to
Admin for billing UI purposes.

Read-only billing viewer behavior (see also §Read-Only State):

- Permission classifier: holds `workspace.billing.view`; lacks
  `workspace.billing.manage`, `workspace.billing.change_plan`,
  and `workspace.billing.open_portal`.
- UI must render the management actions (change plan, open
  portal, update payment method, schedule downgrade,
  cancel/reactivate) as `aria-disabled="true"` with helper text
  `billing.readonly.helper`: "You can view billing, but only a
  workspace owner can manage the subscription."
- Backend mutations must reject with `FORBIDDEN`
  regardless of frontend state. The disabled UI is convenience
  only.

Frontend permission helpers (`usePermissions`) gain `canViewBilling`,
`canManageBilling`, `canChangePlan`, `canOpenBillingPortal`,
`canViewInvoices` for convenience; backend remains authoritative.

## Activity Log

Hybrid model:

### Workspace `activity_log` rows (visible in workspace activity feed)

Lifecycle events only; metadata is denylist-safe per CONVENTIONS.

| Type | Target | Metadata |
|---|---|---|
| `billing.subscription_started` | workspace | `{ plan_key, interval }` |
| `billing.subscription_canceled` | workspace | `{ plan_key, cancel_at_period_end, effective_at }` |
| `billing.subscription_reactivated` | workspace | `{ plan_key }` |
| `billing.plan_changed` | workspace | `{ from_plan_key, to_plan_key, from_interval, to_interval, effective_at }` |

All rows written through the canonical `recordActivity` helper from
[apps/api/src/core/activity/record.ts](../../apps/api/src/core/activity/record.ts)
inside the same transaction as the state change. New activity types
are added to
[docs/domains/activity.md §Workspace Activity](../domains/activity.md)
as part of the docs amendments.

**No Stripe IDs** (customer / subscription / invoice / event), no
card metadata, no payment amounts, no payment method labels appear
in activity metadata. The existing denylist (`/token/i`, `/hash/i`,
`/secret/i`, etc.) covers most cases; the billing-domain wrapper at
`apps/api/src/modules/billing/activity.ts` is the only correct entry
point for billing activity and enforces the no-Stripe-IDs rule by
type signature.

### Structured logs only (NOT in activity_log)

Sensitive payment events:

- `billing.invoice_payment_succeeded` — fields: `workspace_id`,
  `subscription_status`, `amount_cents`, `currency`, `period_end`.
  No Stripe IDs.
- `billing.invoice_payment_failed` — fields: `workspace_id`,
  `subscription_status='past_due'`, `attempt_count`, `next_attempt_at`.
- `billing.webhook_processed` — fields: `event_type`,
  `stripe_event_id_hash` (HMAC), `processing_duration_ms`, `result`.

Per
[0012-session-management.md](0012-session-management.md)'s precedent,
events that are user-/account-scoped or system-internal stay in
structured logs and never write activity rows.

## File Handling, If Relevant

Not applicable. Billing does not introduce new file kinds. Stripe
invoice PDFs are served by Stripe (`invoicePdfUrl`); we do not
download or store them.

## Token/Code Handling

- **Stripe webhook signature.** Verified using `Stripe-Signature`
  header + raw request body + `STRIPE_WEBHOOK_SECRET` env var via the
  official `stripe` SDK's `constructEvent` helper. The SDK enforces
  a default 5-minute signature timestamp tolerance; no additional
  event-age cutoff is applied (legitimate Stripe retries arrive
  with fresh signatures). Idempotency is enforced by the
  `stripe_events` UNIQUE index on `stripe_event_id` with
  the precise ON CONFLICT semantics documented in §REST routes.
- **Stripe customer / subscription IDs.** Persisted on
  `workspace_billing` for direct lookup. Treated as low-sensitivity
  identifiers (Stripe Dashboard staff already see them). Not
  considered secrets.
- **Stripe secret key / webhook secret.** Never exposed to frontend.
  Server-side only.
- **Stripe publishable key.** Not part of MVP. MVP never loads
  Stripe.js or embeds Stripe Elements; Checkout and Customer Portal
  are top-level navigations to Stripe-hosted pages. Do not add
  `STRIPE_PUBLISHABLE_KEY` to MVP env examples or dashboard build
  config. A future embedded-Stripe spec can introduce it.

New env vars (required at boot unless noted):

- `STRIPE_SECRET_KEY`
- `STRIPE_WEBHOOK_SECRET`
- `STRIPE_PRICE_PRO_MONTHLY`
- `STRIPE_PRICE_PRO_YEARLY`
- `STRIPE_PRICE_SCALE_MONTHLY`
- `STRIPE_PRICE_SCALE_YEARLY`

No Stripe price IDs for `free` (no checkout). No Stripe price IDs
for `enterprise` in MVP — Enterprise is manually configured by
Runsheet staff outside Stripe Checkout (custom contract or manual
Stripe Subscription assignment).

Document all in `apps/api/.env.example`. No Stripe env vars are wired
to `apps/dashboard/.env.example` in MVP.

## Validation Rules

- `startWorkspaceCheckout.planKey` must be `PRO` or `SCALE`. `FREE`
  (no checkout needed) and `ENTERPRISE` (sales-led) rejected with
  `INVALID_INPUT`. Reject with `BILLING_SUBSCRIPTION_ALREADY_EXISTS`
  when a paid subscription already exists (use
  `changeWorkspaceSubscriptionPlan` instead).
- `startWorkspaceCheckout.interval` must be `MONTHLY` or `YEARLY`.
- `changeWorkspaceSubscriptionPlan.planKey` must be `PRO` or `SCALE`.
  `FREE` and `ENTERPRISE` are rejected with
  `BILLING_INVALID_TARGET_PLAN`. Reject with `BILLING_NO_SUBSCRIPTION`
  when no active paid subscription exists.
- All billing mutations reject when `workspace.deactivated_at IS NOT NULL`
  via the central guard's default behavior (no opt-out used).
- Webhook handler relies on the Stripe SDK's default 5-minute
  signature timestamp tolerance; no additional event-age cutoff is
  applied. Legitimate Stripe retries (fresh signatures, exponential
  backoff up to 3 days) succeed.
- Webhook handler rejects events with invalid signature with 400 +
  generic message.
- All mutations and queries return `NOT_FOUND` for workspace IDs the
  caller has no membership in, matching the established enumeration-
  prevention pattern from
  [transfer-workspace-ownership.ts:138](../../apps/api/src/modules/workspaces/mutations/transfer-workspace-ownership.ts:138).

## State Transitions

Subscription status transitions are driven by Stripe webhooks; our
local state is a mirror:

| From | To | Trigger |
|---|---|---|
| `free` | `active` | `checkout.session.completed` |
| `free` | `trialing` | `checkout.session.completed` with trial (future; not in MVP) |
| `active` | `past_due` | `invoice.payment_failed` |
| `past_due` | `active` | subsequent `invoice.payment_succeeded` |
| `active` | `canceled` (with `cancel_at_period_end=true`) | `cancelWorkspaceSubscription` |
| `canceled` (with `cancel_at_period_end=true`) | `active` | `reactivateWorkspaceSubscription` |
| `canceled` | `free` | `customer.subscription.deleted` (end of paid period) |
| any | `unpaid` / `incomplete` | various Stripe-driven cases; surface read-only |

Plan transitions:

| From | To | Trigger |
|---|---|---|
| `free` | any paid plan | `checkout.session.completed` |
| paid plan | another paid plan | `changeWorkspaceSubscriptionPlan`; defensive `customer.subscription.updated` handling for Stripe Dashboard / Portal-originated changes |
| any paid | `free` | `customer.subscription.deleted` end of period |

Workspace deactivation interaction:

| From workspace state | To workspace state | Billing side effect |
|---|---|---|
| active | deactivated | Subscription cancellation enqueued (`cancel_at_period_end=true`) |
| deactivated | active (restore) | No auto-reactivation; Owner must re-checkout |

## UI Notes

> **MVP scope: no public `/pricing` page.** All pricing surface
> lives inside the authenticated dashboard / workspace settings.
> The plan-comparison + upgrade-CTA UI lives under
> `/$workspaceSlug/settings/billing` (current plan + usage) and a
> sub-route `/$workspaceSlug/settings/billing/upgrade` (plan
> picker + comparison + plan-change entry). A future
> marketing-driven public pricing page is **out of scope** for
> 0020 and can be added later as its own marketing-site work
> without touching the dashboard. The `plans-pricing.html` and
> `plans-pricing.mobile.html` design files document the
> unauthenticated visual state and are kept as **Reference /
> future-marketing only**; see §Future.

Every UI subsection below is anchored on a design file in
[docs/designs/billing/](../designs/billing/) (catalog at
[docs/designs/billing/README.md](../designs/billing/README.md)) and
on the [§Design References](#design-references) mapping table.

### Plans & Pricing Page (route `/$workspaceSlug/settings/billing/upgrade`)

Design references:

- `plans-pricing.current-pro-yearly.html` — authenticated, current Pro yearly (canonical desktop)
- `plans-pricing.current-pro-yearly.mobile.html` — mobile variant
- `plans-pricing.html`, `plans-pricing.mobile.html` — **Reference / future-marketing only**, not implemented in MVP

Route: `/$workspaceSlug/settings/billing/upgrade`. The internal
route slug stays `upgrade`; the user-facing page header reads
`Plans & pricing`. Authenticated; gated by
`workspace.billing.change_plan` (lesser-permission users are
redirected to `/$workspaceSlug/settings/billing` view-only).

Page structure:

- Hero tagline: "Start free. Upgrade when your event operations
  become serious." (i18n key `billing.upgrade.tagline`)
- Monthly / Yearly toggle (default: Yearly, which shows the
  yearly-per-month price plus a generic "Save with yearly" hint)
- Three primary pricing cards — Free / Pro / Scale — rendered
  horizontally on desktop, stacked on mobile. Pro is highlighted as
  "Most popular". A separate compact Enterprise contact block sits
  below the self-service plans or below the comparison for the
  custom-contract path.
  Each card:
  - Plan name
  - Price (large; the toggled interval's price; "/month" suffix)
  - "Billed annually" or "Billed monthly" subtext for paid plans;
    Free uses "Free forever · no card required" and does not show
    billing-interval copy
  - Main visible limits: **attendees per event** (primary),
    **active events** (secondary), **workspace users**. Card
    headline values are Free 50 / 1 / 1, Pro 750 / 5 / 10, and
    Scale 5,000 / Unlimited / Unlimited.
- Practical bullets (4–6 items; billing limits, branding, and
  support only — not the internal feature catalog, and no check-in,
  QR code, CSV, or other product-functionality promises until those
  features are implemented)
	  - CTA:
	    - Free → **"Start free"** → if user is already on Free, no-op
	      ("You're on Free"); on a paid plan, opens the in-app cancel /
	      downgrade flow (`cancelWorkspaceSubscription`) through the
	      change-plan modal.
	    - Pro / Scale → CTA is current-plan-aware. Free workspaces use
	      `startWorkspaceCheckout`; paid-to-paid changes use
	      `changeWorkspaceSubscriptionPlan`; no paid-to-paid path
	      creates a second Checkout session.
	    - Enterprise → **"Contact us"** → mailto link
	      (`mailto:sales@runsheet.events`) or contact form URL; never
	      Stripe Checkout.
  - The card matching the workspace's current plan renders a
    "Current plan" badge; its CTA is replaced with a disabled
    "Current plan" or "Manage in Stripe Portal" button.
- "Compare key limits" table below the cards. This table is a
  curated comparison of key limits and implemented plan differences,
  not a public dump of the internal plan catalog. It must not render
  `PLAN_CATALOG.features` or hidden/future feature flags directly.
- Comparison sections are **Limits**, **Branding**, and **Support**.
  Columns are Free / Pro / Scale. Enterprise stays outside the
  self-service comparison as a contact-only block.
- Comparison shows "Unlimited" for null self-service limits and the
  integer for numeric limits.

Anonymous users never reach this route — there is no register-then-
checkout flow in MVP. A user must sign up (creating a Free
workspace) before they can see the plan picker.

### Billing settings page

Route: `/$workspaceSlug/settings/billing`. Gated by
`workspace.billing.view`. Lives at
`apps/dashboard/src/routes/_app/$workspaceSlug/settings/billing.tsx`.

#### UI state catalog

The page renders **nine** states. Implementations must verify each
state against its design file:

1. **Loading** — `current-plan.loading.html`. Skeleton mirrors final
   layout; avoid layout shift; `aria-busy="true"`.
2. **Free** — `current-plan.free.mobile.html` (and equivalent desktop
   composition). No Stripe customer required; no payment-method
   block; no `Open billing portal` action. Payment & Invoices
   section reads: "Invoices and payment methods appear after
   upgrading to a paid plan." Primary CTA `Upgrade plan`; secondary
   `Compare all plans`.
3. **Free, limits-reaching** — `current-plan.free.limits-reaching.html`.
   Calm upgrade banner above the Free layout when any usage ratio
   ≥ 80%.
4. **Active Pro yearly** — `current-plan.pro-yearly.html`,
   `current-plan.pro-yearly.mobile.html`.
5. **Active Scale yearly** — `current-plan.scale-yearly.html`,
   `current-plan.scale-yearly.mobile.html`.
6. **Past due** — `current-plan.pro.overdue.html`. Banner copy
   locked in §Copy & i18n Keys. Current-plan card shows `Next
   retry` (Stripe-provided) rather than `Next renewal`.
   Failed-invoice row visible.
7. **Over-limit display** — `current-plan.pro.overlimit.html`.
   Display only; 0022 enforces. See §Over-Limit Display Semantics.
8. **Read-only viewer** — `current-plan.readonly.html`. Actions
   disabled with helper text. See §Read-Only State.
9. **Portal retry** — `current-plan.stripe-portal-retry-open.html`.
   Inline alert after `openWorkspaceBillingPortal` fails; preserves
   page state. CTA `Try again` re-runs the mutation.

The change-plan flow is implemented in §Change-Plan Modal; this
page only wires `Change plan` / `Upgrade plan` CTAs to open the
modal.

#### Page structure

- Header: "Billing" + subtitle "Manage your plan, payment, and
  invoices."
- Current plan card:
  - Plan display name
  - Billing interval (monthly / yearly)
  - Status badge (Active / Trialing / Past due / Canceled / Free /
    Incomplete / Unpaid — distinct colors)
  - Current period end (when applicable)
  - `cancel_at_period_end` warning ("Your subscription cancels on
    {date}") when true
  - Failed-payment warning banner when `subscription_status='past_due'`
- Usage summary panel (from `workspaceBillingUsage`):
  - Active events used / limit
  - Largest-event attendees / limit
  - Largest-event guestlists / limit
  - Largest-event partner orders / limit
  - Workspace users / limit (label "Workspace users" or "Team
    members"; renders "Unlimited" when the current plan has no
    workspace-user limit)
  - Each row: progress bar + "X of Y" text; "Unlimited" when limit
    is null
  - Over-limit row gets a red badge (read-only until 0022 sets the
    flag)
- Actions row (Owner-gated):
  - **Upgrade** button (navigates to
    `/$workspaceSlug/settings/billing/upgrade` — the in-app plan
    picker — rather than directly to Stripe Checkout; lets the user
    pick the target plan + interval before checkout. When over limit
    on Scale, the CTA goes to the Enterprise contact link instead of
    opening an Enterprise change-plan path.)
  - **Manage billing** button (opens Stripe Customer Portal in new
    window; gated by `workspace.billing.open_portal`)
  - **Cancel subscription** button (Owner-only; calls
    `cancelWorkspaceSubscription`)
  - **Reactivate subscription** button (Owner-only; visible only
    when `cancel_at_period_end=true`)
- Invoice list (gated by `workspace.billing.view_invoices`):
  - Last N invoices; each row shows date, amount, status, "View
    invoice" (hosted Stripe URL), "Download PDF" (Stripe PDF URL)
  - "Load more" pagination
- For Free / no-Stripe state, the invoice list and payment-method
  block are replaced with the Payment & Invoices placeholder copy
  (see UI state catalog item 2).

### Change-Plan Modal

Design references:

- `change-plan.free-to-pro.html` — Free → Pro
- `change-plan.pro-to-scale.html`, `change-plan.pro-to-scale.mobile.html` — Pro → Scale (upgrade)
- `change-plan.pro-to-free.html`, `change-plan.pro-to-free.mobile.html` — paid → Free (scheduled downgrade; Pro-named design reused for Scale)

Opens from `Upgrade plan`, `Change plan`, and self-service plan CTAs on
both `/$workspaceSlug/settings/billing` and
`/$workspaceSlug/settings/billing/upgrade`. Owner or billing-manager
only (`workspace.billing.change_plan`). Read-only billing viewers
cannot open the modal; the parent page renders the trigger button
disabled (see §Read-Only State).

Form factor:

- Desktop: centered modal dialog.
- Mobile: full-screen sheet.

Body:

- Header `Upgrade to {plan}` or `Downgrade to {plan}` depending on
  direction (`billing.modal.title.upgrade` /
  `billing.modal.title.downgrade`).
- Current plan summary card on the left / top.
- Target plan summary card on the right / below.
- Monthly / Yearly interval toggle when the target is Pro or Scale.
- Inline over-limit warning when downgrading and the display-only
  downgrade preflight reports that current `workspaceBillingUsage`
  exceeds the target plan's catalog limits
  (`billing.modal.downgrade.warning.overLimit`). This preflight is
  UI-only; it does not block submission and does not call or
  implement 0022 enforcement.

Target-plan behavior:

| From → To | Mutation | Primary CTA | Stripe-level behavior |
| --- | --- | --- | --- |
| Free → Pro | `startWorkspaceCheckout(planKey: PRO, interval)` | `Continue to checkout` | Stripe Checkout (hosted) creates the subscription. |
| Free → Scale | `startWorkspaceCheckout(planKey: SCALE, interval)` | `Continue to checkout` | Stripe Checkout (hosted). |
| Pro → Scale (upgrade) | `changeWorkspaceSubscriptionPlan(planKey: SCALE, interval)` | `Confirm upgrade` | Replaces the existing Stripe subscription item price. **No Stripe Checkout.** Immediate charge requires `proration_behavior='always_invoice'`; otherwise UI copy says "Prorations are added to your next invoice". See §API or Handler Changes. |
| Scale → Pro (downgrade) | `changeWorkspaceSubscriptionPlan(planKey: PRO, interval)` | `Confirm downgrade` | **Scheduled at `current_period_end` via Stripe Subscription Schedule** (or explicitly documented scheduled-change mechanism). Plain `subscription.update` with `proration_behavior='none'` is **not** a scheduled change. Local `workspace_billing` persists `pending_plan_key`, `pending_interval`, `pending_effective_at`, `stripe_subscription_schedule_id`; current paid plan remains active until effective date. |
| Pro / Scale → Free (downgrade) | `cancelWorkspaceSubscription` | `Schedule downgrade` | Sets `cancel_at_period_end=true` on the existing subscription. **No Stripe Checkout. No Stripe Portal redirect.** Existing data preserved. |

**Enterprise is not a selectable row in the change-plan modal.** The
modal iterates only Free / Pro / Scale. A single secondary-tone
"Need custom limits? Contact us" footer link inside the modal
preserves discoverability without crowding the plan picker, and links
to the same contact route as the Enterprise block on Plans &
Pricing. No Checkout, no Portal, no subscription-update mutation is
ever called for an Enterprise target.

Same-plan interval changes (e.g. Pro monthly → Pro yearly) are
treated as immediate billing changes; the spec covers them as a
Pro → Pro (with new interval) call to
`changeWorkspaceSubscriptionPlan`.

### Billing Success Return Flow

Design references:

- `billing-success.html`, `billing-success.mobile.html` — confirmed payment
- `billing-success.pending-webhook.html` — pending webhook

Route: `/$workspaceSlug/settings/billing?checkout=success`.

State machine:

- On mount, read `workspaceBilling.subscriptionStatus`.
- If `active` → render confirmed state. Title
  `billing.success.title` ("Your plan is active"). Show plan,
  interval, current period end, workspace name. Primary CTA
	  `Continue to workspace`; secondary `Go to billing settings`.
	  Include the Stripe security footer. Amount-paid copy is
	  intentionally vague: show the latest invoice amount only if
	  `workspaceBillingInvoices(first: 1)` has already returned an
	  invoice. Do not block the success screen on invoice fetch and do
	  not hardcode an EUR amount.
- If `free` → render pending state. Title
  `billing.success.pending.title` ("Confirming your subscription").
  Body `billing.success.pending.body` ("We're confirming your
  subscription with Stripe. This usually takes a moment."). Poll
  `workspaceBilling` every 2 seconds for up to 60 seconds (30
  attempts).
- On status transition to `active` mid-poll → switch to confirmed.
- On 60s timeout while still `free` → fallback state with a manual
  `Refresh` CTA. Emit structured warning
  `billing.checkout_return.pending_timeout`.

### Read-Only State

Design reference: `current-plan.readonly.html`.

A user is a read-only billing viewer when they hold
`workspace.billing.view` (and optionally
`workspace.billing.view_invoices`) but **not**
`workspace.billing.manage`, `workspace.billing.change_plan`, or
`workspace.billing.open_portal`. The Admin role is the canonical
read-only billing viewer in MVP (see §Permissions).

Read-only viewers:

- Can view the current plan card, usage, and (if permitted) the
  invoice list.
- Cannot open the change-plan modal, open the billing portal,
  update payment method, schedule downgrade, or reactivate a
  cancellation.
- All action buttons render with `aria-disabled="true"` plus
  `aria-describedby` pointing at helper text
  `billing.readonly.helper`:
  > You can view billing, but only a workspace owner can manage
  > the subscription.

The frontend disabled state is convenience only. Backend
mutations reject with `FORBIDDEN` regardless of UI
state.

### Over-Limit Display Semantics

Design reference: `current-plan.pro.overlimit.html`.

0020 **displays** the over-limit state; 0022 **enforces** the
underlying limits. The banner appears when either condition holds:

- `workspace_billing.over_limit = true` (written by 0022 enforcement).
- The live `workspaceBillingUsage` query reports any row where
  `count > limit` for the workspace's current plan.

Banner copy (`billing.overLimit.banner.title` /
`billing.overLimit.banner.body`):

> Your workspace is over the limits of the current plan.
>
> Existing data remains available. Some new resources may be
> blocked until you upgrade or reduce usage.

Row treatment:

- Highlight only rows where `count > limit`. Other rows render
  normal styling.
- For the partner-orders row, helper text
  `billing.overLimit.row.orders`:
  > Existing partner orders stay accessible. New submissions for this
  > event may be blocked.

CTA:

- Primary depends on the current plan: `Upgrade to Scale` on Pro;
  `Contact us` on Scale (no further self-service plan).
- Secondary: `View usage` (anchors to the usage panel).

This UI state can be implemented before 0022 ships. Before 0022 sets
`over_limit`, it is driven only by live usage counts exceeding the
current plan limits and remains display-only.

### Usage Display Rules

Applies to the usage panel on the billing settings page and the
comparison table on the Plans & Pricing page.

- Use the word `Unlimited`. Never use `∞`, `oo`, `infinity`, or
  similar stand-ins.
- For unlimited rows (limit is `null`): show
  `{count} used · Unlimited` (i18n key `billing.usage.unlimited`);
  do not render a progress bar.
- For limited rows: show progress bar plus `{count} / {limit}`
  text.
- Badge thresholds:
  - `Near limit` (`billing.usage.nearLimit`) at ≥ 80%.
  - `Limit reached` (`billing.usage.limitReached`) at 100%.
- Badges apply only to the affected row, not the whole card. Avoid
  alarm-fatigue: do not surface `Near limit` for unlimited rows
  and do not surface it below the 80% threshold.

### Workspace settings page (existing)

Add a "Billing" entry to the workspace-settings sidebar or
navigation, gated by `workspace.billing.view`. Implementation
follows the existing settings-page navigation pattern (the precedent
is the `/roles` sub-route).

### Loading State

Design reference: `current-plan.loading.html`.

- Billing settings page: skeleton blocks per section, mirroring
  the final layout to avoid CLS. Apply `aria-busy="true"` on the
  container while loading.
- Plans & Pricing page: skeleton card grid while plan catalog
  loads.
- Invoice list: 3-row skeleton; empty state "No invoices yet"
  when Free; error fallback with retry.
- Checkout / portal redirects: full-page spinner while the
  mutation resolves; error toast on Stripe failure (see also
  §Portal retry under UI state catalog item 9).

### Mobile Variants

Design references (canonical mobile UI):

- `billing-success.mobile.html`
- `change-plan.pro-to-free.mobile.html`
- `change-plan.pro-to-scale.mobile.html`
- `current-plan.free.mobile.html`
- `current-plan.pro-yearly.mobile.html`
- `current-plan.scale-yearly.mobile.html`
- `plans-pricing.current-pro-yearly.mobile.html`
- `plans-pricing.mobile.html` (reference-only)

Rules that apply to every mobile variant:

- Plan cards stack vertically with full-width CTAs.
- The comparison table on Plans & Pricing collapses into grouped
  accordions, one per plan.
- The change-plan modal renders as a full-screen sheet rather
  than a centered modal.
- All action buttons render with at least 44pt touch targets.
- Stripe Checkout and Customer Portal are Stripe-hosted; their
  mobile UX is Stripe's responsibility.

### Keyboard / accessibility

- Pricing toggle: keyboard-operable switch with Space.
- Plan cards: each CTA is a focusable button with `aria-label`
  describing the plan + price.
- Status badges: include `aria-label` with the status string.
- Failed-payment banner: rendered with `role="alert"`.

### Email footer

- The `system.billing.payment_failed.v1` email includes a "Resolve
  payment" CTA linking to the authenticated dashboard billing page
  (`/$workspaceSlug/settings/billing`). It must **not** embed a
  pre-generated Stripe Customer Portal session URL; Portal sessions
  are short-lived and forwarded emails would leak access. The Portal
  session is created only after an authenticated user clicks
  `Manage billing` / `Update payment method`.
- Billing email payloads and rendered content must not expose Stripe
  customer IDs, subscription IDs, event IDs, raw invoice IDs, card
  data, or hosted Checkout/Portal/invoice URLs. Use only safe product
  data such as workspace name, plan display name, interval, relevant
  dates, amount/currency display strings, and authenticated dashboard
  billing links.

### Copy & i18n Keys

All dashboard billing copy lives under the `billing.*` namespace.
Email-template strings live under `email.billing.*`. Plan display
names and feature labels live under `billing.plans.*` and
`billing.features.*`. Use dot-separated nested keys consistent
with existing patterns in `packages/i18n/src/locales/en.ts`.
If the current repo has already split English locale files under
`packages/i18n/src/locales/en/`, follow that current structure
instead of reintroducing a monolithic `en.ts`.

The following keys are required by the new designs. Implementation
must register each key with the default English copy shown.

| Key | Default English copy | Used in |
| --- | --- | --- |
| `billing.nav.billingAndPlan` | Billing & plan | Settings sidebar entry |
| `billing.nav.plansAndPricing` | Plans & pricing | Plans & Pricing page header |
| `billing.status.free` | Free | Current-plan badge |
| `billing.status.active` | Active | Current-plan badge |
| `billing.status.pastDue` | Past due | Current-plan badge / banner |
| `billing.status.canceling` | Canceling on {date} | Cancellation-scheduled notice on Active+`cancel_at_period_end` |
| `billing.status.overLimit` | Over limit | Current-plan badge / banner |
| `billing.actions.upgradePlan` | Upgrade plan | Free / Free limits-reaching CTA |
| `billing.actions.changePlan` | Change plan | Paid-plan card CTA; opens change-plan modal |
| `billing.actions.manageBilling` | Manage billing | Paid-plan primary CTA (opens Stripe Customer Portal) |
| `billing.actions.openBillingPortal` | Open billing portal | Past-due secondary CTA |
| `billing.actions.updatePaymentMethod` | Update payment method | Past-due primary CTA |
| `billing.actions.scheduleDowngrade` | Schedule downgrade | Pro→Free modal CTA |
| `billing.actions.confirmUpgrade` | Confirm upgrade | Pro→Scale modal CTA |
| `billing.actions.confirmDowngrade` | Confirm downgrade | Scale→Pro modal CTA |
| `billing.actions.contactUs` | Contact us | Enterprise CTA |
| `billing.actions.continueToCheckout` | Continue to checkout | Free→Pro / Free→Scale modal CTA |
| `billing.actions.continueToWorkspace` | Continue to workspace | Billing success primary CTA |
| `billing.actions.goToBillingSettings` | Go to billing settings | Billing success secondary CTA |
| `billing.actions.compareAllPlans` | Compare all plans | Free secondary CTA |
| `billing.actions.viewUsage` | View usage | Over-limit secondary CTA |
| `billing.actions.tryAgain` | Try again | Portal retry alert CTA |
| `billing.success.title` | Your plan is active | Billing success header |
| `billing.success.pending.title` | Confirming your subscription | Pending-webhook header |
| `billing.success.pending.body` | We're confirming your subscription with Stripe. This usually takes a moment. | Pending-webhook body |
| `billing.portal.error.title` | We couldn't open the billing portal | Portal retry alert title |
| `billing.portal.error.body` | Try again. | Portal retry alert body |
| `billing.overLimit.banner.title` | Your workspace is over the limits of the current plan | Over-limit banner title |
| `billing.overLimit.banner.body` | Existing data remains available. Some new resources may be blocked until you upgrade or reduce usage. | Over-limit banner body |
| `billing.overLimit.row.orders` | Existing partner orders stay accessible. New submissions for this event may be blocked. | Over-limit partner-orders row helper |
| `billing.pastDue.banner.title` | Payment failed | Past-due banner title |
| `billing.pastDue.banner.body` | Your workspace remains available, but billing needs attention. | Past-due banner body |
| `billing.pastDue.nextRetry` | Next retry: {date} | Past-due current-plan card |
| `billing.readonly.helper` | You can view billing, but only a workspace owner can manage the subscription. | Read-only disabled-action helper |
| `billing.free.paymentMethods.note` | Invoices and payment methods appear after upgrading to a paid plan. | Free Payment & Invoices section |
| `billing.usage.unlimited` | {count} used · Unlimited | Unlimited usage rows |
| `billing.usage.nearLimit` | Near limit | Usage badge ≥ 80% |
| `billing.usage.limitReached` | Limit reached | Usage badge 100% |
| `billing.modal.title.upgrade` | Upgrade to {plan} | Change-plan modal header (upgrade direction) |
| `billing.modal.title.downgrade` | Downgrade to {plan} | Change-plan modal header (downgrade direction) |
| `billing.modal.downgrade.warning.overLimit` | After this change, your workspace will be over the {plan} plan limits. Existing data remains available. New resources may be blocked. | Pro→Free / Scale→Pro over-limit warning |

`email.billing.*` keys for the existing email templates stay as
documented in §Email Templates / §Email footer.

## Test Plan

Backend integration (`apps/api/src/modules/billing/`):

- `planCatalog` returns the locked four-plan catalog with correct
  prices, limits, and features.
- `workspaceBilling` returns the row for a workspace; rejects
  cross-workspace access with `NOT_FOUND`; maps nullable Stripe
  summary fields for paid workspaces and degrades those fields to
  null on Stripe summary fetch failure.
- `workspaceBillingUsage` returns correct counts; rejects without
  `workspace.billing.view`.
- `workspaceBillingInvoices` returns empty for Free; integrates
  with mocked Stripe for non-Free.
- `startWorkspaceCheckout` creates a Stripe customer if absent;
  returns a checkout URL; rejects FREE and ENTERPRISE plan keys;
  rejects with `BILLING_SUBSCRIPTION_ALREADY_EXISTS` when a paid
  subscription already exists (paid-to-paid path must use
  `changeWorkspaceSubscriptionPlan`); rejects without
  `workspace.billing.change_plan`.
- `changeWorkspaceSubscriptionPlan` rejects FREE and ENTERPRISE
  with `BILLING_INVALID_TARGET_PLAN`; rejects no-subscription
  workspaces with `BILLING_NO_SUBSCRIPTION`; for Pro → Scale
  (upgrade) calls Stripe `subscriptions.update` with
  `proration_behavior='always_invoice'`; for Scale → Pro
  (downgrade) creates a Stripe Subscription Schedule and persists
  `pending_*` fields + `stripe_subscription_schedule_id`; writes
  `billing.plan_changed` activity; idempotent on retry.
- `openWorkspaceBillingPortal` returns portal URL when customer
  exists; rejects when no customer; rejects without
  `workspace.billing.open_portal`.
- `cancelWorkspaceSubscription` sets `cancel_at_period_end=true`
  optimistically; writes activity row; rejects when no subscription.
- `reactivateWorkspaceSubscription` undoes cancellation; writes
  activity row; rejects when not pending-cancel.
- `createWorkspace` inserts a `workspace_billing` row with
  `plan_key='free'`.
- `deactivateWorkspace` writes a `billing_action_outbox` row in
  the same transaction (`action_type='cancel_subscription_at_period_end'`);
  deactivation succeeds even if Stripe is unreachable; the outbox
  worker processes the action after commit.

Webhook integration tests:

- Valid signature + `checkout.session.completed` event updates
  `workspace_billing` to the right plan/interval/status; writes
  `billing.subscription_started` activity; enqueues
  `system.billing.subscription_started.v1` (when preference enabled
  per 0019).
- Valid signature + `customer.subscription.updated` syncs state;
  detects plan change → writes `billing.plan_changed`.
- Valid signature + `customer.subscription.deleted` downgrades to
  Free.
- Valid signature + `invoice.payment_failed` sets `past_due`;
  enqueues mandatory `system.billing.payment_failed.v1`.
- Invalid signature → 400.
- Expired signature (older than the SDK's default 5-minute
  tolerance) → 400 from `constructEvent`. No additional event-age
  cutoff is applied beyond the SDK's signature tolerance.
- Duplicate event (same `stripe_event_id`,
  `processing_status='processed'`) → 200 (idempotent; no
  reprocessing).
- Duplicate event (same `stripe_event_id`,
  `processing_status='failed'`) → row reset to `pending` and
  handler retries; second delivery succeeds.
- Duplicate event (same `stripe_event_id`,
  `processing_status='pending'` with concurrent processing) →
  advisory lock contention; second handler returns 5xx; Stripe
  retries with backoff.
- Webhook handler runs inside a single transaction; failure marks
  `processing_status='failed'` and Stripe retry succeeds on second
  delivery.

Permission tests:

- Member without `workspace.billing.view` cannot read
  `workspaceBilling`.
- Admin can read but cannot mutate.
- Custom-role user with selected billing permissions has the right
  combination of read/mutate access.
- Cross-workspace access returns `NOT_FOUND`.

Activity log assertions:

- `billing.subscription_started`, `billing.subscription_canceled`,
  `billing.subscription_reactivated`, `billing.plan_changed` rows
  written through `recordActivity`; metadata contains no Stripe IDs
  or sensitive fields.
- Payment events do NOT write activity rows.

Dashboard helper tests:

- Plan catalog rendering: prices formatted correctly; limits show
  "Unlimited" for null.
- Pricing toggle state transitions.
- Status badge label mapping.
- Usage progress bar percentage computation; over-limit styling
  predicate.

Change-plan modal matrix:

- Free → Pro: `startWorkspaceCheckout(planKey: PRO)` returns a
  Checkout URL; CTA is `Continue to checkout`.
- Free → Scale: `startWorkspaceCheckout(planKey: SCALE)` returns a
  Checkout URL.
- Pro → Scale (upgrade): `changeWorkspaceSubscriptionPlan(planKey: SCALE)`
  succeeds; no Checkout session is created; Stripe receives
  `subscription.update` with `proration_behavior='always_invoice'`;
  `billing.plan_changed` activity written.
- Scale → Pro (downgrade): `changeWorkspaceSubscriptionPlan(planKey: PRO)`
  succeeds; Stripe receives a `subscriptionSchedules.create` /
  `subscriptionSchedules.update` call; local `workspace_billing`
  rows populate `pending_plan_key`, `pending_interval`,
  `pending_effective_at`, `stripe_subscription_schedule_id`;
  current plan remains active.
- Pro / Scale → Free (downgrade): `cancelWorkspaceSubscription` succeeds;
  `cancel_at_period_end=true`; no Checkout; no Portal redirect; UI
  shows the display-only downgrade warning when current
  `workspaceBillingUsage` exceeds the Free catalog limits.
- Enterprise is not a self-service target and is not shown in this
  modal. Enterprise CTAs elsewhere open mailto / contact route
  directly; no GraphQL mutation is invoked.
- Permission matrix: read-only billing viewer cannot open the
  modal; backend mutations reject with `FORBIDDEN`
  when called directly.

Billing UI state coverage:

- Free / no-Stripe state — page renders without invoking any
  Stripe API; `workspaceBillingInvoices` returns empty.
- Free, limits-reaching — banner renders at ≥ 80% utilization;
  no banner below.
- Active Pro yearly — current-plan card, usage panel, action
  row, invoice list render per design.
- Active Scale yearly — same as Pro with Scale limits and
  unlimited-guestlists treatment.
- Past due — banner + failed-invoice row visible; "Next retry"
  date sourced from Stripe.
- Over-limit display — banner visible when `over_limit=true` or
  any usage row exceeds the plan limit; only over-limit rows are
  highlighted; partner-orders row helper renders.
- Read-only viewer — all action buttons disabled with
  `aria-disabled="true"` and helper text; mutations reject from
  backend.
- Portal retry — mocked `openWorkspaceBillingPortal` failure
  renders the inline alert; `Try again` re-runs the mutation.
- Billing success — confirmed — Checkout return shows the
  confirmed state when `workspaceBilling.subscriptionStatus='active'`.
- Billing success — pending webhook — same query param with
  status still `free` shows the pending state and polls; manual
  refresh CTA appears at 60s timeout.
- Loading skeleton — visible while `workspaceBilling` is
  fetching; no layout shift on hydration.

Mobile rendering checklist:

- For each `.mobile.html` design under `docs/designs/billing/`,
  verify the implementation matches the mobile layout (stacked
  cards, accordion comparison table, full-width CTAs, ≥ 44pt
  touch targets, full-screen change-plan sheet).

Permission matrix (role × action × expected result):

- Cover `workspace.billing.view`, `workspace.billing.manage`,
  `workspace.billing.change_plan`, `workspace.billing.open_portal`,
  `workspace.billing.view_invoices` against Owner, Admin (read-
  only billing viewer), Member, custom roles. Each row asserts
  allow / deny for the resolver.

Manual preview checklist (with Stripe test mode):

- Sign up → workspace settings → Billing → Upgrade button →
  Plans & pricing page (`/$workspaceSlug/settings/billing/upgrade`)
  → click `Upgrade to Pro` → change-plan modal → `Continue to
  checkout` → Stripe Checkout → return → billing page shows Pro
  active (or pending-webhook state with poll → active).
- Pro → Scale upgrade via change-plan modal → modal shows
  `Confirm upgrade` → mutation runs synchronously → billing page
  shows Scale active without leaving the dashboard.
- Scale → Pro scheduled downgrade via change-plan modal → modal
  shows `Confirm downgrade` → mutation creates Subscription
  Schedule → billing page shows current plan still Scale with a
  "Scheduled change" notice; on Stripe schedule advance webhook,
  plan becomes Pro and pending fields clear.
- Pro / Scale → Free downgrade via change-plan modal → modal shows
  `Schedule downgrade` and over-limit warning (when applicable)
  → mutation sets `cancel_at_period_end=true` → billing page
  shows cancellation notice.
- Pro / Scale → Enterprise → modal shows `Contact us` →
  clicking opens mailto.
- Reactivate cancellation → returns to active.
- Trigger failed-payment via Stripe CLI → past-due banner
  appears; mandatory email arrives; CTA opens authenticated
  billing page (not a pre-generated Portal URL).
- Trigger successful payment via Stripe CLI → invoice appears in
  list; configurable email arrives only if preference enabled.
- Open Customer Portal → change payment method → return to
  authenticated billing page.
- Force portal session-create failure (e.g. revoke Stripe key
  temporarily) → portal retry alert renders; `Try again` re-runs
  the mutation.
- Force over-limit (`over_limit=true` via repo helper that
  simulates 0022) → banner + row highlighting render.
- Throttle network → loading skeleton renders without layout
  shift.
- Sign in as Admin (read-only billing viewer) → actions render
  disabled with helper text; mutations fail when called via
  GraphQL directly.
- Walk every `.mobile.html` design at a mobile viewport size
  and confirm the implementation matches.
- Deactivate workspace → outbox row created → Stripe
  subscription cancellation scheduled at period end.
- Restore workspace → subscription NOT auto-reactivated; Owner
  must re-checkout.

## Acceptance Criteria

1. Plan catalog as locked in §Plan Catalog exists server-side and
   is the single source of truth.
2. `workspace_billing`, `stripe_events`, and
   `billing_action_outbox` tables exist
   with the documented schema, defaults, and indexes; backfill
   inserts a `free` row for every existing workspace.
3. `createWorkspace` extends to insert a `workspace_billing` row in
   the same transaction.
4. Four GraphQL queries (`workspaceBilling`, `workspaceBillingUsage`,
   `workspaceBillingInvoices`, `planCatalog`) and five mutations
   exposed per §API or Handler Changes (`startWorkspaceCheckout`,
   `changeWorkspaceSubscriptionPlan`, `openWorkspaceBillingPortal`,
   `cancelWorkspaceSubscription`, `reactivateWorkspaceSubscription`);
   all enforce permission checks.
5. `POST /webhooks/stripe` REST route verifies Stripe signature on
   raw body via the Stripe SDK's `constructEvent` (default 5-minute
   timestamp tolerance is the only age-based cutoff), is idempotent
   via the `stripe_events` UNIQUE constraint with the
   ON CONFLICT semantics documented in §REST routes, and is on the
   CSRF-exempt path list (0021). `processing_status='failed'` is
   retryable, not a permanent block.
6. All seven listed webhook events are handled with the documented
   side effects.
7. Five new permission keys added to the catalog with documented
   seeded role assignments; the reserved
   `workspace.manage_billing (future)` placeholder concept is
   replaced via the docs amendment.
8. In-app upgrade page exists at
   `/$workspaceSlug/settings/billing/upgrade` (authenticated;
   gated by `workspace.billing.change_plan`) with three primary
   cards (Free / Pro / Scale) + a separate Enterprise contact
   block, monthly / yearly toggle, and curated comparison of key
   limits and implemented plan differences. **No public `/pricing`
   page is created** in MVP.
9. Billing settings page exists at
   `/$workspaceSlug/settings/billing` with current-plan card, usage
   panel, action row, and invoice list; gated by
   `workspace.billing.view`.
10. Stripe Checkout flow works for Pro and Scale upgrades from
    Free; redirects back to the billing page on success. FREE and
    ENTERPRISE plan keys are rejected by `startWorkspaceCheckout`.
11. Stripe Customer Portal opens correctly when the user holds
    `workspace.billing.open_portal`; MVP Portal configuration is
    payment-method management + invoice history only, with customer
    plan switching and cancellation disabled.
12. `cancelWorkspaceSubscription` and
    `reactivateWorkspaceSubscription` work as documented.
13. Six billing email templates registered in `packages/email/src/registry.ts`;
    the email package template-key parser / schema supports the
    dotted `system.billing.*.v1` keys:
    `system.billing.subscription_started.v1` (configurable),
    `system.billing.payment_succeeded.v1` (configurable),
    `system.billing.payment_failed.v1` (mandatory),
    `system.billing.subscription_canceled.v1` (configurable),
    `system.billing.subscription_reactivated.v1` (configurable).
    `system.billing.trial_ending.v1` is registered as a placeholder
    for the future trials/coupons follow-up.
14. Hybrid activity logging: lifecycle events to `activity_log`;
    payment events to structured logs only. No Stripe IDs in
    activity metadata.
15. CSP is enabled. `js.stripe.com` is **not** required in the MVP
    CSP allowlist (Checkout and Customer Portal are top-level
    navigations). `js.stripe.com` is added only when Stripe
    Elements / Stripe.js ships in a future spec.
16. `deactivateWorkspace` enqueues subscription cancellation; works
    independently of Stripe API success (idempotent reconciliation).
17. `restoreWorkspace` does NOT auto-reactivate the subscription.
18. Free workspaces work end-to-end without any Stripe customer or
    payment method.
19. EUR ex-VAT pricing displayed correctly; tagline matches
    "Start free. Upgrade when your event operations become
    serious."
20. Free plan card uses "Start free"; Pro uses "Upgrade to Pro";
    Scale uses "Upgrade to Scale"; Enterprise uses "Contact us".
    Card headline metrics show Free as 50 attendees / 1 active
    event / 1 workspace user, Pro as 750 attendees / 5 active
    events / 10 workspace users, and Scale as 5,000 attendees /
    Unlimited active events / Unlimited workspace users. The basic
    RBAC and basic activity-feed
    features are NOT presented as paid-only — they ship today on
    every plan including Free.
21. Limit-enforcement seams (entitlement service shell,
    `workspaceBillingUsage` query) exist but do not hard-block any
    create / publish mutation — that's 0022's responsibility.
22. New copy is localized under `billing.*` and `email.billing.*`.
23. Every MVP design file in
    [docs/designs/billing/README.md](../designs/billing/README.md)
    (Scope = MVP) is mapped to a documented UI state in §UI Notes
    and to an owning task. `plans-pricing.html` and
    `plans-pricing.mobile.html` are Reference / future-marketing
    only and are not part of MVP acceptance.
24. Billing settings page implements every MVP state: Loading,
    Free, Free limits-reaching, Active Pro yearly, Active Scale
    yearly, Past due, Over-limit display, Read-only viewer, Portal
    retry — nine states total.
25. Plans & Pricing page (authenticated, at
    `/$workspaceSlug/settings/billing/upgrade`) implements
    current-plan-aware behavior matching
    `plans-pricing.current-pro-yearly.html`. The page header reads
    `Plans & pricing` regardless of the internal route slug.
26. Change-plan modal implements all six target-path groups: Free → Pro,
    Free → Scale, Pro → Scale, Scale → Pro, paid → Free, and
    Pro / Scale → Enterprise. Each with the mutation and CTA copy
    locked in §Change-Plan Modal.
27. Free / no-Stripe state never renders an active
    "Open billing portal" action.
28. Read-only billing viewers cannot manage billing, change plan,
    or open the portal. Backend mutations reject regardless of UI
    state.
29. Paid-to-paid plan changes use `changeWorkspaceSubscriptionPlan`
    only — never `startWorkspaceCheckout`. Verified by integration
    test that `startWorkspaceCheckout` rejects with
    `BILLING_SUBSCRIPTION_ALREADY_EXISTS` when a paid subscription
    exists.
30. Paid → Free downgrades use `cancelWorkspaceSubscription` only —
    never Checkout, never a Stripe Portal redirect.
31. Pro → Scale upgrade copy matches its actual Stripe
    `proration_behavior`. Immediate charge requires
    `proration_behavior='always_invoice'`; otherwise UI copy says
    "Prorations are added to your next invoice".
32. Scale → Pro downgrade uses a Stripe Subscription Schedule (or
    explicitly documented scheduled-change mechanism) and persists
    `pending_plan_key`, `pending_interval`, `pending_effective_at`,
    `stripe_subscription_schedule_id` on `workspace_billing`.
    Plain `subscription.update` with `proration_behavior='none'`
    is not documented as a scheduled change.
33. Enterprise targets never invoke Checkout, the Customer Portal,
    or any GraphQL mutation. The CTA opens
    `mailto:sales@runsheet.events` (or the documented in-app contact
    route if repo conventions establish one).
34. Pending-webhook billing success state polls `workspaceBilling`
    every 2 seconds for up to 60 seconds before falling back to a
    manual refresh CTA.
35. Mobile variants for every state in §UI Notes are implemented
    per the corresponding `.mobile.html` design.
36. No references remain to deprecated legacy plan names,
    "five-plan catalog", or "admin-user pricing limit"
    (Admin user is a legacy glossary synonym only; new docs use
    "Workspace user" for the pricing metric).
37. 0020 displays usage and the over-limit UI but does **not**
    enforce resource limits. Enforcement remains 0022.
38. `billing_action_outbox` table exists and is drained by a worker
    for non-webhook, non-interactive, post-commit Stripe calls
    (workspace deactivation cancellation; background cleanup after
    scheduled changes). Interactive plan-change mutations call
    Stripe synchronously and do not use the outbox.

## Open Items

No product or implementation-open questions remain for 0020.

Production go-live still requires legal / finance sign-off on the
public cancellation and refund policy wording for TOS / help-center
copy. Implementation uses the neutral cancellation wording in this
spec and must not invent refund promises in UI or emails.

The pricing-page route decision is locked: dashboard-only at
`/$workspaceSlug/settings/billing/upgrade`. No public `/pricing` page
in MVP. A future marketing-site pricing page is separate scope
outside 0020.

## Future / out of scope (documented successors)

- **Stripe Connect for organizer payouts.** Future spec
  (`00NN-stripe-connect-organizer-payouts.md`, not generated). The
  organizer is normally the seller of record; use connected
  accounts (Express or Standard); application fees for Runsheet's
  cut. **Do not collect organizer revenue into Runsheet's own
  account and manually pay organizers later** — that is the
  anti-pattern. Keep entirely separate from this spec's
  Runsheet-own SaaS subscription billing.
- **One-off event passes (pay-per-event).** Optional future model:
  - Small event: €49 / event, up to 300 attendees
  - Mid event: €149 / event, up to 1,000 attendees
  - Large event: €399 / event, up to 5,000 attendees
  - Custom event: from €750 / event
  Not implemented unless product later supports one-off billing
  cleanly. Separate spec (`00NN-one-off-event-passes.md`).
- **Trials & coupons.** Deferred to a small successor spec
  (`0020a-trials-and-coupons.md`).
- **Per-seat metered pricing.** Workspace-user limit is static
  in MVP.
- **Public marketing pricing page.**
  `docs/designs/billing/plans-pricing.html` and
  `docs/designs/billing/plans-pricing.mobile.html` document the
  unauthenticated / no-current-plan visual state and are kept as
  reference / future-marketing only. A future public `/pricing`
  page is **not** part of MVP and is gated on a separate product
  decision; until that decision lands, the only pricing surface
  is the authenticated
  `/$workspaceSlug/settings/billing/upgrade` page.
- **Embedded Stripe Elements / Stripe.js.** MVP uses hosted
  Checkout and Customer Portal only. If embedded Elements or
  Stripe.js is later required, a future spec will:
  - Wire `STRIPE_PUBLISHABLE_KEY` to the dashboard build.
  - Add `js.stripe.com` to the CSP allowlist.
  - Add the embedded-flow UI states to §UI Notes.
- **Tax compliance beyond Stripe Tax.** Manual VAT initially.
- **Refunds API surface.** Stripe dashboard only.
- **Multi-currency.** EUR-only.
- **EU SCA / 3DS UI beyond hosted Stripe Checkout / Portal.**
  Stripe handles the hosted challenge flow.
- **Custom invoice branding** beyond Stripe defaults.

## Rollout/Migration Notes

- **Schema migration**: `workspace_billing` + backfill,
  `stripe_events`, and `billing_action_outbox` may ship as
  one generated migration or as tightly-sequenced migrations in the
  same PR.
- **Billing-summary snapshot migration**: adds nullable summary
  columns only. It performs no data DML and does not insert
  `billing_action_outbox` rows.
- **Billing-summary backfill**: run
  `pnpm --filter @runsheet/api billing:backfill-summary` after the
  migration deploys to enqueue `sync_billing_summary` through
  application code for workspaces with `stripe_customer_id IS NOT
  NULL`. The command is idempotent and safe to rerun.
- **Stripe products + prices** must be created in Stripe Dashboard
  (or via CLI) for test mode and live mode separately; price IDs
  recorded in env vars.
- **Resend or staff manually create the Enterprise CTA email
  template / inbox** before the Plans & Pricing page ships with
  the "Contact us" button.
- **CSP rollout** — production goes through report-only first, then
  enforce. Coordinated with 0018 OAuth's CSP enablement (whichever
  spec ships first owns the initial CSP plugin install).
- **Order of merges (suggested):**
  1. Docs amendments (workspaces.md billing section, activity.md
     billing types, glossary terms).
  2. Schema migrations + plan-config constant + entitlement service
     shell (no enforcement yet).
  3. `workspace_billing` GraphQL queries (read-only).
  4. Permission catalog update + seeded role assignment.
  5. Plans & Pricing page (cards rendered from `planCatalog`;
     CTAs wired after the modal task lands).
  6. Stripe SDK install + checkout-session mutation.
  7. Customer Portal mutation.
  8. Webhook route + handler for all listed events.
  9. Billing settings page (current plan + usage + action row).
  10. Invoice list (live Stripe fetch).
  11. Cancel / reactivate mutations + UI.
  12. Email templates (5 + 1 placeholder).
  13. `createWorkspace` extension to insert billing row.
  14. `deactivateWorkspace` extension to enqueue cancel.
  15. Backend tests; dashboard helper tests; manual QA with Stripe CLI.
- **No feature flag.** Stripe integration is binary — once webhooks
  are configured and prices exist, the feature is live for
  everyone.
- **Backwards compatibility.** Existing workspaces are inserted as
  Free; existing flows continue without billing checks. 0022 adds
  enforcement later.
- **i18n.** Add `billing.*` namespace and `email.billing.*` keys
  under `packages/i18n/src/locales/en/`.
- **Operational recovery.** Failed webhook rows remain retryable:
  operators may fix the cause, reset `processing_status='failed'`
  rows to `pending`, or use `stripe events resend <event_id>` in
  test/live mode. Exhausted `billing_action_outbox` rows are
  recovered by fixing the root cause, clearing `last_error_redacted`,
  resetting `attempts` / `next_retry_at`, and letting the worker
  retry, or by manually applying the action in Stripe and marking the
  exhausted row processed with an operator note in the incident log.
- **Rollback posture.** Before production billing traffic, the feature
  can be rolled back by reverting code and migrations. After any live
  Stripe customer or subscription is created, rollback is forward-only:
  preserve `workspace_billing`, `stripe_events`, and
  `billing_action_outbox` data, disable dashboard entry points if
  needed, keep webhooks processing, and ship a corrective migration /
  patch. Do not drop Stripe identifier columns or tables after live
  traffic without a finance-approved export and reconciliation plan.

Before event dashboards? **Commercially yes** — this is the
launch blocker for charging customers. Event-dashboard work can
proceed in parallel; 0022 plan enforcement follows after 0020
ships.

## Implementation Tasks

The task directory is
[docs/tasks/0020-billing-and-subscription-mvp/](../tasks/0020-billing-and-subscription-mvp/).
See the `README.md` there for ordered task files, the dependency
graph, and the suggested PR cadence.
