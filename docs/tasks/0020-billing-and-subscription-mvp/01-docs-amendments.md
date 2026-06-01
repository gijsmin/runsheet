# 01. Docs amendments

## Goal

Amend `docs/domains/workspaces.md`, `docs/domains/activity.md`,
`docs/domains/users-roles-and-permissions.md`, `docs/product/glossary.md`,
and `docs/dev/operating-manual.md` to reflect that billing is no
longer "future" — it is implemented by spec 0020.

This task is docs-only. No code changes.

## Dependencies

- [0020 spec](../../specs/0020-billing-and-subscription-mvp.md)
  approved.

## Scope

- **`docs/domains/workspaces.md` §Billing Restrictions**: replace
  the "Billing is not part of MVP" paragraph with a cross-reference
  to 0020. Document that workspaces now carry billing state, that
	  certain workspace actions may now be billing-gated (specifically,
	  the limit-enforcement behaviors locked by 0022), and that
	  deactivation enqueues a cancel-at-period-end Stripe subscription
	  action via `billing_action_outbox` per 0020.
- **`docs/domains/workspaces.md` "Optional future fields"**: move
  `billing_customer_id` and `subscription_status` out of "future"
  and into a new "Implemented in 0020" subsection (or remove them
  from future entirely, with a forward reference).
- **`docs/domains/workspaces.md` §Permissions**: replace the
  `workspace.manage_billing (future)` placeholder line with the
  five concrete keys from 0020 (`workspace.billing.view`,
  `workspace.billing.manage`, `workspace.billing.change_plan`,
  `workspace.billing.open_portal`, `workspace.billing.view_invoices`)
  and their seeded role assignments.
- **`docs/domains/activity.md` §Workspace Activity**: add the four
	  new canonical activity types from 0020 (`billing.subscription_started`,
	  `billing.subscription_canceled`, `billing.subscription_reactivated`,
	  `billing.plan_changed`) with their metadata shapes, including
	  `billing.plan_changed` metadata
	  `{ from_plan_key, to_plan_key, from_interval, to_interval, effective_at }`.
	  Explicitly
  note that sensitive payment events (`invoice.payment_succeeded`,
  `invoice.payment_failed`, etc.) are structured-log only and do NOT
  appear in the activity catalog.
- **`docs/domains/users-roles-and-permissions.md`**: remove the
  `workspace.manage_billing (future)` line. Add the five new billing
  permission keys to the suggested permission list (matching the
  workspaces.md update).
- **`docs/product/glossary.md`**: add the locked billing terminology:
  - **Active event**, **Attendee**, **Guestlist**, **Order
    workflow**, **Partner order**, **Workspace / account** (some
    of these may already exist; reconcile rather than duplicate).
  - **Billing & plan** — settings section at
    `/$workspaceSlug/settings/billing` covering current plan,
    usage, payment status, and billing actions.
  - **Plans & pricing** — page within billing settings at
    `/$workspaceSlug/settings/billing/upgrade` (internal route
    slug `upgrade`); the user-facing UI title is `Plans & pricing`.
  - **Workspace user (pricing term)** — any user who holds an
    active workspace membership in any role. Used as a pricing /
    limit metric. Census formula:
    `count(workspace_memberships WHERE status = 'active')`.
  - **Admin user (pricing term)** — **legacy synonym only** for
    "Workspace user (pricing term)" used in older 0022 doc
    references. Do not introduce in new docs.
- **`docs/dev/operating-manual.md`**: add a "Billing module" section
  under §6 or §8 documenting:
  - The Stripe SDK is server-side only.
  - The `/webhooks/stripe` REST route is one of the few sanctioned
    REST exceptions to the GraphQL-by-default rule.
  - The CSRF-exempt list (owned by 0021) includes `/webhooks/stripe`.
  - The activity-logging boundary: lifecycle to `activity_log`,
    payment to structured logs only.
- **Spec back-references**: 0015's §Deferred Future Work gains a
  note that the billing-deactivation interaction is now implemented
  by 0020.

## Non-scope

- Any code changes (this task is docs-only).
- Changes to specs 0001, 0009, 0011 — those reference billing only
  in passing and need no update.
- Translation files (`packages/i18n/src/locales/en/`).
- The Plans & Pricing page or any other UI surface.

## Implementation Notes

- Each amended doc gets a small "Cross-reference" line near the
  changed section pointing at
  `[docs/specs/0020-billing-and-subscription-mvp.md](../specs/0020-billing-and-subscription-mvp.md)`.
- For activity types: the activity domain doc is the canonical
  source. The 0020 spec describes the activity types but does not
  invent new ones; this task amends activity.md so that the catalog
  is authoritative.
- For the workspaces.md "Implemented in 0020" subsection: keep the
  doc snapshot consistent with the actual workspace_billing schema
  from task 02. If the schema review tightens any field, update
  this doc in the same PR.

## Likely Files / Modules

- `docs/domains/workspaces.md`
- `docs/domains/activity.md`
- `docs/domains/users-roles-and-permissions.md`
- `docs/product/glossary.md`
- `docs/dev/operating-manual.md`
- `docs/specs/0015-workspace-deactivation-and-deletion.md` (one-line
  cross-reference addition only)

## Acceptance Criteria

- workspaces.md §Billing Restrictions no longer reads as "not part
  of MVP"; cross-references 0020.
- workspaces.md no longer lists `workspace.manage_billing (future)`;
  lists the five concrete keys instead.
- activity.md lists the four new lifecycle activity types with
  metadata shapes; explicitly notes payment events are structured-
  log only.
- users-roles-and-permissions.md updated to match.
- glossary.md includes the locked billing terminology, plus the
  new `Billing & plan`, `Plans & pricing`, and `Workspace user
  (pricing term)` entries with `Admin user (pricing term)` flagged
  as a legacy synonym.
- operating-manual.md has a Billing module section.
- 0015's deferred-future-work note is updated.
- No code changes in this PR.

## Test Expectations

- N/A (docs-only).

## Permission / Security Notes

- N/A.

## Activity Logging Notes

- N/A (this task amends the activity catalog doc but writes no
  activity rows; rows are written by tasks 07, 08, 10).

## Handoff Notes

- Task 02 implements the schema that matches what this doc claims;
  if the schema review tightens any field, this PR is updated in
  the same patch.
- Task 11 implements the CSP plugin install + Stripe allowlist that
  operating-manual.md now describes.
