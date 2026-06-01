# 14. Dashboard Plans & Pricing page

## Goal

Build the **Plans & pricing page** at
`/$workspaceSlug/settings/billing/upgrade` (internal route slug
stays `upgrade`; the user-facing UI title reads `Plans & pricing`)
with three self-service plan cards (Free / Pro / Scale), a
monthly/yearly toggle, current-plan-aware self-service CTAs, a
compact Enterprise contact block, and a curated key-limit
comparison.

**There is no public `/pricing` page in MVP.** The pricing surface
is dashboard-only and authenticated. A future marketing-driven
public pricing page is out of scope here and would ship as a
separate marketing-site project.

## Design references

- `docs/designs/billing/plans-pricing.current-pro-yearly.html` —
  canonical desktop (authenticated, current Pro yearly).
- `docs/designs/billing/plans-pricing.current-pro-yearly.mobile.html` —
  canonical mobile.
- `docs/designs/billing/plans-pricing.html` and
  `plans-pricing.mobile.html` — **Reference / future-marketing
  only**, not implemented in this task.

See [spec §Design References](../../specs/0020-billing-and-subscription-mvp.md#design-references)
and [docs/designs/billing/README.md](../../designs/billing/README.md).

## Dependencies

- Task 13 (GraphQL hooks). Hooks must expose
  `startWorkspaceCheckout`, `changeWorkspaceSubscriptionPlan`,
  `cancelWorkspaceSubscription`, and the `workspaceBilling` /
  `planCatalog` queries.
- Task 22 (`changeWorkspaceSubscriptionPlan` backend) for the
  Pro ↔ Scale CTAs to function.

## Scope

### Route

Add `apps/dashboard/src/routes/_app/$workspaceSlug/settings/billing/upgrade.tsx`
(or the equivalent TanStack Router file). Gated by
`workspace.billing.change_plan` (per task 04). Lesser-permission
users are redirected to `/$workspaceSlug/settings/billing`
view-only.

### Page structure

Per spec §UI Notes → Plans & Pricing Page:

- Page header reads `Plans & pricing` (i18n key
  `billing.nav.plansAndPricing`).
- Hero tagline: "Start free. Upgrade when your event operations
  become serious." (i18n key `billing.upgrade.tagline`).
- Monthly / Yearly toggle (default: Yearly, which shows the
  yearly-per-month price plus "Save with yearly" hint).
- Three self-service plan cards — Free / Pro / Scale — rendered
  horizontally on desktop, stacked on mobile. Pro is highlighted as
  "Most popular". Enterprise renders only as a compact contact
  block, not as a normal pricing card.
- Each card:
  - Plan name.
  - Price (large; toggled interval's price; "/month" suffix).
  - "Billed annually" or "Billed monthly" subtext for paid plans;
    Free uses "Free forever · no card required" and does not show
    billing-interval copy.
  - Main visible limits: **attendees per event** (primary),
    **active events** (secondary), **workspace users**
    (Free: 50 / 1 / 1; Pro: 750 / 5 / 10; Scale: 5,000 /
    Unlimited / Unlimited).
  - Practical bullets (4–6 items per plan) use billing limits,
    branding, and support copy rather than the internal feature
    catalog. Do not list check-in, QR code, CSV, or other product
    capabilities until they are implemented.
  - CTA decided by §Current-plan-aware CTA matrix below.
- "Compare key limits" table below the cards. It is a curated
  comparison of key limits and implemented plan differences, not an
  automatic rendering of `PLAN_CATALOG.features`.
- Do not render "All plans include" copy for check-in, QR code, CSV,
  or other functionality that is not implemented. Comparison sections
  are Limits, Branding, and Support; columns are Free / Pro / Scale
  only.

### Current-plan-aware CTA matrix

For each card × current plan, the CTA copy and target action are:

| Card | Current = Free | Current = Pro | Current = Scale | Current = Enterprise |
| --- | --- | --- | --- | --- |
| Free | disabled badge `Current plan` | CTA `Schedule downgrade` → opens **change-plan modal** (task 20) targeting Free → `cancelWorkspaceSubscription` | CTA `Schedule downgrade` → opens change-plan modal targeting Free | disabled badge `Current plan` only after Enterprise opt-out (rare in MVP); otherwise hidden |
| Pro | CTA `Upgrade to Pro` → opens change-plan modal targeting Pro → `startWorkspaceCheckout` | disabled badge `Current plan` | CTA `Confirm downgrade` → opens change-plan modal targeting Pro → `changeWorkspaceSubscriptionPlan` (scheduled downgrade) | n/a (Enterprise → Pro is sales-led) |
| Scale | CTA `Upgrade to Scale` → opens change-plan modal targeting Scale → `startWorkspaceCheckout` | CTA `Confirm upgrade` → opens change-plan modal targeting Scale → `changeWorkspaceSubscriptionPlan` | disabled badge `Current plan` | n/a |
| Enterprise contact block | Link `Contact us` → mailto / contact route | Link `Contact us` → mailto / contact route | Link `Contact us` → mailto / contact route | disabled badge `Current plan` only if externally assigned |

The page does **not** invoke mutations directly. Free / Pro / Scale
CTAs open the change-plan modal owned by task 20, which renders the
appropriate confirmation copy and runs the mutation. Enterprise
contact links never open the change-plan modal and never call
Checkout, Portal, or subscription-update mutations.

### Card composition

- Plan cards use a shared `<PlanCard>` component composed from
  the existing UI primitives (`Card`, `Button`, `Badge`).
- The monthly/yearly toggle uses the existing `Switch` primitive.
- The comparison table uses the existing `Table` primitive with
  curated UI config data such as `BILLING_COMPARISON_SECTIONS`.
  Do not map over `PLAN_CATALOG.features`.

### Loading / error / empty

- Skeleton card grid while plan catalog loads (3 self-service
  skeletons plus the compact Enterprise contact block if needed).
- Error: page-level alert with retry.
- Empty: not applicable (catalog is always non-empty).
- See spec §Loading State for skeleton rules.

### Mobile

- Cards stack vertically; CTAs full-width.
- Comparison table renders as plan-by-plan accordion on mobile.
- Per spec §Mobile Variants: minimum 44pt touch targets.

## Non-scope

- Public `/pricing` page (explicitly out of scope for MVP).
- Billing settings page (task 15).
- The change-plan modal itself (task 20); this page only opens it.
- The success / pending-webhook return page (task 21).
- Stripe redirect wiring (task 16).
- Marketing / SEO meta tags.

## Implementation Notes

- Prices come from `planCatalog` as cents + currency; format
  display-side using `Intl.NumberFormat`.
- The yearly hint is generic copy: "Save with yearly". Do not show
  a fixed percentage because savings can differ by plan.
- The CTA decision logic is implemented as a pure helper at
  `plan-card-cta-state.ts` so task 18 can unit-test the matrix
  exhaustively.
- For Enterprise CTA: default `mailto:sales@runsheet.events`.
  Before locking the target, grep for an existing in-app contact
  route in repo conventions (`rg "contact|sales" apps/dashboard/src/routes`);
  if one exists, swap the mailto for the route.
- The page is authenticated, so anonymous users never reach it
  (no register-then-checkout flow in MVP).

## Likely Files / Modules

- `apps/dashboard/src/routes/_app/$workspaceSlug/settings/billing/upgrade.tsx` (new)
- `apps/dashboard/src/modules/workspaces/billing/components/plans-pricing-page.tsx` (new)
- `apps/dashboard/src/modules/workspaces/billing/components/plan-card.tsx` (new)
- `apps/dashboard/src/modules/workspaces/billing/components/billing-interval-toggle.tsx` (new)
- `apps/dashboard/src/modules/workspaces/billing/components/feature-comparison-table.tsx` (new)
- `apps/dashboard/src/modules/workspaces/billing/lib/billing-pricing-config.ts` (new — curated public pricing copy)
- `apps/dashboard/src/modules/workspaces/billing/lib/format-plan-price.ts` (new)
- `apps/dashboard/src/modules/workspaces/billing/lib/calculate-savings-percentage.ts` (new)
- `apps/dashboard/src/modules/workspaces/billing/lib/plan-card-cta-state.ts` (new — pure helper used by the matrix above)

## Acceptance Criteria

- `/$workspaceSlug/settings/billing/upgrade` route renders for
  users with `workspace.billing.change_plan`; redirects others.
- Page header reads `Plans & pricing`.
- Three self-service cards (Free, Pro, Scale) present with correct
  prices, locked limits, practical bullets, and CTAs.
- Enterprise appears only as a compact contact block/link and is
  not selectable in the change-plan dialog.
- Monthly / yearly toggle switches displayed prices and "billed
  annually/monthly" subtext.
- Current-plan-aware CTA matrix renders the right CTA copy for
  each card × current plan combination, per the table above.
- Every active self-service CTA opens the change-plan modal (task
  20); the page itself never invokes a Stripe Checkout, portal, or
  plan-change mutation directly.
- Enterprise CTA opens the configured mailto / contact URL and never
  opens an Enterprise modal target.
- Current-plan card shows a "Current plan" badge with a disabled
  CTA.
- Comparison table renders only Limits, Branding, and Support using
  the curated comparison config. It includes `Partner orders per
  event` with Free `3`, Pro `25`, and Scale `Unlimited`, and contains
  no order-workflow row, no extra order row, and no roadmap feature rows.
- Tagline matches "Start free. Upgrade when your event operations
  become serious."
- Mobile layout matches
  `docs/designs/billing/plans-pricing.current-pro-yearly.mobile.html`
  (cards stack; table accordion; ≥ 44pt touch targets).
- No `/pricing` public route is created.

## Test Expectations

- Pure-helper Vitest tests:
  - Price formatting helper.
  - Savings percentage calculation.
  - Plan-card CTA state decision (every combination in the matrix
    table above).
- Manual: visual verification against
  `plans-pricing.current-pro-yearly.html` and the mobile variant
  during task 24 design QA.

## Permission / Security Notes

- Route gated by `workspace.billing.change_plan`.
- CTAs respect frontend permission hints; backend remains
  authoritative. Read-only billing viewers (per spec §Read-Only
  State) are redirected to the view-only billing settings page.

## Activity Logging Notes

- N/A. Mutations called via the modal write activity rows; this
  page does not.

## Handoff Notes

- Task 15 (billing settings page) wires its `Upgrade plan` button
  to navigate to this route.
- Task 20 owns the change-plan modal that this page opens.
- Task 17 owns i18n keys (`billing.upgrade.*`, `billing.nav.*`,
  `billing.actions.*`).
- Task 18 covers pure-helper tests.
- Task 24 includes design QA against the matching `.html` files.
