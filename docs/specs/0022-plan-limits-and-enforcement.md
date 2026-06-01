# Plan Limits & Enforcement

## Status

shipped

The plan-limits enforcement layer has landed on `main` (entitlements
service, hard-block wiring on invite/event/restore-event mutations,
recompute-over-limit worker, plan-downgrade overrun helper, attendee
soft-limit status helper, dashboard upgrade prompts, downgrade
confirmation modal). Depends on
[0020-billing-and-subscription-mvp.md](0020-billing-and-subscription-mvp.md)
for the plan catalog and `workspace_billing` state; 0020 owns billing
state and billing UI while this spec owns enforcement.

## Audit notes (2026-05-21)

- Final status: `shipped`.
- Evidence:
  - Entitlements service under
    [apps/api/src/modules/billing/entitlements/](../../apps/api/src/modules/billing/entitlements)
    with `can-create-active-event.ts`, `can-create-guestlist.ts`,
    `can-invite-workspace-user.ts`, `can-publish-event.ts`,
    `can-submit-order.ts`, `has-feature.ts`,
    `plan-downgrade-overrun.ts`, `recompute-over-limit.ts`,
    `get-attendee-soft-limit-status.ts`, and `__tests__/`.
  - Integration test
    `apps/api/src/modules/billing/plan-limits.integration.test.ts`
    covers create-event/restore-event enforcement.
  - Mutation enforcement wired at
    `apps/api/src/modules/workspaces/mutations/invite-workspace-member.ts`,
    `apps/api/src/modules/events/mutations/create-event.ts`,
    `apps/api/src/modules/events/mutations/restore-event.ts`, and
    `apps/api/src/modules/invitations/helpers/accept-workspace-invitation.ts`.
  - Recompute / reconciliation worker at
    `packages/billing/src/over-limit/worker.ts` with tests; startup is owned by
    `apps/worker`.
  - Dashboard surfaces:
    `apps/dashboard/src/modules/workspaces/billing/components/{plan-limit-upgrade-prompt,over-limit-banner,downgrade-warning}.tsx`
    and `apps/dashboard/src/modules/workspaces/billing/api/use-plan-downgrade-overrun.ts`.
- Remaining gaps: enforcement stubs for guestlists / partner orders
  activate once those mutations exist (per spec design), not a gap.

## Context

[0020-billing-and-subscription-mvp.md](0020-billing-and-subscription-mvp.md)
locks the plan catalog (Free / Pro / Scale / Enterprise) with the
per-plan limit grid (active events / attendees per event /
guestlists per event / partner orders per event / workspace users
per workspace). 0020 also locks
the enforcement model:

- **Hard-block** at write time for creates that would exceed limits
  (new active event, new admin invite, partner order, publish
  event).
- **Soft-block** (warn + over-limit flag) for attendee import
  overrun.
- **Operational reliability**: existing non-billing event operations
  MUST NEVER be blocked by plan limits during an active event.

0020 reserves the seams (`workspace_billing.over_limit`,
`workspaceBillingUsage` query) but does **not** enforce limits.
Without enforcement, 0020 has no commercial teeth — a Free-tier
workspace could create unlimited events.

This spec implements the central entitlements service, the per-
mutation enforcement hooks, the `over_limit` flag computation, and
the frontend upgrade prompts.

Affected personas: every workspace member; the layer is invisible
when within limits and surfaces an `LIMIT_EXCEEDED` error +
upgrade prompt when limits are hit.

## Goals

- Implement a central entitlements service at
  `apps/api/src/modules/billing/entitlements/` that exposes a small
  set of `can*` predicates and a `hasFeature` boolean check.
- Hard-block resource creation that would exceed plan limits, at
  write time, inside the same transaction as the create, after a
  workspace-scoped advisory lock.
- Soft-block attendee import overrun: insert succeeds, `over_limit`
  flag set, upgrade prompt shown, but publish blocks.
- Absolute operational reliability: existing non-billing event
  operations never check plan limits.
- Forbid scattered plan checks: convention / linting forbids
  `plan === 'pro'` checks outside the entitlements service.
- Update the `workspaceBillingUsage` query (declared in 0020) with
  the real server-side counts.
- Downgrade-overrun pre-flight: before applying a Stripe-portal
  downgrade, surface the list of resources that will be over-limit
  on the lower plan.
- Frontend upgrade prompts on `LIMIT_EXCEEDED` errors with CTAs
  linking to `/$workspaceSlug/settings/billing`.
- Localize new copy under `billing.limits.*` and `billing.upgrade.*`.

## Non-Goals / Out of Scope

- **Soft limits with grace overrun beyond the locked "attendee
  import warn" pattern.** No other resource gets a grace period.
- **Pay-as-you-go overages.** Never offered; over-limit means
  upgrade required.
- **Per-user limits.** All limits are per-workspace.
- **Per-event scheduled limits** (e.g. "Pro lets you have 5 events
  per month"). Limits are concurrent / active resource counts.
- **Plan-limit metrics reporting or analytics dashboards.**
- **File storage limit.** The 0020 catalog does not include a
  storage limit; deferred to a future spec if commercially needed.
- **Custom-plan per-workspace overrides.** Enterprise gets its
  custom limits through the plan-key indirection
  (`plan_key='enterprise'` with limits stored on the
  `workspace_billing` row — out of scope; Enterprise is sales-led
  in 0020).
- **Backfill of over_limit on existing workspaces.** All existing
  workspaces start Free post-0020-migration; many will be
  over-limit; an initial reconciliation job sets `over_limit`
  correctly at deployment time but no notifications are sent on
  detection. UI banners surface the state.

## Product Docs Consulted

- [docs/README.md](../README.md)
- [docs/product/vision.md](../product/vision.md)
- [docs/product/mvp.md](../product/mvp.md)

## Domain Docs Consulted

- [docs/domains/workspaces.md](../domains/workspaces.md) §Billing
  Restrictions
- [docs/domains/events.md](../domains/events.md) §Lifecycle, §Deletion
- [docs/domains/guestlists.md](../domains/guestlists.md)
- [docs/domains/orders.md](../domains/orders.md)
- [docs/domains/attendees.md](../domains/attendees.md)
- [docs/ai/CONVENTIONS.md](../ai/CONVENTIONS.md)
- [docs/dev/operating-manual.md](../dev/operating-manual.md) §4
- [docs/specs/0014-member-self-leave-and-ownership-transfer.md](0014-member-self-leave-and-ownership-transfer.md)
  (for the advisory-lock pattern)
- [docs/specs/0015-workspace-deactivation-and-deletion.md](0015-workspace-deactivation-and-deletion.md)
  (central guard `requireWorkspacePermission`)
- [docs/specs/0020-billing-and-subscription-mvp.md](0020-billing-and-subscription-mvp.md)

## Decisions Applied

- **Central entitlements service.** Single source of truth at
  `apps/api/src/modules/billing/entitlements/`. Every consumer
  (mutation, route guard, UI hint) calls into this service. Linting
  / convention forbids ad-hoc `plan === 'pro'` checks outside the
  service.
- **Server-side enforcement at write time.** Hard-block checks run
  inside the same transaction as the create / publish mutation,
  after a workspace-scoped advisory lock. Pattern matches
  `lockWorkspaceMemberships` in 0014.
- **Soft-block only for attendee import overrun.** All other
  resource creates that would breach are hard-blocked. Publish
  blocks if attendee count exceeds limit at publish time.
- **Operational event flows always proceed.** No plan check in
  existing non-billing event operations.
- **Frontend hints only.** UI displays expected behavior but never
  enforces; server rejects with `PLAN_LIMIT_EXCEEDED`.
- **Downgrade overrun**: allow the downgrade, set `over_limit=true`,
  preserve all data, block new creates of the over-limit type until
  upgrade or reduce. Matches 0020's locked "no data deletion on
  downgrade" rule.
- **`over_limit` is workspace-wide**, not per-resource. A workspace
  is "over limit" if **any** of its resources exceed the
  corresponding plan limit. UI breaks down the per-resource detail
  for clarity.
- **Counting rules** (locked per resource):
  - **Active events**: `count(events WHERE status != 'archived')`.
  - **Attendees per event**: per-event count of `attendees`. The
    workspace's "largest event" attendee count is the max across
    its events; the workspace is over-limit if any event exceeds.
  - **Guestlists per event**: same shape.
  - **Partner orders per event**: same shape. Counts only partner
    order submissions in non-archived events.
  - **Workspace users**: `count(workspace_memberships WHERE status =
    'active')`. This is the 0020 pricing metric: any active
    workspace member counts, regardless of Owner / Admin / Member /
    custom role.
- **Pre-flight downgrade check.** Before completing a downgrade
  through the in-app 0020 plan-change or cancel flow, compute
  over-limit resources for the lower plan and surface them in the UI.
  0020 does not make Enterprise or Portal-driven plan switches
  self-service.
- **No new permission keys.** Enforcement runs implicitly inside
  the existing mutations; no new permissions to gate the
  entitlements service.
- **No new `activity_log` rows by default.** Plan-limit rejection is
  not a state change; it's a failed write. Structured log only
  (event: `billing.limit_rejected`). The Open Items section asks
  reviewer to confirm.

## Data Model Changes

None beyond 0020. This spec uses the existing
`workspace_billing.over_limit` boolean (written by this spec's
enforcement layer) and the locked `PLAN_CATALOG` from 0020.

A small repository helper:
`repos.workspaceBilling.recomputeOverLimit(workspaceId): Promise<void>`
runs server-side after any state change that could affect the
flag (event create / archive, attendee import, member add / remove).
Implementation is a single query that joins the resource counts
against the plan limits.

## API or Handler Changes

After editing SDL, run `pnpm codegen`.

### Entitlements service (internal, not GraphQL)

`apps/api/src/modules/billing/entitlements/index.ts` exposes:

```ts
type Workspace = { id: string; planKey: PlanKey };
type Event = { id: string; workspaceId: string };

export async function canCreateActiveEvent(
  repos: Repositories,
  workspaceId: string,
): Promise<{ ok: true } | { ok: false; reason: "limit"; current: number; limit: number }>;

export async function canPublishEvent(
  repos: Repositories,
  eventId: string,
): Promise<{ ok: true } | { ok: false; reason: "limit"; violations: Array<{ resource: string; current: number; limit: number }> }>;

export async function canAddAttendee(
  repos: Repositories,
  eventId: string,
): Promise<{ ok: true } | { ok: false; reason: "soft_limit"; current: number; limit: number }>;
// soft-block: returns { ok: false } to surface the warning, but the caller may still proceed with the insert
// (the spec calls this "warn + over_limit"). The mutation's behavior is to insert + set over_limit + return success;
// it consults the helper only to compose the warning payload.

export async function canCreateGuestlist(
  repos: Repositories,
  eventId: string,
): Promise<{ ok: true } | { ok: false; reason: "limit"; current: number; limit: number }>;

export async function canSubmitOrder(
  repos: Repositories,
  eventId: string,
): Promise<{ ok: true } | { ok: false; reason: "limit"; current: number; limit: number }>;

export async function canInviteWorkspaceUser(
  repos: Repositories,
  workspaceId: string,
): Promise<{ ok: true } | { ok: false; reason: "limit"; current: number; limit: number }>;

export async function hasFeature(
  repos: Repositories,
  workspaceId: string,
  featureKey: keyof PlanFeatures,
): Promise<boolean>;
```

Each `can*` helper:

1. Loads the plan-config for the workspace's `plan_key` from the
   in-memory `PLAN_CATALOG` constant.
2. If the relevant limit is `null` (unlimited), returns `{ ok: true }`.
3. Otherwise, queries the current count from the appropriate
   repository and compares against the limit.
4. Returns the `ok` / `not-ok` payload.

The helpers **do not enforce by themselves** — the caller mutation
decides whether to throw or warn based on the helper's return.

### Mutation integration

Every mutation that creates a countable resource calls the
appropriate helper inside its transaction, after acquiring a
workspace-scoped advisory lock. Pattern (using `inviteWorkspaceMember`
as the example):

```ts
await ctx.db.transaction(async ({ repos }) => {
  await repos.workspaces.lockWorkspaceMemberships(workspaceId);
  const result = await canInviteWorkspaceUser(repos, workspaceId);
  if (!result.ok) {
    throw new GraphQLError("Plan limit reached", {
      extensions: {
        code: "PLAN_LIMIT_EXCEEDED",
        resource: "workspace_users",
        current: result.current,
        limit: result.limit,
      },
    });
  }
  // … existing invite flow …
  await repos.workspaceBilling.recomputeOverLimit(workspaceId);
});
```

Specific wiring per resource:

| Resource | Mutation | Helper | Behavior |
|---|---|---|---|
| Active events | `createEvent` | `canCreateActiveEvent` | hard-block |
| Active events | `restoreEvent` (un-archive) | `canCreateActiveEvent` | hard-block — restoring above-limit must be blocked |
| Workspace users | `inviteWorkspaceMember` | `canInviteWorkspaceUser` | hard-block |
| Workspace users | `acceptWorkspaceInvitation` | `canInviteWorkspaceUser` | hard-block (membership-add path; race-safe via lock) |
| Guestlists | `createGuestlist` (event-mode) | `canCreateGuestlist` | hard-block |
| Partner orders | `submitOrder` (event-mode) | `canSubmitOrder` | hard-block |
| Attendees | `createAttendee` / `importAttendees` (event-mode) | `canAddAttendee` | soft-block (insert succeeds; `over_limit=true`; publish blocks) |
| Publish event | `publishEvent` (event-mode) | `canPublishEvent` | hard-block; aggregates over all per-event limits |

Event-mode mutations not yet implemented (createGuestlist,
submitOrder, etc.) get the entitlements wiring added when their
respective event-mode specs land; this spec's wiring lives
inside the entitlements service so event-mode adoption is a single
helper call away.

### Operational reliability

Existing non-billing event operation endpoints MUST NEVER call any
entitlements helper and MUST NEVER consult `over_limit`.

This is enforced by code review + smoke tests for the operation
paths that exist when this spec is implemented, using an over-limit
workspace and verifying success.

### Updated `workspaceBillingUsage` query

0020 declared the shape. This spec implements the resolver:

1. `requireWorkspacePermission(ctx, workspaceId, "workspace.billing.view")`.
2. Compute counts via the entitlements service helpers (re-using
   them, not duplicating logic).
3. Return the `WorkspaceBillingUsage` payload with per-resource
   used + limit + (for per-event limits) which-event-is-largest hint.

### Downgrade pre-flight

New helper:

```ts
export async function planDowngradeOverrun(
  repos: Repositories,
  workspaceId: string,
  targetPlanKey: PlanKey,
): Promise<{ wouldExceed: Array<{ resource: string; current: number; targetLimit: number }> }>;
```

Used by the dashboard's "Are you sure?" downgrade confirmation
dialog (in 0020 task directory's billing settings page work) to
surface what will be over-limit on the lower plan.

### Recompute trigger

`recomputeOverLimit(workspaceId)` is called from:

- All resource-mutating mutations (after create / archive / delete).
- All membership-mutating mutations.
- The webhook handler in 0020 when `customer.subscription.updated` /
  `customer.subscription.deleted` changes the plan.
- A nightly reconciliation job (`reconcileOverLimitFlags`) that
  re-scans all workspaces and corrects drift.

### Dashboard GraphQL documents

Under `apps/dashboard/src/graphql/`:

- `queries/plan-downgrade-overrun.ts` (only if exposed via GraphQL;
  alternative is an internal computation surfaced in the portal
  flow only — implementation chooses).
- Extends existing `WorkspaceBillingUsage` fragment from 0020 with
  the per-event detail fields.

## Permissions

No new permission catalog entries. Enforcement runs implicitly
inside existing mutations; permissions for those mutations are
unchanged.

The `workspaceBillingUsage` query is gated by `workspace.billing.view`
(declared by 0020).

## Activity Log

By default, plan-limit rejections do NOT write `activity_log` rows
(they are failed writes; no state changed). Structured log only:

- `billing.limit_rejected` — fields: `workspace_id`, `plan_key`,
  `resource` (e.g. `active_events`, `workspace_users`,
  `attendees_per_event`), `current`, `limit`, `actor_user_id`.

Successful writes that newly push a workspace into `over_limit=true`
write a single structured log event: `billing.over_limit_entered`
with `workspace_id`, `plan_key`, `resources_over` (list).
Successful writes / mutations that push a workspace back out of
`over_limit=false` (e.g. archive event, remove member) write
`billing.over_limit_cleared`.

See §Open Items for the question of whether `billing.over_limit_entered`
should also write to `activity_log`.

## File Handling, If Relevant

Not applicable in MVP. (File storage limit deferred; see §Non-Goals.)

## Token/Code Handling

Not applicable.

## Validation Rules

- Every mutation in the table above must call its corresponding
  `can*` helper before inserting.
- The `over_limit` flag must be recomputed after every successful
  mutation that could change resource counts.
- `recomputeOverLimit` itself is idempotent and safe to call from
  parallel paths.
- The nightly reconciliation job must be safe to run on a live
  database (no long-running locks; per-workspace recompute is fast).

## State Transitions

| Trigger | `workspace_billing.over_limit` |
|---|---|
| Resource create that would exceed hard limit | rejected → flag unchanged |
| Attendee import that exceeds soft limit | inserts proceed → flag set to true |
| Successful create at-or-below limit | flag unchanged |
| Resource removal (archive event, remove member, etc.) | recompute → flag may flip to false |
| Plan downgrade via Stripe webhook | recompute → flag may flip to true |
| Plan upgrade via Stripe webhook | recompute → flag may flip to false |
| Nightly reconciliation job | recompute → corrects any drift |

## UI Notes

### Error responses surfacing in the dashboard

When a mutation throws `PLAN_LIMIT_EXCEEDED`, the dashboard:

1. Catches the error via the existing form/mutation error handlers.
2. Renders an inline upgrade prompt (compact card) with:
   - Title: `billing.upgrade.title.<resource>` (per-resource
     localized titles)
   - Body: "You've reached your plan's limit of {limit}
     {resource_plural}. Upgrade to add more."
   - CTA: "Upgrade plan" → navigates to
     `/$workspaceSlug/settings/billing`
3. The originating form is not cleared; the user can adjust
   inputs or close the prompt.

### Soft-block UX (attendee import overrun)

When an attendee import succeeds but pushes the event over
`attendeesPerEvent`:

1. Toast: "X attendees imported. You're over your plan's limit;
   you'll need to upgrade before publishing this event."
2. The event detail page surfaces a persistent over-limit banner
   for that event.
3. The workspace settings billing page shows the workspace as
   over_limit with the per-event breakdown.

### Over-limit banner (workspace settings billing page)

(Implemented in 0020's billing settings page; this spec wires the
`over_limit` flag to true.)

When `workspace_billing.over_limit = true`:

- Render a red banner at the top of the page: "Your workspace is
  over your plan's limits. Upgrade or reduce usage to continue."
- The usage panel rows for over-limit resources get red badges
  and "X above limit" text.
- The Upgrade CTA is more prominent.

### Downgrade confirmation dialog

When the Owner initiates an in-app downgrade or cancellation that
effectively downgrades the workspace, surface a confirmation dialog:

- "Switching to {target_plan} will put your workspace over the
  following limits:"
- Per-resource list (current vs target limit).
- "Your data will not be deleted. You'll need to upgrade or
  reduce usage to add new resources of these types."
- Confirm / Cancel buttons.

### Loading / error / empty

- Inline upgrade prompts: no loading state (rendered on error).
- Over-limit banner: only rendered when flag is true.
- Pre-flight overrun: a brief loading state while the GraphQL
  query resolves; failure-of-pre-flight surfaces a generic error
  but does not block the downgrade itself (defense in depth).

### Mobile

- Upgrade prompts collapse to a single-column banner above the
  form; CTA remains full-width.

### Keyboard / accessibility

- Upgrade prompts render with `role="alert"` so screen readers
  announce them.
- Banner CTA is the natural next focus target.

### i18n

- New namespace: `billing.limits.*` (per-resource labels:
  `billing.limits.activeEvents.label`,
  `billing.limits.activeEvents.upgradeBody`, etc.)
- New namespace: `billing.upgrade.*` (titles, generic body, CTA
  text)

## Test Plan

Backend integration (`apps/api/src/modules/billing/entitlements/`):

- Each `can*` helper returns `{ ok: true }` when current < limit.
- Each `can*` helper returns `{ ok: false, reason: "limit", current, limit }` when current = limit.
- Helpers return `{ ok: true }` when limit is `null` (unlimited).
- `canAddAttendee` returns `{ ok: false, reason: "soft_limit", ... }`
  shape; caller still inserts.
- `hasFeature` returns the boolean from the plan-config.
- `canPublishEvent` aggregates all per-event limits and returns the
  violation list.

Mutation enforcement (per-mutation tests):

- `inviteWorkspaceMember` on a Free workspace with 1 workspace
  user succeeds; on a Free workspace already at the workspace-
  user limit it returns `PLAN_LIMIT_EXCEEDED`.
- Two concurrent `inviteWorkspaceMember` calls on a Free workspace
  with 0 workspace users: only one succeeds; the other returns
  `PLAN_LIMIT_EXCEEDED` (race-safe via lock).
- `createEvent` enforced similarly.
- `restoreEvent` rejects if it would push active event count over
  the limit.
- `acceptWorkspaceInvitation` enforced (membership-add path).

Soft-block:

- `importAttendees` on an event with 49 attendees imports 5 more →
  succeeds, `over_limit` flipped to true, warn toast/payload
  returned.
- `publishEvent` on that event → rejected with
  `PLAN_LIMIT_EXCEEDED { resource: 'attendees_per_event', ... }`.

Operational reliability smoke test:

- Workspace pushed to `over_limit=true`. Exercise existing
  non-billing event operations and verify they return without
  consulting plan limits.

Recompute:

- `recomputeOverLimit` called after archive event correctly flips
  the flag back to false if all resources are within limit.
- `recomputeOverLimit` called after plan upgrade (webhook) flips
  the flag based on new limits.
- Nightly reconciliation job corrects drift on a workspace where
  the flag was manually corrupted in the database.

Downgrade pre-flight:

- `planDowngradeOverrun` returns the correct list for a workspace
  that exceeds the target plan.
- Returns empty list for a workspace that fits within the target
  plan.

Activity log assertions:

- Failed mutations write only the `billing.limit_rejected`
  structured log; no `activity_log` row.
- Successful mutation that flips `over_limit` writes
  `billing.over_limit_entered` structured log (and optionally an
  activity row — see Open Items).

Dashboard helper tests:

- Upgrade-prompt render predicate from error response.
- Over-limit banner predicate from billing fragment.
- Downgrade-confirmation dialog content composition.

Manual preview checklist:

- Free workspace: try to create a 2nd active event → blocked with
  upgrade prompt; CTA links to billing settings.
- Free workspace: invite a 2nd workspace user → blocked.
- Free workspace: import 60 attendees to a single event → succeeds;
  banner appears; publish blocked.
- Upgrade to Pro → over-limit banner clears; can now invite
  additional workspace users up to Pro's 10-user limit and publish.
- Downgrade from Scale to Pro when workspace exceeds Pro's limits
  (e.g. 1,200 attendees in the largest event) → confirmation dialog
  enumerates over-limit resources; proceed → downgrade succeeds;
  `over_limit=true`; existing data preserved.
- Over-limit workspace during an active event: existing non-billing
  event operations continue without consulting plan limits.

## Acceptance Criteria

1. Central entitlements service exists at
   `apps/api/src/modules/billing/entitlements/` exposing the
   documented helpers.
2. Convention / linting rule (or PR review checklist item) forbids
   ad-hoc plan checks outside the entitlements service.
3. Every mutation in the per-resource table calls its corresponding
   helper inside its transaction after acquiring a workspace-scoped
   advisory lock.
4. Hard-block resources return `PLAN_LIMIT_EXCEEDED` with the
   documented error extensions (`code`, `resource`, `current`,
   `limit`).
5. Attendee import soft-blocks: insert succeeds; `over_limit=true`;
   publish blocked.
6. Existing non-billing event operations NEVER consult plan limits;
   over-limit smoke tests pass for the available operation paths.
7. `workspaceBillingUsage` resolver returns correct counts vs
   limits using the same helpers.
8. `recomputeOverLimit` runs after every state change that could
   affect the flag.
9. Nightly reconciliation job runs and corrects any drift.
10. Plan downgrade pre-flight surfaces over-limit resources before
    confirming.
11. Downgrade does not delete data; preserves rows; sets
    `over_limit=true` when applicable.
12. Frontend upgrade prompts render on `PLAN_LIMIT_EXCEEDED` with
    correct localized copy and CTA linking to
    `/$workspaceSlug/settings/billing`.
13. Over-limit banner renders on the billing settings page when
    `over_limit=true`.
14. No new permission keys introduced.
15. Structured logs for `billing.limit_rejected`,
    `billing.over_limit_entered`, `billing.over_limit_cleared`
    emit with the documented fields and no sensitive metadata.
16. New copy is localized under `billing.limits.*` and
    `billing.upgrade.*`.

## Open Items (small, addressed during implementation)

- **Activity-log row for `billing.over_limit_entered`?**
  Recommendation: structured-log only, matching 0012's
  session-event boundary. Open for review before task 04 lands.
- **Per-resource upgrade-prompt copy** — design + copy task; first
  pass uses the locked plan-config labels as fallback.
- **Linting / convention rule** — enforced via ESLint custom rule,
  code-review checklist, or both? Decision in task 02.

## Rollout/Migration Notes

- **No new schema migrations.** Uses 0020's `workspace_billing.over_limit`
  column and the locked `PLAN_CATALOG` constant.
- **One-time reconciliation** runs at deployment time to set
  `over_limit` correctly for every existing workspace. Many existing
  workspaces (initially all on Free) will be over-limit; the banner
  surfaces in their billing settings page. No emails or notifications
  are sent on detection.
- **Order of merges (after 0020 ships):**
  1. Entitlements service shell + helpers (no enforcement yet, just
     read).
  2. `recomputeOverLimit` repo + scheduled reconciliation job.
  3. Per-mutation enforcement wiring (one PR per mutation cluster:
     events, members, guestlists, workflows, orders, attendees,
     publish-event).
  4. `workspaceBillingUsage` resolver implementation.
  5. Plan downgrade pre-flight + UI dialog.
  6. Frontend upgrade-prompt component + per-error wiring.
  7. Tests; event-day reliability smoke test.
- **No feature flag.** Once 0020's plan catalog and
  `workspace_billing.over_limit` are in place, this spec's helpers
  light up immediately.
- **Cross-spec coordination.**
  - 0020 — uses `over_limit`; webhook plan changes trigger
    `recomputeOverLimit`.
  - 0014 — extends `lockWorkspaceMemberships` pattern usage to
    plan-limit checks.
  - 0015 — central guard already blocks deactivated workspaces; no
    interaction with this spec.

Before event dashboards? **Yes — for commercial readiness.** Event
dashboards can ship without 0022 (limits are simply not enforced),
but commercial launch requires this spec so that paid plans actually
mean something.

## Implementation Tasks

The task directory is
[docs/tasks/0022-plan-limits-and-enforcement/](../tasks/0022-plan-limits-and-enforcement/).
See the `README.md` there for ordered task files, the dependency
graph, and the suggested PR cadence.
