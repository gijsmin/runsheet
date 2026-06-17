# Validation: 0016 - Workspace Default Preferences

Source spec: `./docs/specs/0016-workspace-default-preferences.md`
Task dir: `./docs/tasks/0016-workspace-default-preferences/` (01–13)

## Status

- Implementation status: **Complete**
- Confidence: **High**
- Risk level: **Low**

Verification: typecheck/lint/unit PASS; `apps/api` integration PASS incl. `workspaces/workspace/resolvers.integration.test.ts` (DB-backed preference matrix), `patches.test.ts`, `timezone.test.ts`, `changes.test.ts`, `packages/validation/index.test.ts`.

**This closes the 2026-05-21 audit's `shipped-with-gaps` status:** the DB-backed integration verification that was outstanding now exists and passes (`resolvers.integration.test.ts:175-563`). 0016 should be reclassified **shipped**. All differences are spec drift (paths/forward-contract); findings are Low.

## Scope reviewed

`packages/database/{enums/workspaces.ts, schema/workspaces.ts, repositories/workspaces.repo.ts}`; `packages/validation/{workspace,shared-fields}.ts` (+ tests); `workspace.schema.graphql`; backend `workspaces/mutations/update-workspace.ts`, `workspace/{patches,mapper,timezone,activity}.ts`, `helpers/graphql-enums.ts`, `core/activity/{changes,metadata}.ts`; dashboard `settings/components/time-region-section.tsx` + `time-region-fields/*`, `hooks/use-time-region-form.ts`, `lib/time-region-preferences.ts` (+test), `api/*`; `activity/lib/activity-format/metadata.ts`; `events/create-event/create-event-page.tsx`; `i18n/workspace-settings.ts`; tests above.

## Spec/task implementation matrix

All tasks 02–12 + AC1–AC8 + the D3 forward contract are **Implemented**. Highlights:

| Item | Status | Evidence | Notes |
|---|---|---|---|
| Task 02: `workspace_start_of_week` enum + 3 nullable columns + additive migration | Implemented | `enums/workspaces.ts:1-2`; `schema/workspaces.ts:14-30`; migration :20,568-570 (no backfill) | DB in packages/database; migration squashed into 0000 (DIFF-2) |
| Task 03: locale/start-of-week schemas + generalized refine | Implemented | `validation/workspace.ts:53-96` (locales en-US/en-GB/nl-NL) | startOfWeek accepts SCREAMING form, transforms to lowercase |
| Task 04: SDL enum + 3 Workspace + 3 UpdateWorkspaceInput fields + codegen | Implemented | `workspace.schema.graphql:18-30,166-172`; generated in sync | |
| Task 05: server-only `assertValidWorkspaceTimezone` → `INVALID_TIMEZONE` path `[defaultTimezone]` | Implemented | `workspace/timezone.ts:4-12` | diverges from update-me's INVALID_INPUT intentionally (D6) |
| Task 06: repo/patches/mapper/resolver; snake_case activity; no-op short-circuit; one row/mutation | Implemented | `update-workspace.ts:26-28,49-65`; `activity.ts:5-9,53-63` | activity inside tx |
| AC1–AC8 | Implemented | `resolvers.integration.test.ts:175-563` (persist/clear/invalid/no-op/partial/authz/isolation/combined-metadata) | full DB matrix |
| D3 forward contract (event-create prefills timezone) | Implemented | `create-event-page.tsx:37` (`workspace.defaultTimezone ?? browserTimezone()`) | event form now EXISTS and fulfills D3 (DIFF-1) |

## Implementation vs spec differences

All **non-defects**:
- **DIFF-1 — Event-create form exists and fulfills D3** (spec said "no event form exists; forward contract only"). *Spec outdated* — update Closeout/forward-contract sections.
- **DIFF-2 — DB in packages/database; migration squashed into `0000_breezy_siren.sql`** (not `apps/api/src/db` / `0004_married_madripoor.sql`). *Spec/task paths outdated.*
- **DIFF-3 — `FIELD_LABELS` in `modules/activity/lib/activity-format/metadata.ts`** (not `modules/workspaces/activity/lib`). *Spec path outdated.*
- **DIFF-4 — Read-only fields use native `disabled` (out of tab order), not `aria-disabled`.** *Both acceptable* — already a logged residual; satisfies AC4.
- **DIFF-5 — Section subtitle copy is a shorter paraphrase** of the spec's "What this controls today" sentence. *Both acceptable* — optional copy expansion.

## Code quality findings

### Critical / High / Medium — none.

### Low
- **CQ-1 (readability/a11y) — Timezone field's `aria-describedby` can reference a non-rendered preview element.** It unconditionally includes the preview id, whereas locale/start-of-week gate it on `fallback ? statusId : null`; `PreferenceStatus` returns null when there's no fallback/preview → dangling reference. `timezone-field.tsx:91-95`. **Rec:** gate `previewId` on `(fallback || preview)`. Small change.
- **CQ-2 (duplication) — Preference validation tests duplicated** across `workspace.test.ts:21-30` and the thorough `index.test.ts:105-176`. **Rec:** consolidate. Small change.
- **CQ-3 (type-safety) — `buildTimeRegionUpdatePayload` uses unchecked `as` casts per branch** (`time-region-preferences.ts:126-133`). Safe (callers pair field+value) but a weak-typing seam. **Rec:** key on a discriminated `{field; value}` union. Small change.
- **CQ-4 (error-handling) — Dashboard form silently coerces an out-of-allowlist persisted `defaultLocale` to null** (`use-time-region-form.ts:154-168`). Only matters across allowlist version skew. **Rec:** plan a migration/UX if the locale allowlist later shrinks. No action now.

## Test coverage findings

- **Existing (strong, closes the audit gap):** `resolvers.integration.test.ts` (persist/return all 3 fields, each startOfWeek, invalid timezone/locale/startOfWeek with no-partial-update + 0 activity rows, clear-to-null snake_case deltas, no-op, partial-over-null, UNAUTHENTICATED, FORBIDDEN viewer, cross-ws NOT_FOUND, combined single-row metadata); `patches.test.ts`, `changes.test.ts`, `timezone.test.ts`; `validation/index.test.ts`; dashboard `time-region-preferences.test.ts`; `activity-feed.test.ts`; `TimeRegionSection.stories.tsx`.
- **Weak:** the deactivation gate is exercised via a `name` edit (same resolver path) rather than a preference payload; `workspace.test.ts` duplicates a subset of `index.test.ts` (CQ-2).
- **Recommended:** optionally one deactivation integration case sending a preference field to literally pin the preference-edit gate claim.

## Dead code and duplication

- **Duplication (sanctioned):** `workspaceStartOfWeekValues` duplicated between `packages/validation` and `packages/database/enums` — the operating-manual-sanctioned exception (validation can't import API/DB enums); the required mirror comment is present. Keep.
- Preference validation test duplication (CQ-2).

## Readability, comments, and JSDoc

- `use-update-workspace.ts:11` — JSDoc says "callers patch local route/bootstrap state" but the hook doesn't patch state; freshness comes from the urql normalized cache. Reword.
- `time-region-preferences.ts:24-35` — the decision `kind:"save"` vs the submission `kind:"submit"` (two vocabularies in adjacent code) — align or comment.

## Security, permissions, and data consistency

All **Low / positive**:
- **SEC-1 (authorization):** `requireWorkspacePermission(ctx, workspaceId, 'workspace.update')`, no new key; FORBIDDEN + UNAUTHENTICATED tested.
- **SEC-2 (workspace-isolation):** workspaceId from verified context; cross-ws → NOT_FOUND (tested).
- **SEC-3 (transaction):** column update + activity in one tx; no-op short-circuit avoids writing activity.
- **SEC-4 (validation):** two-layer (zod enum/trim/max-64 + runtime IANA); invalid never produces a partial update.
- **SEC-5 (data-consistency):** activity metadata is snake_case changed-fields only; no preview strings / viewer locale; denylist clean.

## Recommended action plan

1. **Must fix before production:** none. **Reclassify 0016 from `shipped-with-gaps` → `shipped`** (the audit's outstanding DB-integration verification now exists and passes).
2. **Should fix soon:** none (all Low).
3. **Nice to have:** CQ-1 (gate `aria-describedby`), CQ-2 (de-dup validation tests), CQ-3 (discriminated-union payload), reword `use-update-workspace.ts` JSDoc; optional preference-field deactivation test.
4. **Spec/documentation updates:** DIFF-1 (event-create form exists / D3 fulfilled), DIFF-2 (packages/database + squashed migration), DIFF-3 (activity-label file path), DIFF-4 (native disabled vs aria-disabled residual), DIFF-5 (subtitle copy).

## Open questions for Gijs

> **All open questions resolved 2026-06-17.** Decisions are recorded in [the overall summary](0000-overall-validation-summary.md#resolved-decisions-2026-06-17-owner) (§Resolved decisions); the questions below are retained as the record of what was decided.


1. Is the locale allowlist staying at exactly `[en-US, en-GB, nl-NL]`? If it will shrink later, define the migration/UX for workspaces already storing a value that leaves the allowlist (CQ-4).
2. Should the read-only Time & region controls remain focusable (`aria-disabled`) per the spec's stated intent, or is the current native-`disabled` (out-of-tab-order) behavior the accepted final state?
