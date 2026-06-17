# Validation: 0013 - Workspace Activity Feed

Source spec: `./docs/specs/0013-workspace-activity-feed.md`
Task dir: `./docs/tasks/0013-workspace-activity-feed/` (01–10)

## Status

- Implementation status: **Complete**
- Confidence: **High**
- Risk level: **Low** (one **Medium-severity** data-consistency bug: CQ-1)

Verification: typecheck/lint/unit PASS; `apps/api` integration PASS incl. `workspace-activity.integration.test.ts` (default/include/viewer-scoped/actor/type/window/invalid/pagination/FORBIDDEN/isolation) + helper unit tests. Authorization, isolation, and read-time custom-field redaction are solid (the redaction exceeds spec). The one real defect is a **keyset cursor microsecond-truncation** that can silently drop rows at page boundaries (CQ-1, confirmed).

## Scope reviewed

Backend `activity/queries/workspace-activity.ts`, `helpers/{connection,workspace-feed-cursor,workspace-feed-query,workspace-feed-access,custom-field-audit-redaction}.ts`, `mapper.ts`, `fields.ts`; `activity-log.repo.ts` + `activity-log/workspace-feed.ts`; `core/activity/metadata.ts`; `members/access.ts`; `permissions.constants.ts`; dashboard `routes/.../activity.tsx`, `modules/activity/{api,lib,components}/*`, `components/shell/sidebar-nav.tsx` + `SidebarNav.stories.tsx`, `lib/permissions.ts`; `i18n/{workspace-activity,shell}.ts`; tests above.

## Spec/task implementation matrix

| Item | Status | Evidence | Notes |
|---|---|---|---|
| AC1: `workspaceActivity` scoped to caller's workspace, newest-first | Implemented | `workspace-activity.ts:20-56`; repo `desc(createdAt),desc(id)`; `workspace_id` eq | |
| AC2: default `event_id IS NULL`; `includeEventScoped` expands to accessible events | Implemented | resolver :31-45; `workspace-feed-access.ts:19-54` (role ∪ memberships); test:67-130 | |
| AC3: actor/type/since/until; `since>=until → INVALID_INPUT` | Implemented | `parseFilter:58-93`; since gte / until lt; test:155-227 | spec test plan also says "since==until → no rows" (contradiction — DIFF-2) |
| AC4: cursor `{createdAt,id}` base64 + tie-break | **Partial** | `workspace-feed.ts:57-84,157-168` | correct shape/tie-break but ISO truncates microseconds (CQ-1) |
| AC5: FORBIDDEN without `activity.view`; NOT_FOUND non-member | Implemented | `requireWorkspacePermission`; `access.ts:120-136`; test:292-324 | anti-enumeration |
| AC6: sidebar Activity entry only with `activity.view` | Implemented | `sidebar-nav.tsx:79-86` | story mock uses wrong key (CQ-2) |
| AC7: /activity filter row + grouped timeline + Load more | Implemented | `activity.tsx`; `workspace-activity-view.tsx`; `activity-grouping.ts` | route is `activity.tsx` (flat); module `modules/activity` (DIFF-1) |
| AC8: actor → member drawer; targets navigate | **Partial** | inline links for actor/event/attendee | no whole-row Enter/Space activation (DIFF-3); role target not a dedicated link |
| AC9: no new activity types / mutations | Implemented | read-only `module.ts` | |
| AC10: copy under `workspaceActivity.*` | Implemented | registered namespace | |
| Task02: scope helper | **Different** | `resolveWorkspaceActivityEventScope` returns `{includeAllWorkspaceEvents, accessibleEventIds[]}` | equivalent to spec's "all-events"|Set; excludes soft-deleted roles (DIFF-4) |
| Custom-field value read-time redaction per event | Implemented | `custom-field-audit-redaction.ts`; resolver :49-53 | exceeds spec (defense-in-depth) |
| Workspace isolation in field resolvers | Implemented | `fields.ts:17-47` (event `event.view`; targetAttendee ws-check) | |
| Dashboard pure-helper tests | **Partial** | `activity-search.test.ts`, `activity-grouping.test.ts`, `activity-feed.test.ts` | spec's `serialize-filters.test.ts`/`activity-error-map.test.ts` don't exist (DIFF-5) |

## Implementation vs spec differences

- **DIFF-1 — Shared `modules/activity` module + flat `activity.tsx` route** (not `modules/workspaces/activity/route.tsx`); members imports the promoted helpers. *Spec outdated.*
- **DIFF-2 — `since==until → INVALID_INPUT`** (spec test plan also says "no rows" — internally contradictory). *Spec outdated* — implementation consistent + tested.
- **DIFF-3 — Inline links instead of whole-row Enter/Space activation.** *Spec outdated / better a11y* — see Open Q.
- **DIFF-4 — Scope helper returns `{includeAllWorkspaceEvents, accessibleEventIds}` + excludes soft-deleted roles.** *Spec outdated* — stricter.
- **DIFF-5 — Test file/function names differ** (`serializeWorkspaceActivitySearch` in `activity-search.test.ts`); no `activity-error-map.test.ts`. *Spec outdated.*

## Code quality findings

### Critical / High — none.

### Medium
- **CQ-1 (bug, *verified*) — Keyset cursor truncates microsecond timestamps → can silently drop rows.** `created_at` is `timestamptz` (Postgres default precision 6 / microseconds); the cursor encodes `createdAt` via `toISOString()` (milliseconds). The keyset WHERE compares the microsecond-precise column against a ms-truncated parameter, so a row sharing the cursor's millisecond but with a larger microsecond fraction sorts *after* the cursor under DESC (not on page 1) yet fails both keyset branches on page 2 → **never appears on any page**. `workspace-feed.ts:57-66,157-168`; schema `activity-log.ts` (no precision). **Verified** end-to-end. **Impact:** under same-millisecond inserts (bursts / multiple activity rows per transaction sharing `now()`), the **audit** feed can silently omit rows — undermining the feature's purpose. Low probability, real. **Rec:** make the cursor lossless (encode microsecond epoch / read the raw column value, compare against the same expression) or align column precision; add a sub-millisecond pagination test. Medium refactor.

### Low
- **CQ-2 (bug, *verified*) — SidebarNav story mock uses `workspace.activity.view`** but the real key is `activity.view`, so the Activity nav item is never rendered in any story state (silent component-coverage gap for a new nav entry). `SidebarNav.stories.tsx:15`. **Rec:** fix the mock key. Small change.
- **CQ-3 (performance) — `totalCount` COUNT(*) runs on every page** (spec said first-page-only; UI drives Load-more off `hasNextPage`). `activity-log.repo.ts:53-69`. **Rec:** skip the count when `cursor` is non-null. Small change.
- **CQ-4 (security, *verified*) — Input parsing runs before authorization.** `parseActivityConnectionFirst/Cursor/parseFilter` execute before `requireWorkspacePermission` (`workspace-activity.ts:23-30`), so a session-but-non-member caller can distinguish INVALID_INPUT from the authz outcome. The codebase convention (`workspaceMembers`) authorizes first. Low (only generic input validation leaks). **Rec:** reorder authz before parsing. Small change.
- **CQ-5 (error-handling, → SEC-4) — `actorUserIds` not UUID-validated** before `inArray(activityLog.actorUserId, ...)` (a uuid column), so a non-UUID value can surface as a DB cast error (500) instead of INVALID_INPUT. `workspace-activity.ts:64-67`. **Rec:** validate each as a UUID. Small change.

## Test coverage findings

- **Existing:** comprehensive `workspace-activity.integration.test.ts` + helper unit tests (cursor round-trip, scope helper 3 cases, query builder, connection bounds) + dashboard search/grouping tests + write-time metadata-redaction hardening test.
- **Missing:** **sub-millisecond pagination test** to expose CQ-1; `actorUserIds` length-cap (>50) → INVALID_INPUT; non-UUID `actorUserId` behavior (CQ-5); custom-field-value redaction surfacing through `workspaceActivity` for a viewer lacking `guestlist.custom_fields.view`; dashboard FORBIDDEN→toast+redirect mapping (logic is inline in `activity.tsx`, not a pure helper).
- **Weak:** pagination test pins all rows to one ms-precision literal, so it can't catch CQ-1.
- **Recommended:** the microsecond pagination test (locks the CQ-1 fix); actor-cap + non-UUID tests; redaction-through-feed test; extract FORBIDDEN handling into a testable helper.

## Dead code and duplication

- Duplication: `groupActivityByPeriod` re-exported via `activity-feed.ts`; one redundant grouping assertion (low). `workspace-feed-cursor.ts`/`workspace-feed-query.ts` are thin re-export shims over `@runsheet/database` — deliberate boundary indirection, keep.

## Readability, comments, and JSDoc

- `workspace-activity.ts:31-36` — extract a named `WORKSPACE_ONLY_EVENT_SCOPE` constant (or comment) for the default scope literal.
- `workspace-feed.ts:57-66` — `encodeWorkspaceActivityCursor` JSDoc says "opaque base64" but omits the ms-precision lossiness (root of CQ-1); document the precision contract.

## Security, permissions, and data consistency

- **SEC-1 (authorization) — Low:** permission gate enforced server-side, but parsing precedes it (reorder — CQ-4). Leaked signal is generic input validation only.
- **SEC-2 (workspace-isolation) — Low/positive:** `workspace_id` eq at the row query + relation-field re-checks (event `event.view`, targetAttendee ws-match); cross-ws → NOT_FOUND (tested).
- **SEC-3 (external-access) — Low/positive:** `includeEventScoped` visibility computed from the caller's own role∪membership union, excludes soft-deleted roles → a Check-in Staff member can't widen access via the toggle; metadata denied at write, custom-field values redacted per-event on read.
- **SEC-4 (validation) — Low:** `actorUserIds` not UUID-validated (CQ-5) → potential 500 instead of clean INVALID_INPUT.

## Recommended action plan

1. **Must fix before production:** none (CQ-1 is low-probability but should be scheduled — silent audit-row loss).
2. **Should fix soon:** **CQ-1** (lossless cursor + sub-ms pagination test); CQ-2 (fix Storybook mock key so the Activity nav item is actually covered).
3. **Nice to have:** CQ-3 (first-page-only count), CQ-4 (authorize-before-parse), CQ-5 (UUID-validate actor ids), the missing tests, extract FORBIDDEN handling into a helper.
4. **Spec/documentation updates:** DIFF-1 (module/route layout), DIFF-2 (since==until → INVALID_INPUT), DIFF-3 (inline links vs whole-row activation), DIFF-4 (scope helper signature + soft-deleted-role exclusion), DIFF-5 (test names).

## Open questions for Gijs

> **All open questions resolved 2026-06-17.** Decisions are recorded in [the overall summary](0000-overall-validation-summary.md#resolved-decisions-2026-06-17-owner) (§Resolved decisions); the questions below are retained as the record of what was decided.


1. **CQ-1:** Are same-millisecond activity inserts realistic at your load? If only interactive mutations write activity (rarely sub-ms apart), practical risk is very low; any bulk path writing many rows in one statement (sharing `now()`) raises it. Confirm so we can prioritize the cursor fix.
2. **DIFF-3:** Keep the shipped inline-links approach, or add whole-row Enter/Space activation as the spec's Keyboard section described?
3. **CQ-3:** Does any UI surface need a stable `totalCount` across pages? If not, dropping the per-page count is safe.
