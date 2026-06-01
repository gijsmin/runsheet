# 10. Dashboard i18n + tests + manual QA

## Goal

Add English i18n keys under `billing.limits.*` and `billing.upgrade.*`,
add pure-helper Vitest tests for the new dashboard helpers, and run
the manual QA pass for over-limit scenarios.

## Dependencies

- Tasks 08, 09 (the dashboard UI).

## Scope

### i18n keys

Under `packages/i18n/src/locales/en/billing.ts` (extending the file
created in 0020 task 17):

- **`billing.limits.*`** — per-resource labels for the upgrade
  prompt:
  - `billing.limits.activeEvents.label` — "Active events"
  - `billing.limits.activeEvents.upgradeTitle` — "You've reached your plan's limit on active events"
  - `billing.limits.activeEvents.upgradeBody` — "Upgrade to add more events."
  - Same shape for: `workspaceUsers`, `attendeesPerEvent`,
    `guestlistsPerEvent`, `partnerOrdersPerEvent` (shown to users as
    "Partner orders per event").
  - `billing.limits.publishEvent.upgradeTitle` — "Your event
    exceeds your plan's limits"
  - `billing.limits.publishEvent.upgradeBody` — "Upgrade to publish
    this event."
- **`billing.upgrade.*`** — generic CTA + button text:
  - `billing.upgrade.cta` — "Upgrade plan"
  - `billing.upgrade.dismiss` — "Dismiss"
  - `billing.upgrade.softLimitToast` — "X attendees imported. You're
    over your plan's limit; upgrade before publishing this event."
- **`billing.overLimit.*`** — over-limit banner:
  - `billing.overLimit.bannerTitle` — "Your workspace is over your
    plan's limits"
  - `billing.overLimit.bannerBody` — "Upgrade or reduce usage to
    continue adding new resources."
  - `billing.overLimit.upgradeCta` — "Upgrade plan"
  - `billing.overLimit.rowBadge` — "{n} above limit"
- **`billing.downgrade.*`** — downgrade dialog:
  - `billing.downgrade.warningTitle` — "After your subscription
    ends, your workspace will be over the following Free plan
    limits:"
  - `billing.downgrade.warningFooter` — "Your data will not be
    deleted. You'll need to upgrade or reduce usage to add new
    resources of these types."

### Dashboard pure-helper tests

Under `apps/dashboard/src/modules/workspaces/billing/lib/`:

- **`plan-limit-error-map.test.ts`** (from task 08):
  - Maps `PLAN_LIMIT_EXCEEDED` error to prompt props.
  - Returns null for unrelated errors.
  - Handles the `violations` array for `publishEvent` errors.
- **`over-limit-banner-predicate.test.ts`** (from task 08):
  - Returns true when `workspace_billing.over_limit = true`.
  - Returns false when null/false.
- **`downgrade-violations-render-decision.test.ts`** (from task 09):
  - Renders violation list when non-empty.
  - Hides violation section when empty.
  - Pre-flight-failure fallback returns the simple-cancel state.

### Manual QA checklist

Setup: deploy in a test environment with 0020 + 0022 task work
landed; configure a Free workspace.

Verify each scenario:

1. **Free workspace at 1/1 workspace user: invite a new workspace
   user** → upgrade prompt appears inline; Upgrade CTA navigates
   to billing settings (which links to the in-app upgrade page).
2. **Free workspace at 1/1 active event: create another event** →
   upgrade prompt.
3. **Free workspace import 60 attendees on a single event** →
   succeeds with soft-block toast; over-limit banner appears on
   billing settings.
4. **Try to publish that over-limit event** → `PLAN_LIMIT_EXCEEDED`
   with violation list rendered as a stacked upgrade prompt or
   per-violation list (visual decision in implementation).
5. **Upgrade to Pro via Stripe Checkout** → billing page shows
   Pro active; banner clears; new workspace-user invites now
   succeed (Pro = unlimited workspace users).
6. **Downgrade back to Free via in-app cancel** → dialog opens →
   `planDowngradeOverrun` returns violations → violation list
   rendered → confirm → subscription set to cancel-at-period-end.
7. **End of period (simulate via Stripe CLI
   `customer.subscription.deleted`)** → plan reverts to Free →
   over-limit banner appears.
8. **Operational reliability**: with the workspace over-limit,
   exercise an existing non-billing event operation → succeeds →
   verify no entitlements check happened (logs).
9. **Member without `workspace.billing.change_plan`**: cancel
   button hidden / disabled.
10. **Over-limit recompute after archive**: archive an event on
    a workspace that's over the active-events limit → flag flips
    back to false → banner clears.

### Verification

- [ ] All listed test cases pass.
- [ ] All i18n keys resolve (no missing-key console warnings).
- [ ] No regressions in non-billing flows.
- [ ] Event-day reliability verified manually + via the test from
  task 07.
- [ ] Spec 0022 acceptance criteria 1–16 all green.

## Non-scope

- Backend tests (task 07).
- Translations beyond English.

## Implementation Notes

- The manual QA checklist runs on top of the 0020 manual QA
  (task 19) — they're complementary, not independent. Both passes
  should be run on the same test environment to verify the full
  end-to-end flow.
- For event-mode mutations that don't yet exist (task 05 stubs):
  skip the QA scenarios that depend on them; document the gap in
  the QA notes.

## Likely Files / Modules

- `packages/i18n/src/locales/en/billing.ts` (extend)
- `apps/dashboard/src/modules/workspaces/billing/lib/*.test.ts`

## Acceptance Criteria

- All i18n keys exist.
- All listed dashboard tests pass.
- Manual QA checklist completed and logged in the PR description.

## Test Expectations

- This task IS the test + QA task.

## Permission / Security Notes

- Frontend gates are convenience; backend remains authoritative.

## Activity Logging Notes

- Manual QA verifies that failed plan-limit mutations write only
  structured logs; no `activity_log` row.

## Handoff Notes

- 0020 manual QA (task 19) and this task's manual QA should be run
  together to verify the full billing + enforcement story.
- Future event-mode specs that add new mutations (e.g. real
  `createGuestlist`) inherit the entitlements pattern from
  task 05 and add their own per-mutation tests when they ship.
