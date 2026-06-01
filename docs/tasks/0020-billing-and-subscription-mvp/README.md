# 0020 Billing & Subscription MVP Tasks

## Spec

[docs/specs/0020-billing-and-subscription-mvp.md](../../specs/0020-billing-and-subscription-mvp.md)
— Status: **shipped**.

> Audit (2026-05-21): all 25 tasks landed in `main` — schema/migration,
> plan catalog, billing permissions and reads, Stripe SDK + Checkout,
> Customer Portal, webhook route + handler set, cancel/reactivate,
> change-plan mutation, billing emails, workspace lifecycle wiring,
> CSP allowlist, billing-action outbox worker, billing-summary
> snapshot, dashboard billing settings + plans/upgrade pages, change-
> plan modal, success-pending polling, i18n, and tests. Production
> cutover still depends on Stripe live-mode keys. Status column below
> has been bulk-updated from `todo` to `shipped`.

This task directory covers the locked Stripe-Billing-backed
subscription model. Limit enforcement is implemented in the
companion task directory at
[docs/tasks/0022-plan-limits-and-enforcement/](../0022-plan-limits-and-enforcement/);
0020 reserves the seams but does NOT hard-block resource creation.

## Boundary with 0022

- **0020** owns: plan catalog (Free / Pro / Scale / Enterprise),
  `workspace_billing` data model (including pending-change fields
  and the `billing_action_outbox` table), Stripe Customer /
  Subscription / Subscription Schedule / Checkout / Portal /
  Webhook integration, billing settings page, Plans & pricing
  page (`/$workspaceSlug/settings/billing/upgrade`), change-plan
  modal, billing-success return page, billing permissions, billing
  emails, hybrid activity logging, workspace lifecycle interaction
  (deactivation enqueues cancel via the outbox). **No public
  `/pricing` page in MVP** — pricing surface is dashboard-only.
- **0022** owns: the central entitlements service that hard-blocks
  resource creation, the soft-block for attendee import overrun,
  the `over_limit` flag computation, and enforcement-adjacent
  frontend upgrade prompts on create / publish / import surfaces.
  0020 still owns display-only usage and over-limit UI inside billing
  settings.

Until 0022 ships, `workspace_billing.over_limit` is always `false`.
0020 may display usage and over-limit UI from live
`workspaceBillingUsage` counts, but it must not persist the
`over_limit` flag or hard-block resource creation. Do not implement
any enforcement in 0020 tasks.

## Out of Scope

- **Stripe Connect** for organizer-to-attendee payouts. Future
  separate spec (`00NN-stripe-connect-organizer-payouts.md`).
- **One-off event passes** (pay-per-event). Future separate spec.
- **Trials & coupons.** Deferred to a small successor spec
  (`0020a-trials-and-coupons.md`).
- **Per-seat metered billing.**
- **Tax compliance beyond Stripe Tax.**
- **Refunds API surface.** Stripe dashboard only.
- **Multi-currency.** EUR-only.
- **Limit enforcement.** Owned by 0022.

## Task Order

| # | Task file | Purpose | Dependencies | Status |
|---|-----------|---------|--------------|--------|
| 01 | [01-docs-amendments.md](01-docs-amendments.md) | Amend `docs/domains/workspaces.md`, `docs/domains/activity.md`, `docs/product/glossary.md`, `docs/dev/operating-manual.md` | spec approved | shipped |
| 02 | [02-backend-schema-migration.md](02-backend-schema-migration.md) | Create `workspace_billing`, `stripe_events`, and `billing_action_outbox` tables + free-row backfill | 01 | shipped |
| 03 | [03-backend-plan-catalog-and-shell.md](03-backend-plan-catalog-and-shell.md) | Plan-config constant (`PLAN_CATALOG`) + entitlement-service shell (read-only, no enforcement) | 02 | shipped |
| 04 | [04-backend-permissions-and-graphql-reads.md](04-backend-permissions-and-graphql-reads.md) | Five new billing permission keys + seeded role assignments; `workspaceBilling`, `workspaceBillingUsage`, `planCatalog` queries | 03 | shipped |
| 05 | [05-backend-stripe-sdk-and-checkout.md](05-backend-stripe-sdk-and-checkout.md) | Install Stripe server SDK; env vars; customer creation; `startWorkspaceCheckout` mutation | 04 | shipped |
| 06 | [06-backend-stripe-customer-portal.md](06-backend-stripe-customer-portal.md) | `openWorkspaceBillingPortal` mutation + live `workspaceBillingInvoices` GraphQL query | 05 | shipped |
| 07 | [07-backend-stripe-webhook-route.md](07-backend-stripe-webhook-route.md) | `/webhooks/stripe` REST route + raw-body signature verification + idempotency (SDK timestamp tolerance only; no extra event-age cutoff) + seven per-event handlers | 05 | shipped |
| 08 | [08-backend-cancel-reactivate.md](08-backend-cancel-reactivate.md) | `cancelWorkspaceSubscription` and `reactivateWorkspaceSubscription` mutations + activity rows | 07 | shipped |
| 09 | [09-backend-billing-emails.md](09-backend-billing-emails.md) | Register five new email templates + the trial-ending placeholder; wire from webhooks / cancel-reactivate flows (mandatory `payment_failed`; configurable rest per 0019). Payment-failed CTA links to authenticated billing page, not a pre-generated Portal URL. | 07, 08, 0010, 0019 | shipped |
| 10 | [10-backend-workspace-lifecycle-wiring.md](10-backend-workspace-lifecycle-wiring.md) | Extend `createWorkspace` to insert billing row; extend `deactivateWorkspace` to write a `billing_action_outbox` row (cancel-at-period-end); `restoreWorkspace` does NOT auto-reactivate | 02, 05, 23 | shipped |
| 11 | [11-backend-csp-stripe-allowlist.md](11-backend-csp-stripe-allowlist.md) | Enable CSP plugin in `apps/api/src/app/build-app.ts`. **MVP does not require `js.stripe.com`** — Checkout and Customer Portal are top-level navigations. Document `js.stripe.com` as future-only (added by a future embedded-Stripe spec). Coordinated with 0018. | 05 | shipped |
| 12 | [12-backend-tests-and-stripe-cli.md](12-backend-tests-and-stripe-cli.md) | Backend integration tests for mutations + webhook handlers + activity; Stripe CLI documentation for local dev | 05–10, 22, 23 | shipped |
| 13 | [13-dashboard-graphql-and-hooks.md](13-dashboard-graphql-and-hooks.md) | gql.tada documents + hooks for billing queries and mutations (incl. `changeWorkspaceSubscriptionPlan`) | 04, 05, 06, 08, 22 | shipped |
| 14 | [14-dashboard-in-app-upgrade-page.md](14-dashboard-in-app-upgrade-page.md) | **Plans & pricing page** at `/$workspaceSlug/settings/billing/upgrade` (route slug stays `upgrade`; page header reads `Plans & pricing`; auth-gated by `workspace.billing.change_plan`) with Free / Pro / Scale cards + Enterprise contact + monthly/yearly toggle + current-plan-aware CTA matrix + comparison table. **No public `/pricing` page in MVP.** | 13, 22 | shipped |
| 15 | [15-dashboard-billing-settings-page.md](15-dashboard-billing-settings-page.md) | `/$workspaceSlug/settings/billing` page: current plan card, usage panel, action row, invoice list. Implements all **nine** UI states (Loading / Free / Free limits-reaching / Active Pro / Active Scale / Past due / Over-limit display / Read-only viewer / Portal retry). Change-plan modal is owned by task 20; this task only wires its CTAs. | 13, 14, 20, 21 | shipped |
| 16 | [16-dashboard-stripe-redirect-wiring.md](16-dashboard-stripe-redirect-wiring.md) | Dashboard Stripe redirect wiring (Checkout + Customer Portal top-level navigations; `?checkout=success` / `?checkout=cancelled` return handling). **No Stripe Elements in MVP; no `STRIPE_PUBLISHABLE_KEY`; no `js.stripe.com` CSP entry.** | 11, 13, 15 | shipped |
| 17 | [17-dashboard-i18n-and-accessibility.md](17-dashboard-i18n-and-accessibility.md) | Full `billing.*` + `email.billing.*` key catalog from spec §Copy & i18n Keys; a11y annotations for status badges, banners, modals, polling, and skeletons | 14, 15, 20, 21 | shipped |
| 18 | [18-dashboard-tests.md](18-dashboard-tests.md) | Pure-helper Vitest tests: plan-card CTA picker, pricing toggle, status-to-banner mapper, usage progress percentage, downgrade-overrun predicate, permission-state helpers, pending-webhook polling state machine | 13, 14, 15, 16, 20, 21 | shipped |
| 19 | [19-manual-qa-with-stripe-test-mode.md](19-manual-qa-with-stripe-test-mode.md) | End-to-end manual QA in Stripe test mode against spec acceptance criteria | 12, 14, 15, 17, 18, 20, 21, 22, 23, 24 | shipped |
| 20 | [20-dashboard-change-plan-modal.md](20-dashboard-change-plan-modal.md) | Change-plan modal (desktop) / full-screen sheet (mobile) covering Free → Pro, Free → Scale, Pro → Scale, Scale → Pro, paid → Free, and Enterprise contact. Mobile variants per `.mobile.html`. | 13, 14, 22 | shipped |
| 21 | [21-dashboard-billing-success-and-pending-webhook.md](21-dashboard-billing-success-and-pending-webhook.md) | Billing success return page at `?checkout=success` with confirmed and pending-webhook variants; 2s × 30 poll; manual-refresh fallback. | 13 | shipped |
| 22 | [22-backend-change-plan-mutation.md](22-backend-change-plan-mutation.md) | Implement `changeWorkspaceSubscriptionPlan`. Pro → Scale uses `subscriptions.update` with `proration_behavior='always_invoice'`. Scale → Pro uses a Stripe Subscription Schedule; persists `pending_*` + `stripe_subscription_schedule_id`. | 05, 08 | shipped |
| 23 | [23-backend-billing-action-outbox.md](23-backend-billing-action-outbox.md) | `billing_action_outbox` worker for non-webhook, non-interactive, post-commit Stripe calls (deactivation cancel; scheduled cleanup). | 02, 05 | shipped |
| 24 | [24-design-qa-checklist.md](24-design-qa-checklist.md) | Final design QA: one row per MVP `.html` design file; reviewer initials each row before merge. | 14, 15, 20, 21 | shipped |
| 25 | [25-backend-billing-summary-snapshot.md](25-backend-billing-summary-snapshot.md) | Persist safe billing-summary snapshot fields for Billed to, Payment method, and Payment retry; refresh via webhooks + `sync_billing_summary` outbox. | 02, 05, 07, 13, 15, 23 | shipped |

## Dependency Graph

```
01 docs amendments
   └── 02 schema migration
         └── 03 plan catalog + entitlement shell
               └── 04 permissions + GraphQL reads
                     └── 05 Stripe SDK + checkout
                           ├── 06 Stripe Customer Portal
                           ├── 07 Stripe webhook route
                           │     └── 08 cancel/reactivate
                           │           ├── 09 billing emails
                           │           └── 22 changeWorkspaceSubscriptionPlan
                           ├── 23 billing_action_outbox worker
                           │     └── 10 workspace lifecycle wiring
                           ├── 11 CSP + Stripe allowlist
                           └── 12 backend tests + Stripe CLI

13 dashboard graphql/hooks (depends on 04, 05, 06, 08, 22)
   ├── 14 Plans & pricing page (also depends on 22)
   │     └── 20 change-plan modal (also depends on 22)
   ├── 21 billing success + pending webhook
   └── 15 billing settings page (depends on 14, 20, 21)
         ├── 16 Stripe redirect wiring
         ├── 17 i18n + a11y
         ├── 18 dashboard tests
         └── 24 design QA checklist (depends on 14, 15, 20, 21)
             └── 19 manual QA (depends on 12, 14, 15, 17, 18, 20, 21, 22, 23, 24)
```

## Suggested Implementation Sequence

1. Land **01** standalone (docs amendments, no code).
2. Land **02 + 03** as one backend schema + plan-config PR. Include
   the `billing_action_outbox` table and `workspace_billing`
   pending-change columns introduced by tasks 23 and 22.
3. Land **04** as a permissions + read-only GraphQL PR.
4. Land **05 + 06 + 11** as the Stripe-SDK + Checkout + Portal + CSP
   PR.
5. Land **07 + 08 + 22 + 09 + 23 + 10** as the webhook + plan-change
   + outbox + lifecycle wiring PR (split per reviewer preference;
   22 depends on 08, and 10 depends on 23).
6. Land **12** as the backend test PR alongside 05–10 / 22 / 23
   work.
7. Land **25** after the core Stripe webhook/outbox wiring and before
   final billing-settings acceptance so the billing page reads a
   persisted summary instead of live Stripe.
8. Land **13** before any UI PR (dashboard GraphQL setup;
   `changeWorkspaceSubscriptionPlan` hook included).
9. Land **14 + 20 + 21 + 15 + 16** in one or two dashboard UI PRs.
   If split, land the plan picker (14), modal (20), and success
   return state (21) before the billing settings page (15) reaches
   final acceptance, because 15 wires those surfaces.
10. Land **17 + 18** alongside the dashboard work.
11. Land **24** as the design QA checklist before final merge.
12. Run **19** in Stripe test mode before merging to main.

Total: ~25 tasks. PR cadence: 7–9 PRs depending on grouping.

## Acceptance Criteria Ownership Matrix

Each spec acceptance criterion has at least one owning task. When an
implementation PR claims a task complete, it must cover the acceptance
criteria listed for that task or explicitly note a blocker.

| Spec AC | Owning task(s) |
| --- | --- |
| 1 | 03 |
| 2 | 02, 23 |
| 3 | 10 |
| 4 | 04, 05, 06, 08, 22 |
| 5 | 07 |
| 6 | 07, 12 |
| 7 | 01, 04 |
| 8 | 14 |
| 9 | 06, 13, 15 |
| 10 | 05, 16, 21 |
| 11 | 06, 16 |
| 12 | 08 |
| 13 | 09 |
| 14 | 07, 08, 22 |
| 15 | 11, 16 |
| 16 | 10, 23 |
| 17 | 10 |
| 18 | 05, 06, 15 |
| 19 | 14, 17 |
| 20 | 14, 17 |
| 21 | 03, 04, 15 |
| 22 | 17 |
| 23 | 14, 15, 20, 21, 24 |
| 24 | 15, 24 |
| 25 | 14 |
| 26 | 20, 22 |
| 27 | 15, 16 |
| 28 | 04, 13, 15, 20 |
| 29 | 05, 22 |
| 30 | 08, 20 |
| 31 | 20, 22 |
| 32 | 22 |
| 33 | 14, 20 |
| 34 | 21 |
| 35 | 14, 15, 20, 21, 24 |
| 36 | 01, 03, 14, 17, 24 |
| 37 | 03, 04, 15, 20 |
| 38 | 02, 10, 23 |
| Billing-summary snapshot | 15, 25 |

## Design File Ownership Matrix

Every MVP design file under `docs/designs/billing/` has an
implementation owner and a final QA owner. Reference-only future
marketing files are intentionally not implemented in 0020.

| Design file(s) | Owning task(s) |
| --- | --- |
| `billing-success.html`, `billing-success.mobile.html` | 21, 24 |
| `billing-success.pending-webhook.html` | 21, 24 |
| `change-plan.free-to-pro.html` | 20, 24 |
| `change-plan.pro-to-scale.html`, `change-plan.pro-to-scale.mobile.html` | 20, 24 |
| `change-plan.pro-to-free.html`, `change-plan.pro-to-free.mobile.html` | 20, 24 |
| `change-plan.pro-to-enterprise.html` | 20, 24 |
| `current-plan.loading.html` | 15, 24 |
| `current-plan.free.mobile.html` | 15, 24 |
| `current-plan.free.limits-reaching.html` | 15, 24 |
| `current-plan.pro-yearly.html`, `current-plan.pro-yearly.mobile.html` | 15, 24 |
| `current-plan.scale-yearly.html`, `current-plan.scale-yearly.mobile.html` | 15, 24 |
| `current-plan.pro.overdue.html` | 15, 24 |
| `current-plan.pro.overlimit.html` | 15, 24 |
| `current-plan.readonly.html` | 15, 24 |
| `current-plan.stripe-portal-retry-open.html` | 15, 16, 24 |
| `plans-pricing.current-pro-yearly.html`, `plans-pricing.current-pro-yearly.mobile.html` | 14, 24 |
| `plans-pricing.html`, `plans-pricing.mobile.html` | Reference / future-marketing only; no 0020 implementation task |

## Cross-Spec Dependencies

- **Depends on 0001** for workspace memberships, role rows, the
  Owner system role, and the `requireWorkspacePermission` plumbing.
- **Depends on 0010** for the transactional-email outbox. Billing
  emails ride the existing pipeline; mandatory classification per
  0019 catalog.
- **Depends on 0019** for the email-preference catalog. The
  mandatory-vs-configurable classification of billing emails is
  authoritative in 0019.
- **Coordinates with 0021** for the CSRF-exempt path list (the
  Stripe webhook route is on the exempt list).
- **Coordinates with 0018** for CSP enablement (whichever ships
  first owns the initial CSP plugin install; the other adds its
  origin to the allowlist).
- **Amends 0015** §Deferred Future Work — deactivation now enqueues
  Stripe subscription cancellation; restore does NOT auto-reactivate.
- **Successor:** 0022 plan-limits-and-enforcement uses the
  `PLAN_CATALOG` + `workspace_billing.over_limit` reserved by this
  spec.

## Completion Checklist

- [ ] Docs amendments merged: workspaces.md billing section updated,
  activity.md billing types added, glossary terms added, operating
  manual billing module section added.
- [ ] `workspace_billing`, `stripe_events`, and
  `billing_action_outbox` tables exist with documented schema,
  indexes, and free-row backfill. `workspace_billing` includes
  the pending-change columns (`pending_plan_key`,
  `pending_interval`, `pending_effective_at`,
  `stripe_subscription_schedule_id`).
- [ ] `PLAN_CATALOG` constant exists with four plans, exact prices,
  limits, and feature flags per spec.
- [ ] Entitlement service shell exists with the documented helper
  signatures but only the read-only helpers wired (no enforcement
  yet).
- [ ] Five new permission keys in the catalog with documented
  seeded role assignments.
- [ ] Four GraphQL queries (`workspaceBilling`,
  `workspaceBillingUsage`, `workspaceBillingInvoices`,
  `planCatalog`) + five mutations (`startWorkspaceCheckout`,
  `changeWorkspaceSubscriptionPlan`,
  `openWorkspaceBillingPortal`, `cancelWorkspaceSubscription`,
  `reactivateWorkspaceSubscription`) exposed with proper
  permission checks.
- [ ] `/webhooks/stripe` REST route is on the CSRF-exempt list,
  verifies signatures on raw body via the Stripe SDK (its default
  5-minute timestamp tolerance is the only age-based cutoff), and
  is idempotent via the UNIQUE event-id constraint with the
  documented ON CONFLICT semantics (processed → 200; failed →
  reset to pending and retry; pending → 5xx so Stripe retries).
- [ ] All seven listed webhook events have working handlers with the
  documented side effects, including clearing `pending_*` fields
  on schedule-released `customer.subscription.updated`.
- [ ] CSP enabled. `js.stripe.com` is **not** in the MVP CSP
  allowlist (added only by a future embedded-Stripe spec).
- [ ] Stripe Customer creation works lazily on first checkout.
- [ ] Stripe Checkout flow works for PRO / SCALE upgrades from
  Free; FREE and ENTERPRISE rejected;
  `BILLING_SUBSCRIPTION_ALREADY_EXISTS` returned when a paid
  subscription already exists.
- [ ] `changeWorkspaceSubscriptionPlan` handles Pro → Scale
  (immediate upgrade via `proration_behavior='always_invoice'`)
  and Scale → Pro (scheduled downgrade via Stripe Subscription
  Schedule with `pending_*` fields populated). Never creates a
  second Checkout session.
- [ ] Stripe Customer Portal opens for users with
  `workspace.billing.open_portal`; portal-retry inline alert
  renders on failure.
- [ ] `cancelWorkspaceSubscription` and
  `reactivateWorkspaceSubscription` work as documented; paid → Free
  downgrade CTA copy is `Schedule downgrade` (never Checkout,
  never Portal redirect).
- [ ] `createWorkspace` inserts a `free` billing row.
- [ ] `deactivateWorkspace` writes a `billing_action_outbox` row
  (`cancel_subscription_at_period_end`) in the same transaction;
  the outbox worker processes the action post-commit. Stripe
  unreachability does not roll back deactivation.
- [ ] `billing_action_outbox` is drained by a worker for
  non-webhook, non-interactive, post-commit Stripe calls only.
  Interactive plan-change mutations are synchronous and do not
  use the outbox.
- [ ] `restoreWorkspace` does NOT auto-reactivate the subscription.
- [ ] Plans & Pricing page renders the four plans with monthly /
  yearly toggle and the comparison table; tagline matches
  "Start free. Upgrade when your event operations become
  serious." UI title is `Plans & pricing`. Page is authenticated
  only; **no public `/pricing` page in MVP.**
- [ ] Billing settings page renders all **nine** UI states
  (Loading / Free / Free limits-reaching / Active Pro / Active
  Scale / Past due / Over-limit display / Read-only viewer /
  Portal retry); each verified against its design file.
- [ ] Change-plan modal covers Free → Pro, Free → Scale, Pro →
  Scale, Scale → Pro, paid → Free, and Enterprise contact; mobile
  variants implemented as full-screen sheets.
- [ ] Billing success page renders confirmed and pending-webhook
  states; polls `workspaceBilling` every 2 seconds for up to 60
  seconds; manual refresh fallback at timeout.
- [ ] Design QA checklist (task 24) completed; every MVP `.html`
  design file initialled by a reviewer.
- [ ] Five new email templates registered with documented criticality;
  `payment_failed` is mandatory; rest are configurable per 0019.
- [ ] Hybrid activity logging: lifecycle events to `activity_log`;
  payment events to structured logs only; no Stripe IDs in activity
  metadata.
- [ ] EUR ex-VAT pricing displayed correctly.
- [ ] All backend integration tests pass; pure-helper dashboard
  tests pass.
- [ ] Manual QA pass in Stripe test mode against spec acceptance
  criteria is logged.
- [ ] No enforcement code: no mutation in 0020's task scope hard-
  blocks resource creation. Verified by reviewing the diff vs the
  spec's §Boundary with 0022.
