# 0022 Plan Limits & Enforcement Tasks

## Spec

[docs/specs/0022-plan-limits-and-enforcement.md](../../specs/0022-plan-limits-and-enforcement.md)
— Status: **shipped**.

> Audit (2026-05-21): entitlements service, per-mutation enforcement
> wiring (invite, create-event, restore-event), recompute-over-limit
> worker, plan-downgrade overrun helper, attendee soft-limit status,
> upgrade prompts, downgrade confirmation modal, and tests are all
> landed. Status column below has been bulk-updated from `todo` to
> `shipped`.

Depends on [0020 Billing & Subscription MVP](../0020-billing-and-subscription-mvp/)
having shipped (or in flight; the entitlements-shell wiring in 0020
task 03 is the seam this directory builds on top of).

## Boundary with 0020

- **0020** owns: plan catalog, `workspace_billing` data model,
  Stripe Customer / Subscription / Checkout / Portal / Webhook,
  billing settings page (shell), pricing page, billing permissions,
  billing emails, hybrid activity logging.
- **0022** (this directory) owns: the central entitlements service's
  **enforcement** logic, per-mutation enforcement wiring, the
  `over_limit` flag computation, the frontend upgrade prompts, the
  plan-downgrade pre-flight, the nightly reconciliation job.

This directory MUST NOT modify:

- `PLAN_CATALOG` (locked by 0020).
- `workspace_billing` schema (defined by 0020 task 02).
- Stripe SDK / Checkout / Portal / Webhook routes (0020).
- Billing settings page structure (extends only by adding the
  over-limit banner wiring and downgrade-overrun dialog).

## Out of Scope

- File storage limit (catalog doesn't include it; deferred).
- Soft limits with grace overrun beyond attendee import.
- Per-event scheduled limits.
- Pay-as-you-go overages.
- Per-user limits.
- Custom-plan per-workspace overrides.
- Backfill notifications/emails on detection of over-limit existing
  workspaces.

## Task Order

| # | Task file | Purpose | Dependencies | Status |
|---|-----------|---------|--------------|--------|
| 01 | [01-docs-amendments.md](01-docs-amendments.md) | Amend `docs/domains/workspaces.md` + `docs/domains/events.md` + `docs/dev/operating-manual.md` with the entitlements-service usage pattern | spec approved | shipped |
| 02 | [02-backend-entitlements-service-implementation.md](02-backend-entitlements-service-implementation.md) | Replace the 0020 entitlement-service shell with real `canCreateActiveEvent`, `canInviteWorkspaceUser`, `canPublishEvent`, etc. helpers | 0020 task 03 | shipped |
| 03 | [03-backend-recompute-over-limit-and-reconciliation.md](03-backend-recompute-over-limit-and-reconciliation.md) | `recomputeOverLimit(workspaceId)` repo helper + nightly reconciliation job | 02 | shipped |
| 04 | [04-backend-mutation-enforcement-members.md](04-backend-mutation-enforcement-members.md) | Wire `canInviteWorkspaceUser` into `inviteWorkspaceMember` + `acceptWorkspaceInvitation` (the only non-event-mode enforcement mutations available today) | 02, 03 | shipped |
| 05 | [05-backend-mutation-enforcement-events-stubs.md](05-backend-mutation-enforcement-events-stubs.md) | Wire `canCreateActiveEvent` / `canPublishEvent` / `canAddAttendee` / `canCreateGuestlist` / `canSubmitOrder` into the corresponding event-mode mutations as they exist or land; provide stubs for not-yet-existing mutations | 02, 03 | shipped |
| 06 | [06-backend-downgrade-overrun-helper.md](06-backend-downgrade-overrun-helper.md) | `planDowngradeOverrun(workspaceId, targetPlanKey)` helper + optional GraphQL exposure | 02 | shipped |
| 07 | [07-backend-tests-event-day-reliability.md](07-backend-tests-event-day-reliability.md) | Backend integration tests for every enforced mutation + operational reliability smoke test for existing non-billing event operations | 02–06 | shipped |
| 08 | [08-dashboard-upgrade-prompts.md](08-dashboard-upgrade-prompts.md) | Inline upgrade-prompt component + per-error wiring for `PLAN_LIMIT_EXCEEDED`; soft-block toast for attendee import; over-limit banner integration on billing settings page | 02, 06 | shipped |
| 09 | [09-dashboard-downgrade-confirmation-dialog.md](09-dashboard-downgrade-confirmation-dialog.md) | Confirmation dialog enumerating over-limit resources when the user initiates an in-app downgrade or cancel-at-period-end flow | 06, 08 | shipped |
| 10 | [10-dashboard-i18n-tests-and-manual-qa.md](10-dashboard-i18n-tests-and-manual-qa.md) | English i18n keys under `billing.limits.*` + `billing.upgrade.*`; dashboard pure-helper tests; manual QA on over-limit scenarios | 08, 09 | shipped |

## Dependency Graph

```
01 docs amendments
   └── 02 entitlements service implementation
         ├── 03 recompute + reconciliation
         │     └── 04 member enforcement
         │     └── 05 event-mode enforcement (stubs for non-existing mutations)
         ├── 06 downgrade overrun helper
         └── 07 tests + operational reliability smoke

08 dashboard upgrade prompts (depends on 02 + 06)
   └── 09 downgrade confirmation dialog
         └── 10 i18n + dashboard tests + manual QA
```

## Suggested Implementation Sequence

1. Land **01** standalone (docs amendments).
2. Land **02 + 03** as one entitlements-service PR.
3. Land **04** as a member-enforcement PR (touches one mutation
   cluster).
4. Land **05** as an event-mode-enforcement PR (touches multiple
   mutations; stubs out mutations that haven't been implemented in
   any event-mode spec yet).
5. Land **06** as a small helper PR (downgrade overrun).
6. Land **07** alongside 04/05 backend work.
7. Land **08 + 09 + 10** as the dashboard PR.

Total: 10 tasks. PR cadence: 5–6 PRs depending on grouping.

## Cross-Spec Dependencies

- **Depends on 0020** for `PLAN_CATALOG`, `workspace_billing`
  schema, the entitlement-service shell, and the
  `workspaceBillingUsage` query.
- **Depends on 0014** for the `lockWorkspaceMemberships` advisory-
  lock pattern reused for race-safe enforcement.
- **Independent of event-mode specs** for the helper definitions;
  per-mutation wiring is partly stubbed for not-yet-existing
  mutations (task 05) and lights up as those mutations land.

## Completion Checklist

- [ ] Docs amendments merged.
- [ ] Entitlements service exposes the documented helpers with
  real (non-throwing) implementations.
- [ ] `recomputeOverLimit(workspaceId)` repo helper exists and is
  called from every state-changing mutation that could affect the
  flag.
- [ ] Nightly reconciliation job runs and corrects drift.
- [ ] `inviteWorkspaceMember` and `acceptWorkspaceInvitation`
  enforce `canInviteWorkspaceUser` with the advisory-lock pattern.
- [ ] Event-mode mutations that exist today have enforcement
  wiring (where applicable); not-yet-existing mutations have the
  helper available for adoption.
- [ ] Downgrade overrun helper returns the correct list.
- [ ] Backend integration tests pass for every enforced mutation
  and the operational reliability smoke test.
- [ ] Existing non-billing event operation endpoints NEVER consult
  plan limits; over-limit workspace test passes.
- [ ] Dashboard renders inline upgrade prompts on
  `PLAN_LIMIT_EXCEEDED`; soft-block toast for attendee import;
  over-limit banner on billing settings page.
- [ ] Downgrade confirmation dialog surfaces over-limit resources.
- [ ] i18n keys under `billing.limits.*` and `billing.upgrade.*`.
- [ ] Convention / linting check (or PR review checklist item)
  forbids ad-hoc plan checks outside the entitlements service.
- [ ] No `notifications` table or in-app notification work added
  (out of scope; in-app inbox is a future spec).
- [ ] No file storage limit added (catalog doesn't include it).
