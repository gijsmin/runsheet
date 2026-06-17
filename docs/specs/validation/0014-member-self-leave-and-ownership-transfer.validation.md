# Validation: 0014 - Member Self-Leave and Ownership Transfer

Source spec: `./docs/specs/0014-member-self-leave-and-ownership-transfer.md`
Task dir: `./docs/tasks/0014-member-self-leave-and-ownership-transfer/` (01–09)

## Status

- Implementation status: **Complete**
- Confidence: **High**
- Risk level: **Low**

Verification: typecheck/lint/unit PASS; `apps/api` integration PASS incl. `ownership-flows.integration.test.ts` (comprehensive leave + transfer matrix). Both mutations lock + re-validate inside the transaction; enumeration-safety (NOT_FOUND for non-members on transfer) is correct and tested. All findings Low; the only non-trivial item is a missing graphcache invalidation after transfer (stale activity feed).

## Scope reviewed

Backend `workspaces/mutations/{leave-workspace,transfer-workspace-ownership}.ts`, `members/{activity,last-owner,owner-target,access,labels}.ts`, `helpers/assertions.ts`; `workspace-memberships/core.ts`, `roles.repo.ts`; dashboard `settings/components/{danger-zone-section,transfer-ownership-settings-dialog}.tsx`, `members/components/leave-workspace-dialog.tsx`, `members/{api,lib}/*`, `graphql/mutations/{leave,transfer}`, `lib/graphql-cache/updates.ts`; `i18n/{members,workspace-settings}.ts`; domain docs; tests above.

## Spec/task implementation matrix

All ACs + tasks **Implemented**. Highlights:

| Item | Status | Evidence |
|---|---|---|
| AC1: leaveWorkspace removes membership, cascades event memberships, records `member_left` + `{cascaded_event_memberships}` | Implemented | `leave-workspace.ts:33-71`; `activity.ts:51-73`; test:114-200 |
| AC2: leave rejects FORBIDDEN + canonical sentence when sole active Owner | Implemented | `leave-workspace.ts:45-50`; test:221-236 |
| AC3: transfer atomically swaps roles + 3 activity rows in one tx | Implemented | `transfer-workspace-ownership.ts:60-118`; test:471-553 (row order + metadata) |
| AC4: demote-role validation (no Owner / non-existent / event-scope / deleted) | Implemented | `validateDemoteRole:217-230`; `roles.repo.ts:51-66`; test:426-469 |
| AC5: Danger Zone Leave (all) + Transfer (Owner-only) with disabled states | Implemented | `danger-zone-section.tsx:100-209` |
| AC6: member drawer + UserMenu unchanged (Settings-only) | Implemented | no leave/transfer refs in `components/shell/` |
| AC7: workspace isolation; non-member transfer → NOT_FOUND | Implemented | `transfer-workspace-ownership.ts:170-179`; test:275-335 |
| AC8: activity metadata excludes tokens/hashes/urls | Implemented | `record.ts:18`; `activity.test.ts` |
| Atomicity: advisory lock + re-read + re-check in tx | Implemented | both mutations lock then re-validate |
| Deactivation guard: both reject on deactivated ws | Implemented | `access.ts:62-67` via `resolveMembershipAccess` |
| AC10: domain docs amended | Implemented | activity.md / workspaces.md / users-roles |
| Transfer step order | **Different** | Owner-target FORBIDDEN fires before target/role lookup (DIFF-1) |
| Transfer SDL | **Different** | flat args, no permission key (DIFF-2) |
| Leave/Transfer affordance placement | **Different** | Settings Danger Zone only (tasks 05/06/07 described drawer/UserMenu — DIFF-3) |
| Post-transfer cache | **Different** | no graphcache update for transfer (DIFF-4 / CQ-2) |

## Implementation vs spec differences

- **DIFF-1 — Transfer runs Owner-target FORBIDDEN fail-fast** (before target/role lookup), so a non-Owner with a bad target gets FORBIDDEN vs the spec's NOT_FOUND order. *Spec likely outdated* — fail-fast is safe (depends only on the caller's own role; caller already confirmed a member, so no existence leak). See Open Q.
- **DIFF-2 — Transfer SDL uses flat args, no `workspace.members.update` key** (Owner-target rule is the gate). *Both acceptable* — matches the spec's own SDL block; the input-object form was a stale task draft.
- **DIFF-3 — Affordances live solely in Settings Danger Zone** (drawer/UserMenu untouched), matching the spec body. *Task docs outdated.*
- **DIFF-4 — Transfer omits a graphcache update;** the workspace activity feed isn't invalidated (other member mutations call `invalidateWorkspaceActivity`). *Both acceptable* (dialog refetches members/roles + bootstrap) but the activity feed can be stale until another refetch (CQ-2).

## Code quality findings

### Critical / High / Medium — none.

### Low
- **CQ-1 (dead-code) — Unused i18n keys from the rejected drawer/UserMenu iteration:** `members.detail.leaveWorkspace.{button,destructiveLabel}`, `lastOwner.disabledHelper`, `transferOwnership.dialog.title`. `members.ts:219-234`. The live transfer dialog uses `workspaceSettings.dangerZone.transfer.dialog.title`. **Rec:** remove (verify no locale-completeness test depends on them). Small change.
- **CQ-2 (duplication) — Transfer has no graphcache entry** → stale activity feed (DIFF-4). `updates.ts` has `leaveWorkspace` at :70 but no `transferWorkspaceOwnership`. **Rec:** add a transfer cache-update calling `invalidateWorkspaceActivity` (+ members/roles) for parity. Small change.
- **CQ-3 (dead-code) — `isTransferOwnershipVisible` is dead production code** (only its own test imports it); the live surface uses `shouldShowWorkspaceSettingsTransferOwnership`. `transfer-ownership.ts:37-46`. **Rec:** remove the function + its test block (false coverage). Small change.
- **CQ-4 (readability) — Redundant active-status filtering** in the danger-zone consumer (`useWorkspaceMembers` already defaults to `['ACTIVE']`, then `activeOwnerCount` re-filters `status!=='REMOVED'` and `selectTransferOwnershipTargets` re-filters active). Defensive; no bug. **Rec:** optional comment. No change required.
- **CQ-5 (readability) — `assertCallerCanManageOwnerTarget` called with placeholder target roles** (`targetCurrentRoleId`/`targetNextRoleId` both = `ownerRole.id`) to express "caller must be Owner." Correct but reads as if it inspects the target. `transfer-workspace-ownership.ts:181-186`. **Rec:** add a clarifying comment or an `assertCallerIsOwner` helper. Small change.

## Test coverage findings

- **Existing (strong):** `ownership-flows.integration.test.ts` (leave: auth/non-member/Viewer-leave+activity/cascade+session-preserved/owner-with-another/sole-owner-reject; transfer: auth/non-Owner/enumeration-safety/missing-removed-cross-ws-invitation targets/already-owner-self/invalid-demote-role/role-swap+3-activity/cross-ws target+role); `activity.test.ts`, `last-owner.test.ts`, `owner-target.test.ts`; dashboard helper tests.
- **Missing:** assertion that `leaveWorkspace` recomputes the billing over-limit flag (`recomputeOverLimit` is called but not exercised); explicit deactivated-workspace rejection tests for leave + transfer (guard inherited but not tested for these two specifically).
- **Weak:** `transfer-ownership.test.ts` tests the dead `isTransferOwnershipVisible` (CQ-3); the canonical owner-target sentence is asserted in both with/without-period forms incidentally.
- **Recommended:** deactivated-workspace rejection tests; a leave over-limit-recompute test; remove the dead-helper test with CQ-3.

## Dead code and duplication

- Dead: unused i18n keys (CQ-1); `isTransferOwnershipVisible` (CQ-3).
- Missing cache invalidation (CQ-2). Defensive duplicate filtering (CQ-4, acceptable).

## Readability, comments, and JSDoc

- `transfer-workspace-ownership.ts:181-186` — clarify the Owner-target call (CQ-5).
- `danger-zone-section.tsx:59-61` — comment that members are already active-scoped (CQ-4).

## Security, permissions, and data consistency

All **Low / positive**:
- **SEC-1 (workspace-isolation):** transfer enumeration-safe — non-member/removed/cross-ws → NOT_FOUND, deactivated → NOT_FOUND; tested.
- **SEC-2 (authorization):** leave needs only auth + active membership (no key) with last-Owner protection under lock; transfer Owner-target enforced server-side; UI gating is convenience.
- **SEC-3 (transaction):** all state + activity in one tx after `lockWorkspaceMemberships` + re-validate; repo writes guard with `status='active'` WHERE clauses (roll back on concurrent change).
- **SEC-4 (data-consistency):** activity metadata is UUIDs + counts only; sanitizer runs before insert; tests assert no sensitive substrings.

## Recommended action plan

1. **Must fix before production:** none.
2. **Should fix soon:** CQ-2/DIFF-4 — add the transfer graphcache invalidation (activity + members/roles) for parity with other member mutations.
3. **Nice to have:** CQ-1 (remove unused i18n keys), CQ-3 (remove dead `isTransferOwnershipVisible` + test), CQ-5 (clarify Owner-target call); add deactivated-rejection + over-limit-recompute tests.
4. **Spec/documentation updates:** tasks 05/06/07 + README → Settings-Danger-Zone placement (DIFF-3); document fail-fast Owner-target ordering (DIFF-1); flat-args SDL + no permission key (DIFF-2).

## Open questions for Gijs

> **All open questions resolved 2026-06-17.** Decisions are recorded in [the overall summary](0000-overall-validation-summary.md#resolved-decisions-2026-06-17-owner) (§Resolved decisions); the questions below are retained as the record of what was decided.


1. **DIFF-1:** Is the fail-fast Owner-target ordering (FORBIDDEN before target/role lookup) the intended contract? It's safe/arguably better, but changes the observed error code for a non-Owner supplying a bad target (FORBIDDEN vs spec's NOT_FOUND). Update the spec to match, or reorder the resolver?
2. **CQ-2/DIFF-4:** Is post-transfer activity-feed staleness acceptable (dialog already refetches members/roles + bootstrap), or add the graphcache invalidation for parity?
