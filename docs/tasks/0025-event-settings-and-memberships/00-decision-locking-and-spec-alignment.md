# 00. Decision locking and spec alignment

## Spec Section

[0025 §Status](../../specs/0025-event-settings-and-memberships.md),
§Implementation Notes, §Permissions, §Validation Rules, §State Transitions,
§Failure States, §Test Plan.

## Objective

Record the human-approved product/security/UX decisions that unblock Tasks
01-11. This task is docs-only: do not implement production code from this file.

## Current Status

**Approved for implementation.** The source spec file still says `draft`, but
human approval has been applied in this task plan. Tasks 01-11 are now eligible
to start in order, subject to their technical dependencies.

Repository inspection and specialist reviews found no reusable Superpowers
workflow beyond
`docs/superpowers/specs/2026-05-12-seeder-workspace-invitations-design.md`.
This pass therefore followed the repo AI playbook plus specialist reviews for
product/spec, security, domain model, backend, frontend, and QA.

## Decision Status Legend

- **Resolved by human approval**: approved in this task-plan update and ready for
  downstream implementation.
- **Resolved by spec**: 0025 already gives a usable deterministic answer.
- **Resolved by existing code pattern**: current implementation or domain docs
  provide the answer and downstream work should preserve or align to it.

## Decision Table

| Decision | Status | Approved decision | Rationale | Affected task files | Acceptance criteria | Required tests |
|---|---|---|---|---|---|---|
| Spec approval / draft status | Resolved by human approval | Treat 0025 as approved for implementation in this task plan. The source spec file may still say `draft`, but the implementation plan is approved to proceed. | Human approval explicitly authorizes implementation after this task-plan update. The draft note remains a source-file status mismatch to clean up later, not an implementation blocker. | All Tasks 01-11 | README states Tasks 01-11 are eligible to start in order. Downstream tasks reference locked Task 00 decisions, not unresolved product questions. | No automated test. Review gate only. |
| General edit backend authorization | Resolved by human approval | Backend requires both `event.settings.manage` and the relevant existing mutation/update permission, such as `event.update`, for Settings -> General writes: `updateEvent`, event-date mutations, event-image upload creation, image set/replace, and image delete. Do not rely on UI-only gating. | Approved least-privilege default. Repo security rules require backend authorization for permission-sensitive behavior, and dashboard edit affordances already require both keys. | 01, 02, 04, 05, 07, 10, 11 | Every General write path uses backend enforcement for both required permissions. No frontend gate is the sole protection for a protected backend mutation. | Backend integration matrix for `event.update` only, `event.settings.manage` only, both keys, neither key, workspace-wide Owner/Admin, event-membership grants, archived/deleted event, and foreign workspace across `updateEvent`, create/update/remove date, and event image paths. Dashboard manual QA for missing each key read-only behavior. |
| Event-role grant escalation prevention | Resolved by human approval | Actor must have `event.members.manage` and may grant only event roles whose permission set is a subset of what the actor is allowed to manage for that event. Apply this to direct `grantEventMembership`. | Approved least-privilege default prevents event membership management from becoming privilege escalation. | 01, 02, 08, 10, 11 | Direct grants fail closed when target role exceeds actor effective event permissions. Owner/Admin workspace-wide event permissions remain able to grant appropriate roles. | Direct grant negative tests for higher-privilege role, cross-workspace role, workspace-scoped role, deleted role, inactive/removed target member, duplicate grant, and foreign workspace. Positive tests for subset grant and Owner/Admin. |
| Invitation event grants escalation prevention | Resolved by human approval | Invitation `eventGrants` use the same grantability/escalation model as direct event membership grants at invite time. Accept-time materialization continues to skip stale archived/deleted event or unavailable role grants without partial-failure errors. Invitations must not become an escalation bypass. | Approved least-privilege default. Direct grants and invitation grants create the same event membership rows and must share security semantics. | 01, 02, 08, 10, 11 | Direct and invitation grants share one documented grantability model. Invite-time and accept-time stale behavior are separately specified. | Invitation tests for higher-privilege event role denial, subset grant success, deleted role, archived event at invite time, event archived before accept, role deleted before accept, duplicate event grants, and inviter permission changes after invite according to locked policy. |
| Self-lockout on event membership revoke/change | Resolved by human approval | Backend denies revoking/changing the actor's own event membership when the result would remove the actor's final effective ability to manage the event/settings, including `event.members.manage` or required settings-management access, unless the actor's workspace role or another event membership still grants the ability. | Approved least-privilege default. Role change is client-side revoke + grant, so the revoke path must fail closed and be deterministic. | 01, 02, 08, 10 | Backend revoke deterministically prevents self-lockout. UI mirrors the backend but is not the boundary. | Backend tests for self final-manager revoke denied, self final-settings-manager downgrade denied, self revoke allowed when workspace role still grants management, self revoke allowed when another event membership preserves management, other-member revoke unaffected, and role-change partial failure handling. Dashboard helper/manual tests for disabled/self-error states if UI filtering is added. |
| Archived event membership policy | Resolved by human approval | Archived events allow membership reads/display only according to membership-list visibility rules. Direct grant, revoke, and role change are denied server-side. Invitation grants for archived events remain rejected at invite time and skipped at accept time if stale. Restoration/editing remains owned by 0028 lifecycle behavior. | Approved least-privilege default aligns membership mutations with archived immutability. | 01, 02, 08, 10, 11 | Archived membership read/write/display/restoration behavior is explicit. UI disables add/change/revoke for archived events and distinguishes read-only archived state from permission denial. | Backend tests for archived grant, revoke, role-change revoke path, eventMemberships read, option queries, invitation invite-time rejection, accept-time stale skip. Manual QA for archived Memberships page matching locked policy. |
| Membership-list visibility | Resolved by human approval | Event-filtered explicit membership lists are manager-only by default. Event-scoped managers can see the memberships needed to administer that event. General settings read remains `event.view`. Do not expose broader workspace membership data than necessary. | Approved least-privilege default. Explicit membership rosters expose access-management information and are part of a management surface. | 01, 02, 08, 10, 11 | Backend and dashboard use manager-only membership-list access. Member option data stays minimal and event-scoped. | Backend tests for `event.view` only denied, `event.members.manage` allowed, unauthenticated/foreign workspace denied, member-only filter still requiring `workspace.members.view`. Manual QA for viewer without manage. |
| Event-scoped role option query | Resolved by human approval | Add or use a dedicated event role option query authorized by `event.members.manage` for the target event when workspace-level role queries are too broad or require excessive permissions. It returns assignable event roles only, filtered by workspace, deleted state, `scope = event`, and the locked grantability rule. | Approved default supports event-scoped managers without granting workspace-wide role visibility. | 01, 02, 08, 09, 10, 11 | Event managers without `workspace.roles.view` can load only the role options needed for event membership management. Viewer/check-in users cannot load options. New SDL/GraphQL documents run codegen in the task that changes them. | Backend option-query tests for authorized event manager, missing `event.members.manage`, missing workspace membership, deleted role excluded, workspace-scoped role excluded, cross-workspace isolation, and higher-privilege role omitted/denied per grantability. Dashboard manual QA for loading/error/no-role states. |
| Event-scoped active-member option query | Resolved by human approval | Add or use a dedicated minimal active-member option query authorized by `event.members.manage` for the target event when workspace-level member queries are too broad or require excessive permissions. It returns active same-workspace members needed for assignment, not full workspace member management data. | Approved default supports event-scoped managers without granting workspace-wide member visibility. | 01, 02, 08, 09, 10, 11 | Event managers without `workspace.members.view` can load assignment candidates. Removed/inactive members are excluded. Option failures are distinct from empty candidate states. | Backend tests for authorized manager, missing `event.members.manage`, cross-workspace isolation, removed/inactive members excluded, existing explicit memberships handled by frontend filtering, and no broad workspace-member fields exposed. Dashboard manual QA for loading/error/empty/stale options. |
| Event membership workspace isolation | Resolved by existing code pattern | Add repository-level `workspaceId` filtering to `eventMemberships.listByFilter` and validate combined `eventId + memberId` filters against the same workspace. | Backend resolvers already authorize event/member ownership, but repo data-access should carry workspace filters for defense in depth, matching repo rules and workspace isolation requirements. | 01, 02, 10, 11 | `eventMemberships` cannot return rows outside the supplied workspace even if filters are mixed or future call sites reuse the repository. Repository remains data-access only. | Integration/repository-path tests for foreign `eventId`, foreign `memberId`, combined mismatched `eventId + memberId`, and authorized same-workspace filters. |
| Date overlap and duplicate semantics | Resolved by human approval | Overlap/duplicate date edits produce a blocking validation error before commit; do not silently merge, overwrite, or create ambiguous date ranges. Backend remains authoritative and rejects overlap races. Duplicate creates a transient verbatim copy of `name`, `isShowDay`, `startsAt`, and `endsAt` with no `id`; because it overlaps, it remains unsaved until timestamps change. Half-open intervals `[startsAt, endsAt)` mean touching boundaries do not overlap. | Approved deterministic default resolves spec wording conflicts and keeps server invariants intact. | 03, 05, 06, 07, 10 | Invalid/overlapping draft rows never reach the server. Backend continues to reject overlap races. | Dashboard helper tests for half-open overlap, adjacent rows allowed, self row excluded, duplicate no id and verbatim fields, overlap blocks commit, banner precedence. Existing backend overlap/adjacent tests remain. Manual QA for duplicate blocking and correction. |
| Last-date removal rules | Resolved by human approval | Only persisted rows count. Stored `status = active` events cannot remove the last persisted date. `draft` events may reach zero dates. Archived/deleted events are already non-editable before last-date logic. Transient draft rows never make a single persisted row removable. | Approved default matches existing backend behavior and clarifies "operational" as stored `active` for this feature. | 03, 05, 06, 07, 10 | Helper and UI wording use `active`/persisted-row semantics, not ambiguous transient row counts. Race failures map to inline last-date error. | Existing backend tests for active last-date and draft behavior. Dashboard helper tests for persisted vs transient rows, active vs draft status, hidden remove on single active persisted row, and race error mapping. |
| Quick-add chip label storage | Resolved by human approval | Store chip labels as snapshotted free text in `event_dates.name` at creation time; `+ Other` stores `null`; only `+ Show day` sets `is_show_day = true`; no `kind` enum and no translation key is stored. Historical labels are not recalculated when copy/locales change. | Approved default avoids historical label drift while respecting `event_dates.name` as optional free text. | 03, 06, 07, 09, 10 | Tests assert snapshotted label behavior and unknown-kind fallback. No DB enum/column is added. | Dashboard helper tests for each chip, `other = null`, only Show day sets boolean true, unknown kind fallback, and snapshot/free-text behavior. |
| Description/location clear-to-null | Resolved by spec | Dashboard autosave trims values and converts empty or whitespace-only description/location to `null` at the autosave boundary. Backend validation limits remain description <= 2000 and location <= 255. | Spec explicitly assigns empty-string normalization to the dashboard autosave boundary. Current validation supports nullable values but does not transform empty strings to null. | 02, 03, 04, 07, 10 | Clearing either field persists `null`; unchanged trimmed values are noops; invalid lengths do not submit. | Dashboard helper tests for trim/noop, whitespace-to-null, max-length invalid, and post-save action `none`. Backend regression tests for nullable persistence and max-length rejection. |
| Autosave and date save-state failure behavior | Resolved by spec | Basics autosave keeps dirty values visible on server/network/FORBIDDEN errors and shows inline field/root errors. Date rows keep dirty values visible after failed update; successful mutation followed by refresh failure is surfaced as stale refresh/network state without pretending a failed mutation. `useEventDates` coalesces refreshes and protects stale slug/context. | Spec failure states and v2 refresh coalescing require these behaviors, but current hook has one `fetching` flag and immediate refresh per mutation. | 03, 04, 05, 07, 10 | Page-level save tag aggregates basics and date pending state; it never says Saved while any field/row mutation is in flight. Optionally records stale refresh errors separately from mutation failures. | Dashboard pure helper tests for save-state aggregation/debounce if extracted. Manual QA for network failure, server validation failure, permission denied after stale permissions, retry after correction, burst date updates, and slug navigation while refresh is pending. |
| No database migration | Resolved by spec | No migration for 0025 as currently scoped. Existing schema already has `events.description`, `events.location`, `event_dates.name`, `event_dates.is_show_day`, and `event_memberships`. | Spec Data Model Changes says none; repository inspection confirms the fields/tables exist. Backend/API changes may still be required for authorization and option queries. | 01, 02, 03, 11 | No `packages/database/migrations/` changes unless implementation discovers an actual schema gap requiring a new approved migration task. | `pnpm db:check` only if schema/migration files change; otherwise final verification records no DB drift command required. |
| Revoke activity metadata | Resolved by existing code pattern | Keep existing activity type `event.membership_revoked`, but capture safe `workspace_membership_id`, `role_id`, and `event_id` before deleting the membership row. Do not include secrets, tokens, raw URLs, or storage keys. | Activity docs require auditable membership changes and existing grant activity already stores safe member/event/role identifiers. Current revoke activity records only the deleted row id, which is weak once the row is hard-deleted. | 01, 02, 10, 11 | Revoke activity remains existing type, is written transactionally with deletion, and includes safe identifiers sufficient for audit/history. | Backend tests for revoke activity metadata shape and denylist safety. |
| Shell archived banner boundary | Resolved by spec | 0025 removes only the General page-owned standalone archived notice and v1 Status block. The 0024 shell archived badge/banner remains out of scope. | Spec says lifecycle/status header is owned by 0024 and General uses an inline Event basics alert. Current shell imports `EventArchivedBanner`; removing shell behavior would expand scope. | 07, 09, 10 | General page has Event basics inline archived alert and no page-owned standalone archived notice. Shell archived indicator remains. | Manual QA for archived General page. `rg` cleanup checks must not delete shell-owned banner imports. |
| Backend regression testing despite spec saying backend none | Resolved by human approval | Backend regression tests are required despite the spec's "Backend: none" wording. Security and permission behavior must be covered by tests. | Approved default. Backend is the authorization boundary, and Task 01 introduces security hardening even without data model changes. | 01, 02, 10, 11 | Backend hardening has focused integration coverage before dashboard work depends on it. | Targeted API integration tests for updateEvent fields, date invariants, membership invariants, workspace isolation, invitation grants, activity metadata, and locked permission policy. |

## Implementation Blockers That Remain

No product-decision blockers remain for Tasks 01-11. Implementation may begin in
task order. Remaining dependencies are technical dependencies documented in the
task files.

The source spec file still says `draft` and contains older wording such as
"Backend: none" and non-blocking overlap/chip-label contradictions. Human
approval in this task plan supersedes those task-planning blockers for
implementation. A later docs cleanup may update the source spec to match this
decision log, but that cleanup is not required before starting Task 01.

## Downstream Dependency Notes

- **Task 01** owns backend enforcement for the approved security defaults:
  General dual-key authorization, grantability, invitation grants, self-lockout,
  archived membership policy, option queries, workspace filtering, and revoke
  activity metadata.
- **Task 02** must add backend regression/negative tests for every approved
  backend decision before frontend work depends on it.
- **Tasks 03-07** depend on approved date overlap, last-date, chip, autosave, and
  archived General behavior.
- **Task 08** depends on approved membership visibility, archived membership,
  option-query, grantability, and self-lockout behavior.
- **Task 09** stays after UI string changes and any SDL/GraphQL document changes.
  If SDL/documents/routes change earlier, codegen happens in the task that made
  the generating change; Task 09 runs cleanup/drift checks.
- **Tasks 10-11** must execute the exact verification commands from their task
  files, or record skipped commands with concrete prerequisites such as missing
  `TEST_DATABASE_URL`.

## Acceptance Criteria For Task 00

- The decision table above records human approval for the listed defaults.
- README and downstream tasks state that Tasks 01-11 are eligible to start in
  order.
- Remaining follow-ups are labeled non-blocking.
- No production code, generated files, migrations, or files outside
  `docs/tasks/0025-event-settings-and-memberships/` are changed during this pass.

## Testing Requirements

- No automated tests are required for this docs-only Task 00 update.
- Do not run codegen for Task 00.
- Run `pnpm ai:check` only if AI agent definitions or workflow docs are edited.

## Files Likely Affected Later

Docs, optional later cleanup:

- `docs/specs/0025-event-settings-and-memberships.md`, to align source-spec
  wording with this approval record.

Backend, during Tasks 01-02:

- `apps/api/src/modules/events/mutations/update-event.ts`
- `apps/api/src/modules/events/mutations/create-event-date.ts`
- `apps/api/src/modules/events/mutations/update-event-date.ts`
- `apps/api/src/modules/events/mutations/remove-event-date.ts`
- `apps/api/src/modules/events/mutations/grant-event-membership.ts`
- `apps/api/src/modules/events/mutations/revoke-event-membership.ts`
- `apps/api/src/modules/events/queries/event-memberships.ts`
- `apps/api/src/modules/workspaces/invitations/event-grants.ts`
- `apps/api/src/modules/files/mutations/create-file-upload.ts`
- `apps/api/src/modules/files/mutations/set-event-image.ts`
- `apps/api/src/modules/files/mutations/delete-file.ts`
- `packages/database/src/repositories/event-memberships.repo.ts`
- `apps/api/schema/event.schema.graphql`, for the approved event-scoped option
  queries if existing SDL is insufficient.

Dashboard, once backend decisions are implemented:

- `apps/dashboard/src/lib/permissions.ts`
- `apps/dashboard/src/modules/events/lib/event-settings-autosave.ts`
- `apps/dashboard/src/modules/events/lib/event-date-form.ts`
- `apps/dashboard/src/modules/events/lib/event-date-chip.ts`
- `apps/dashboard/src/modules/events/api/use-event-dates.ts`
- `apps/dashboard/src/modules/events/components/event-general-settings-page.tsx`
- `apps/dashboard/src/modules/events/components/event-memberships-page.tsx`
- `packages/i18n/src/locales/en/events.ts`

## Handoff Notes

Task 00 is now the formal human-approval record for the implementation plan.
Tasks 01-11 may begin in order without further product-decision unblocking.
