# Validation: 0022 - Plan Limits and Enforcement

Source spec: `./docs/specs/0022-plan-limits-and-enforcement.md`
Task dir: `./docs/tasks/0022-plan-limits-and-enforcement/` (10 tasks)

## Status

- Implementation status: **Mostly complete**
- Confidence: **High**
- Risk level: **Medium**

Verification: typecheck/lint/unit PASS (incl. `entitlements.test.ts`, `recompute.test.ts`, `worker.test.ts`, `plan-key-guardrail.test.ts`, dashboard `plan-limit-error.test.ts`); `apps/api` integration PASS incl. `plan-limits.integration.test.ts`.

The enforcement core is well-designed: **limit-boundary races are race-safe** via `pg_advisory_xact_lock` (check+insert+recompute in one tx — confirmed by concurrent-create tests), a lint guardrail forbids ad-hoc plan checks, and hard-blocks return a typed `PLAN_LIMIT_EXCEEDED`. The Medium risk comes from three confirmed gaps: **`over_limit` goes stale after the typical first upgrade** (created/checkout webhooks don't recompute), **attendee usage is hardcoded to 0** with no enforcement despite `createAttendee` now shipping, and **none of the spec-required structured logs are emitted**.

## Scope reviewed

`apps/api/src/modules/billing/entitlements/**` (helpers, errors, usage, get-attendee-soft-limit-status); `packages/billing/src/over-limit/**` (recompute, limit-usage-read-model, worker); enforcement call sites (`create/restore/archive/delete-event.ts`, `invite-workspace-member.ts`, `accept-workspace-invitation.ts`, `create/restore/archive-guestlist.ts`, `create-attendee.ts`); webhook handlers (`customer-subscription-{created,updated,deleted}.ts`, `checkout-session-completed.ts`, change-plan persist); `workspace-billing/over-limit.ts`; `queries/{workspace-billing-usage,plan-downgrade-overrun}.ts`; `apps/worker/.../billing/{start,scripts/reconcile-over-limit}`; dashboard `billing/{lib/plan-limit-error,components/{plan-limit-upgrade-prompt,over-limit-banner,downgrade-warning,use-change-plan-modal-state}}`; `i18n/billing.ts`; tests above.

## Spec/task implementation matrix

| Item | Status | Evidence | Notes |
|---|---|---|---|
| AC1: central entitlements service helpers | Implemented | `entitlements/index.ts` (canCreateActiveEvent/canInviteWorkspaceUser/canCreateGuestlist/canSubmitOrder/canPublishEvent/getAttendeeSoftLimitStatus/hasFeature/planDowngradeOverrun/recomputeOverLimit) | submit-order/publish-event/attendee-soft-limit are no-op placeholders |
| AC2: lint forbids ad-hoc plan checks | Implemented | `plan-key-guardrail.test.ts` scans api+dashboard for `planKey=='pro'` outside billing | CI-enforced |
| AC3: every gated mutation calls helper in tx after advisory lock | Implemented | `create-event.ts:45-46`, `invite-workspace-member.ts:99-100`, `accept-...:52-76`, `create-guestlist.ts:42-43` (lockEventGuestlists) | createEvent shares the workspace lock key with invites |
| AC4: hard-block → `PLAN_LIMIT_EXCEEDED` w/ code/resource/current/limit | Implemented | `errors.ts createPlanLimitExceededError` (exposeDetails); `plan-limits.integration.test.ts` | details survive prod masking |
| AC5: attendee import soft-blocks (insert ok, over_limit=true, publish blocked) | **Missing** | `get-attendee-soft-limit-status.ts` {ok:true}; `limit-usage-read-model.ts:99` `largestEventAttendees:0`; `create-attendee.ts` no check/recompute; no import/publish mutation | createAttendee ships → real gap (CQ-2/DIFF-2) |
| AC6: non-billing event ops never consult limits | Implemented | grep finds no `over_limit` reads outside billing; test asserts updateEvent/activateEvent/archiveEvent ungated | strong invariant |
| AC7: `workspaceBillingUsage` returns correct counts | **Partial** | `usage.ts` → `getWorkspaceLimitUsage` | `largestEventAttendeesUsed`/`largestEventPartnerOrdersUsed` always 0 (hardcoded) |
| AC8: recompute runs after every flag-affecting state change | **Partial** | wired on event create/archive/restore/delete, member invite/accept/remove/leave, guestlist create/restore/archive, webhook updated/deleted | **missing** on checkout.session.completed, customer.subscription.created, in-app immediate change-plan, createAttendee (CQ-1/CQ-5) |
| AC9: nightly reconciliation job | Implemented | `over-limit/worker.ts` + `reconcile-over-limit.ts` CLI | keyset paging, per-workspace tx, skips deactivated |
| AC10: downgrade pre-flight surfaces over-limit resources | Implemented | `plan-downgrade-overrun.ts` + dashboard `downgrade-warning.tsx` | gated `workspace.billing.change_plan` |
| AC11: downgrade preserves data, sets over_limit | Implemented | `customer-subscription-deleted.ts` downgrade + recompute; no row deletion | |
| AC12/13: upgrade prompts + over-limit banner | Implemented | `plan-limit-upgrade-prompt.tsx`, `over-limit-banner.tsx` | |
| AC14: no new permission keys | Implemented | enforcement implicit in mutations; usage gated by existing keys | |
| AC15: structured logs `limit_rejected`/`over_limit_entered`/`over_limit_cleared` | **Missing** | grep finds zero occurrences; `recompute.ts` blind `setOverLimit` (no prev→next diff) | CQ-3/DIFF-3 |
| Race-safety at limit boundary | Implemented | `plan-limits.integration.test.ts` (exactly one concurrent createEvent / invitation accept) via `pg_advisory_xact_lock` | |

## Implementation vs spec differences

- **DIFF-1 (*verified*, implementation likely wrong) — `over_limit` stale after first upgrade.** `customer-subscription-created.ts` + `checkout-session-completed.ts` set `plan_key` but never call `recomputeOverLimit` (only updated/deleted do). An over-limit Free workspace that upgrades keeps `over_limit=true` until `subscription.updated` arrives or the hourly job runs — contradicting the State Transitions table + manual QA #5 ("Upgrade to Pro → banner clears"). Same as CQ-1. **Fix:** add `recomputeOverLimit` after `syncSubscription` in both handlers (in-tx).
- **DIFF-2 (*verified*, → needs product decision) — Attendee usage hardcoded 0; no enforcement.** Same as CQ-2. *See Open Q.*
- **DIFF-3 (*verified*, implementation likely wrong) — No structured logs.** AC15 requires `billing.limit_rejected` + `over_limit_entered/cleared`; none emitted; `recompute.ts` can't emit transitions (no prev-flag diff). Same as CQ-3.
- **DIFF-4 — Task-01 docs amendments incomplete** (events.md/attendees.md lack 0022 cross-refs; no operating-manual "Plan-limit enforcement" section). *Spec/task outdated* — low priority.
- **DIFF-5 — `planDowngradeOverrun` returns FORBIDDEN (not NOT_FOUND) for non-members** (`requireWorkspacePermission` throws before the helper). *Spec/task wording outdated* — FORBIDDEN is the correct no-leak posture and is tested.
- **DIFF-6 — Downgrade overrun surfaced in the in-app change-plan modal**, not the cancel dialog. *Both acceptable* — spec allows the use site.

## Code quality findings

### Critical / High — none.

### Medium
- **CQ-1 (bug, *verified*) — Initial Free→paid upgrade leaves `over_limit` stale.** `customer-subscription-created.ts` + `checkout-session-completed.ts` lack `recomputeOverLimit`, unlike `customer-subscription-updated/deleted.ts:55-62`. `setOverLimit` only flips on explicit recompute, so an over-limit Free workspace that upgrades via the created/checkout path (the typical first upgrade) keeps `over_limit=true` until `subscription.updated` or the hourly worker. **Impact:** user pays but the over-limit banner persists and new-resource creation may stay blocked briefly. Self-heals. **Rec:** add `recomputeOverLimit` after `syncSubscription` in both handlers (in-tx). Small change.
- **CQ-2 (bug, *verified*) — Attendee usage permanently 0; no attendee enforcement.** `limit-usage-read-model.ts:99` hardcodes `largestEventAttendees:0`; `create-attendee.ts` has no `canAddAttendee` check and no recompute; `usage.ts:32` maps the 0 into the usage query. Since attendees now ship as a real resource, a Free workspace can accumulate unlimited attendees with **no over_limit signal** and the usage query under-reports. Publish-block genuinely can't ship (no `publishEvent`), but counting + recompute could. **Rec:** wire `repos.attendees` count into the read model + recompute, and call `recomputeOverLimit` at the end of create/delete/restore-attendee — **or** explicitly document the deferral. Medium refactor. *Needs decision — see Open Q.*
- **CQ-3 (error-handling, *verified*) — No structured logging for rejections or flag transitions.** AC15 requires `billing.limit_rejected` + `over_limit_entered/cleared`; none emitted, and `recompute.ts` can't emit transitions (no prev-flag read). **Impact:** no observability into who hit limits / when workspaces cross the boundary. **Rec:** log on rejection at the assert site; have `recompute` diff prior vs new flag to emit entered/cleared. Small change.

### Low
- **CQ-4 (bug, *verified*) — `archiveEvent`/`deleteEvent` recompute without the workspace advisory lock** (`archive-event.ts:27-41`, `delete-event.ts:21-36`), unlike create-event/invite. A concurrent lock-holding mutation can interleave count-read and flag-write. **(Guestlist archive/restore share this pattern.)** Last-writer-wins on a boolean; nightly job corrects drift. **Rec:** acquire `lockWorkspaceMemberships` before recompute in count-decreasing mutations, or accept eventual consistency + document. Small change.
- **CQ-5 (bug, *verified*) — In-app immediate plan change (upgrade) doesn't recompute inline.** `persist-change.ts` immediate branch updates `plan_key` but not `over_limit`; relies on the subsequent `customer.subscription.updated` webhook. Immediate = upgrade-only, so it can only leave a stale-**true** banner (never wrongly false). **Rec:** add `recomputeOverLimit` for defense-in-depth, or document reliance on the webhook. Small change.
- **CQ-6 (other) — Pending invitations don't reserve a seat.** `canInviteWorkspaceUser` counts only active memberships, so a workspace can issue more pending invites than remaining seats; the gate fires at acceptance (race-safe via lock). By design. **Rec:** optionally surface remaining-seat hints in the invite UI. No backend change.

## Test coverage findings

- **Existing:** `entitlements.test.ts` (usage read model, at-limit/under-limit, null=unlimited, error masking); `plan-limits.integration.test.ts` (invite/accept/createEvent enforcement, **concurrent-create + concurrent-accept races → exactly one success**, archive-then-create, downgrade overrun + FORBIDDEN gate, operational-reliability ungated); `recompute.test.ts`, `worker.test.ts` (keyset paging + failure isolation), `plan-key-guardrail.test.ts`, dashboard `plan-limit-error.test.ts`.
- **Missing:** **guestlist** PLAN_LIMIT_EXCEEDED enforcement (despite full wiring); **over_limit-clears-on-upgrade** via webhook (would have caught DIFF-1); recompute driven by guestlist create/archive; the reconciliation one-shot CLI end-to-end; structured-log assertions (none exist — AC15).
- **Weak:** `entitlements.test.ts` uses fake repos (can't catch SQL count regressions in guestlist counting); `worker/recompute` tests stub `guestlists.countLargestActiveForWorkspace` to 0 (guestlist contribution never validated in recompute).
- **Recommended:** guestlist enforcement + race test; webhook-upgrade-clears-over_limit test (fails until DIFF-1 fixed); recompute-via-guestlist test with real counts; structured-log assertions once emitted.

## Dead code and duplication

- **Forward-seam placeholders (acceptable, annotated):** `canSubmitOrder`/`canPublishEvent`/`getAttendeeSoftLimitStatus` are no-op `{ok:true}` placeholders, `@public` to bypass the dead-code guard — keep, but re-evaluate when `submitOrder`/`publishEvent`/`importAttendees` ship so they're actually wired (CQ-2 is the attendee case that's already live).
- `entitlements/limit-usage.ts` is a justified ApiError-boundary wrapper, not duplication.

## Readability, comments, and JSDoc

- `limit-usage-read-model.ts:99` — add a note that `largestEventAttendees:0`/`largestEventPartnerOrders:0` are intentionally unwired placeholders (deferred counting), so they aren't mistaken for a bug.
- `can-publish-event.ts:8` — the "no countable per-event resources exist in 0022" comment is stale (guestlists are countable + shipped); clarify it's unwired because no `publishEvent` mutation exists.

## Security, permissions, and data consistency

- **SEC-1 (authorization) — Low/positive:** `workspaceBillingUsage` (`workspace.billing.view`) + `planDowngradeOverrun` (`workspace.billing.change_plan`) gated; FORBIDDEN for non-members before any read.
- **SEC-2 (race-condition) — Low/positive:** limit-boundary enforcement race-safe via `pg_advisory_xact_lock` (members/events on workspaceId, guestlists on eventId); check+insert+recompute share one tx under the lock; concurrency tests assert exactly one success. Only residual is the unlocked recompute in archive/delete (CQ-4), corrected nightly.
- **SEC-3 (data-consistency) — Medium:** `over_limit` can drift stale-true after a plan upgrade because recompute isn't chained on created/checkout webhooks nor on the in-app immediate upgrade (CQ-1/CQ-5); only updated/deleted webhooks + the nightly job correct it. **Rec:** chain `recomputeOverLimit` on all plan-key-changing paths.
- **SEC-4 (workspace-isolation) — Low/positive:** all count queries + recompute scoped by workspaceId/eventId from server-side lookups, not client input.

## Recommended action plan

_Owner directive 2026-06-17: where the spec requires something, do it — no MVP exclusions. Dispositions below reflect that; code lands separately (this pass is validation-only)._

1. **Must fix (do now) — all spec-required:**
   - **CQ-1 + CQ-5 / DIFF-1 — `over_limit` must clear on every upgrade path.** Call `recomputeOverLimit` after `syncSubscription` in `customer-subscription-created.ts` and `checkout-session-completed.ts` (in-tx), AND in the in-app immediate change-plan branch (`persist-change.ts`), so the over-limit banner clears on the first Free→paid upgrade and on in-app upgrades (matches State Transitions + manual QA #5).
   - **CQ-2 / DIFF-2 / AC5+AC7 — wire attendee counting + recompute now.** `createAttendee` ships, so attendee-per-event usage must feed `getWorkspaceLimitUsage` (drop the hardcoded `largestEventAttendees:0`) and `recomputeOverLimit` must run on create/delete/restore-attendee. The **publish-block** sub-clause of AC5 is the only part that waits — it depends on a `publishEvent` mutation that does not yet exist (a genuine cross-spec dependency, not an MVP cut); wire `canPublishEvent` into `publishEvent` the moment that mutation lands.
   - **CQ-3 / DIFF-3 / AC15 — emit the required structured logs.** `billing.limit_rejected` at the assert site; `billing.over_limit_entered` / `over_limit_cleared` by having `recomputeOverLimit` read the prior flag and diff prior vs new.
   - Add the matching integration tests: guestlist `PLAN_LIMIT_EXCEEDED` enforcement; over-limit-clears-on-upgrade (webhook + in-app); attendee over_limit recompute; structured-log assertions.
2. **Should fix soon:** CQ-4 — acquire `lockWorkspaceMemberships` before recompute in archive/delete-event (and guestlist archive/restore) for fully serialized flag writes.
3. **Nice to have:** CQ-6 (remaining-seat hint in invite UI given pending invites don't reserve seats); tidy stale doc comments (`can-publish-event.ts`, read-model placeholders).
4. **Spec/documentation updates:** DIFF-4 (events.md/attendees.md 0022 cross-refs + operating-manual "Plan-limit enforcement" section), DIFF-5 (task-06 FORBIDDEN not NOT_FOUND), DIFF-6 (downgrade surfaced in the change-plan modal). _(No "attendee deferred" audit note — per the directive, attendee counting is now in scope; only the publish-block awaits the `publishEvent` dependency.)_

## Open questions for Gijs

_Resolved 2026-06-17 (owner: do what the spec requires, no MVP exclusions):_

1. **CQ-2 / DIFF-2 — RESOLVED: wire attendee counting + recompute now.** AC5/AC7 require it and `createAttendee` ships, so it's in scope (must-fix §1). The publish-block sub-clause is the only deferred piece, blocked solely by the absent `publishEvent` mutation — wire it the moment that mutation lands.
2. **CQ-3 / DIFF-3 / AC15 — RESOLVED: required.** Emit the three structured log events (must-fix §1); not a descope.
3. **SEC-3 / CQ-1 / CQ-5 — RESOLVED: recompute on every plan-key-changing path** (created/checkout webhooks + in-app immediate change), in the same tx (must-fix §1). The `subscription.updated` webhook + nightly reconciliation is the backstop, not the primary mechanism.

No open questions remain for 0022.
