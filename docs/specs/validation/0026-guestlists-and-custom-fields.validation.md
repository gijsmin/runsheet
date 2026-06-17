# Validation: 0026 - Guestlists and Custom Fields

Source spec: `./docs/specs/0026-guestlists-and-custom-fields.md` (declared status: approved)
Task dir: `./docs/tasks/0026-guestlists-and-custom-fields/` (01–11)

## Status

- Implementation status: **Mostly complete**
- Confidence: **High**
- Risk level: **Low**

Verification: typecheck/lint/unit PASS; `apps/api` integration PASS incl. `guestlists.integration.test.ts`; `packages/database` integration PASS incl. `guestlists.repo.integration.test.ts`; validation `guestlists.test.ts`.

Well-implemented: 9 field types, key+type immutability (enforced by omission from update input), per-guestlist scoping, option-value generation/normalization, feature-gate (`FEATURE_NOT_AVAILABLE`/402), plan-limit gate, reorder under advisory lock, and activity logging are all correct. Findings are Low: a small auth-ordering inconsistency on `reorderGuestlists`, spurious activity rows on no-content updates, and **materially thin resolver-level integration coverage** vs the Task-10 plan.

## Scope reviewed

`packages/database/src/schema/{guestlists,custom-fields}.ts` + `enums/guestlists.ts` + `repositories/{guestlists.repo (+ read/write/ordering), custom-fields.repo}.ts`; `packages/validation/src/guestlists/{core, custom-fields/{enums,options,schemas,default-values}}.ts` + `operational-event-permissions.ts`; `apps/api/schema/guestlist.schema.graphql`; `apps/api/src/modules/guestlists/**` (queries/mutations/mapper/fields/activity/helpers/custom-fields); `billing/entitlements/{can-create-guestlist,has-feature}.ts`; `core/{permissions,activity,graphql/loaders/guestlists}`; dashboard `modules/guestlists/**` + route; tests above.

## Spec/task implementation matrix

25 Implemented, 1 Different, 1 Partial. Highlights:

| Item | Status | Evidence |
|---|---|---|
| Enums + tables + repos (factories, batch loaders, advisory locks) | Implemented | `enums/guestlists.ts:1-18`; `schema/{guestlists,custom-fields}.ts`; `lockEventGuestlists`/`lockGuestlistCustomFields` |
| SDL + resolvers (create/update/archive/restore/reorder ×2) | Implemented | `guestlist.schema.graphql`; 10 mutation files; `resolvers.ts:42-53` |
| 8 permission keys + seeded roles | Implemented | `permissions.constants.ts:72-79`; `roles.constants.ts:32-45,168-232` |
| 10 activity types recorded in tx | Implemented | `core/activity/types.ts:35-44`; module `activity.ts` |
| code_prefix (3 [A-Z0-9], unique/event), slug, color normalization | Implemented | `validation/guestlists/core.ts`; `helpers/uniqueness.ts` |
| Custom-field key+type immutable; option values stable; defaultValue type-compat | Implemented | `schemas.ts:53-66` (no key/type in update); `options.ts`; `default-values.ts:48-102` |
| Feature gate `customFields` → 402 (writes only; reads not gated) | Implemented | `helpers/access.ts:60-69` |
| Plan limit `guestlistsPerEvent` → PLAN_LIMIT_EXCEEDED (archived excluded; restore re-checks) | Implemented | `can-create-guestlist.ts`; `create/restore` under advisory lock |
| Archive/restore + reorder idempotent (no dup activity on no-op) | Implemented | early-return before tx |
| `Guestlist.attendeeCount` + `customFields(filter:)` + `activity_audit_visibility` | Different | 0029 additions on this surface (DIFF-1) |
| Backend integration tests per Task-10 plan | **Partial** | `guestlists.integration.test.ts:75-285` covers create/list/feature-gate/reorder/cross-ws; many cases absent |

## Implementation vs spec differences

- **DIFF-1 — `attendeeCount`/`customFields(filter:)`/`activity_audit_visibility` are 0029 additions** on the 0026 surface (spec said attendee counts omitted). *Spec outdated* — note these are owned by 0029 so the 0026 contract docs stay coherent.
- **DIFF-2 — "checkbox required = explicit boolean" is a value-time rule** (not field-definition-time). *Both acceptable* — belongs to attendee-value validation (0029); confirm enforced there.
- **DIFF-3 — No-content update writes a `*.updated` activity row** because the patch always sets `updatedByUserId`, defeating the empty-diff short-circuit when a *different* actor re-submits identical content. → CQ-1.

## Code quality findings

### Critical / High / Medium — none.

### Low
- **CQ-1 (readability) — `diffFields` no-op short-circuit defeated by `updatedByUserId`.** `update-guestlist.ts:47-52` / `update-custom-field.ts:55-60` set `updatedByUserId` into the patch before diffing, so a content-identical update by another actor records a `*.updated` row whose only delta is `updatedByUserId`. **Rec:** compute changes from a content-only patch (exclude `updatedByUserId`/`updatedAt`); apply the audit fields only when changes are non-empty. Small change.
- **CQ-2 (other) — `code_prefix` collision suffix can collapse to one base char beyond attempt 9** (`V10`..`V25` lose semantic prefix). `helpers/uniqueness.ts:45-52`; `MAX_CANDIDATE_ATTEMPTS=25`. **Rec:** widen the suffix space or prompt for a manual prefix after single-digit exhaustion. Small change.
- **CQ-3 (architecture) — Next sort-order derived from row `count()`** relies on an undocumented dense-ordering invariant (`custom-fields.repo.ts:158-168`; `guestlists/ordering.ts:8-13`). Safe today (reorder rewrites to dense 0..n-1) but `max(sort_order)+1` is more robust. **Rec:** use max+1 or document the invariant. Small change.
- **CQ-4 (readability) → SEC-1 — `reorderGuestlists` checks `assertEventEditable` before `requireEventPermission`** (inconsistent with `createGuestlist`). Small change.

## Test coverage findings

- **Existing:** `guestlists.integration.test.ts` (create/list, feature-gate, reorder exact-set, cross-workspace FORBIDDEN for createGuestlist); `guestlists.repo.integration.test.ts`; validation `guestlists.test.ts` (option-value/code-prefix/color/default-value).
- **Missing (Task-10 plan):** **resolver-level plan-cap** (createGuestlist at `guestlistsPerEvent` → PLAN_LIMIT_EXCEEDED + restore re-check); per-event **uniqueness rejection** (name CONFLICT / slug SLUG_TAKEN / code_prefix CONFLICT) + workspace-isolation positive; **full custom-field update/archive/restore/reorder lifecycle** (key-frozen/type-immutable end-to-end, option stability, defaultValue revalidation); archive/restore **idempotency-no-dup-activity**; reorder **negative table** (dup/unknown/foreign/archived) + no-op-no-activity; **permission table-test** across all 10 mutations; **ownership-chain** NOT_FOUND for mismatched customFieldId; **activity-row** assertions.
- **Weak:** the custom-field happy path never updates/archives/restores a field, so those resolver paths have zero integration coverage.

## Dead code and duplication

- **Duplication:** guestlist vs custom-field reorder repos + resolver flows are near-identical; option-value generation re-implemented in the dashboard form on top of the validation package.
- **Unused:** `guestlists` write repo `createIfSlugAvailable` (onConflictDoNothing) has no resolver caller (creates use `create()` + `assertGuestlistUniqueFields`). See Open Q.

## Readability, comments, and JSDoc

- `reorder-guestlists.ts:15-22` — fix auth ordering (CQ-4/SEC-1).
- `custom-fields.repo.ts:158-168` / `guestlists/ordering.ts:8-13` — document the dense-ordering invariant (CQ-3).

## Security, permissions, and data consistency

- **SEC-1 (authorization) — Low:** `reorderGuestlists` checks `assertEventEditable` (existence + archived) **before** `requireEventPermission`, so an unauthorized caller learns existence/archived (NOT_FOUND vs INVALID_INPUT) before authz. **Rec:** move `requireEventPermission(guestlist.reorder)` first (match `createGuestlist`); add a regression test. *(Same pattern as 0025 CQ-001.)*
- **SEC-2 (workspace-isolation) — Low/positive:** ownership chain (field→guestlist→event→workspace) enforced; permission union applied. Add the mismatch/foreign-id NOT_FOUND test (currently untested).
- **SEC-3 (validation) — Low/positive:** custom_field activity metadata includes option arrays (non-sensitive definition data); denylist backstop runs. When attendee CF *values* are logged (0029), redaction via `audit_visibility` must apply — verified there.

## Recommended action plan

1. **Must fix before production:** none.
2. **Should fix soon:** SEC-1/CQ-4 (reorder auth ordering + regression test); **add the missing Task-10 resolver-level integration coverage** (plan-cap, uniqueness rejection, custom-field lifecycle, permission table-test, ownership-chain, activity rows) — per the owner directive these are spec-required, not optional.
3. **Nice to have:** CQ-1 (content-only diff), CQ-2 (code_prefix suffix space), CQ-3 (max+1 sort-order), dedupe reorder flows + option-value generation, remove unused `createIfSlugAvailable` if confirmed.
4. **Spec/documentation updates:** DIFF-1 (attendeeCount/audit_visibility are 0029 additions), DIFF-2 (checkbox-required is value-time, in 0029).

## Open questions for Gijs

> **All open questions resolved 2026-06-17.** Decisions are recorded in [the overall summary](0000-overall-validation-summary.md#resolved-decisions-2026-06-17-owner) (§Resolved decisions); the questions below are retained as the record of what was decided.


1. **DIFF-1:** Should `Guestlist.attendeeCount` + `customFields(filter:)` + `activity_audit_visibility` be folded into the 0026 spec text, or documented as owned by 0029 on the shared types?
2. Is `guestlists.write.ts createIfSlugAvailable` used by any future caller (e.g. the 0028 setup path), or safe to delete?
3. **Process:** the Task-10 resolver-level integration coverage is materially thinner than planned (no plan-cap/uniqueness/permission-table/ownership-chain/activity tests) — land these before 0026 is "complete", or were they consciously deferred (test:integration was env-blocked at implementation time)?
