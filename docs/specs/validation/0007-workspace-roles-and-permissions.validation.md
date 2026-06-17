# Validation: 0007 - Workspace Roles and Permissions

Source spec: `./docs/specs/0007-workspace-roles-and-permissions.md`
Task dir: `./docs/tasks/0007-workspace-roles-and-permissions/` (01–13)

## Status

- Implementation status: **Complete**
- Confidence: **High**
- Risk level: **Low**

Verification: typecheck/lint/unit PASS; `apps/api` integration PASS incl. `roles/resolvers.integration.test.ts` (13 cases), `roles/custom-event-roles.integration.test.ts`, `roles/{guards,permissions,assignability}.test.ts`, `members/resolvers.integration.test.ts:173` (escalation guard). System-role immutability is defended at both resolver and SQL layers; privilege-escalation guards exist on both assign paths (stronger than spec). Findings are Low; the one verified bug (CQ-3) is a narrow consistency window.

## Scope reviewed

Backend `workspaces/roles/{guards,permissions,assignability,mapper,names,patches,activity,fields}.ts`; `workspaces/mutations/{create,update,delete,restore}-role.ts`, `update-role-permissions.ts`, `update-workspace-member-role.ts`; `workspaces/queries/{roles,role,permission-catalog}.ts`; `events/memberships/grantability.ts`; `core/permissions/permissions.constants.ts`; `packages/validation/operational-event-permissions.ts`; `loaders/roles.ts`; `roles.repo.ts` + `schema/roles.ts`; pagination helpers in `workspace-memberships/role-assignments.ts`, `event-memberships.repo.ts`, `workspace-invitations/connection.ts`; dashboard roles module; tests above.

## Spec/task implementation matrix

All 13 tasks + ACs **Implemented**, except Task 12 **Partial** (test gaps) and AC11 restore implemented-but-untested. Highlights:

| Item | Status | Evidence |
|---|---|---|
| Task 01: 4 read-only Role SDL fields + connections | Implemented | `workspace.schema.graphql:63-103` |
| Task 02: repo batch helpers + DataLoader keyed `{workspaceId,roleId}` | Implemented | `loaders/roles.ts:11-49` (scope-aware, cacheKeyFn includes scope) — prevents system-role cross-ws leakage |
| Task 05: create + duplicate (copied perms, scope lock, deleted-source gate) | Implemented | `role-create-drawer.tsx:91-178` |
| Task 07: permission editor (replace-set, filter chips, scope filter) | Implemented | `role-detail-permissions-tab.tsx`; `scope-aware-key-filter.ts` |
| Task 10: soft-delete (two-branch) + restore | Implemented | `delete-role-branch.ts`; `delete-role.ts:30-44` (lock+assert in tx) |
| AC8: permission save rejects unknown/dup/scope/empty-with-assignments | Implemented | `roles/permissions.ts:31-58`; re-validated in tx |
| AC11: restore rejects case-insensitive name conflict | Implemented (untested) | `restore-role.ts:30-34` (TEST-2/CQ-4) |
| AC15: system-role mutations rejected at backend (resolver + SQL) | Implemented | repo `isSystem=false` guards; test:221 |
| AC19: permission denominator computed at read time | Implemented | `role-permission-count.ts` + `permissionCatalog` |
| Query.permissionCatalog signature | **Different** | `permissionCatalog(workspaceId)` + gated (DIFF-1) |
| Escalation guard stance | **Different** | guards already exist on both assign paths (DIFF-2) |

## Implementation vs spec differences

- **DIFF-1 — `permissionCatalog(workspaceId)` is gated by `workspace.permissions.view`** (NOT_FOUND to non-members), vs the spec's argless query. *Spec outdated* — the gated form is a security improvement (anti-enumeration). Update §API.
- **DIFF-2 — Privilege-escalation guards already exist on both assign paths** (`assertCallerCanAssignWorkspaceRole`, `assertCallerCanGrantEventRole`), contradicting the spec's "no escalation guard added" note. *Spec outdated* — code is stricter. Update the §Privilege escalation section.
- **DIFF-3 — Assignment lists order by `(createdAt,id)`**, not by name/event-name as the spec wording suggests. *Both acceptable* — stable cursor pagination achieved. Align spec wording or change ordering.
- **DIFF-4 — Single optional-segment drawer route** instead of discrete route files. *Both acceptable* — resolved URLs match the spec's path shapes.
- **DIFF-5 — `mapCreateRoleError` doesn't map the three permission-key error branches** (falls through to generic). *Both acceptable* — the create form filters cross-scope keys on scope change so these shouldn't surface; add the branches for parity if desired.

## Code quality findings

### Critical / High — none.

### Medium
- **CQ-1 (duplication) — Dashboard hardcodes the 38-entry event-eligible key set** (`scope-aware-key-filter.ts:7-45`) instead of importing the authoritative `OPERATIONAL_EVENT_PERMISSION_KEYS` from `@runsheet/validation` (already a dashboard dep). They match today but can silently drift → UI offers a key the backend rejects, or hides a key it accepts (defense-in-depth only; backend authoritative). **Rec:** import the canonical set, delete the literal + its test fixture. Small change.

### Low
- **CQ-2 (duplication) — Offset cursor encode/decode duplicated byte-for-byte in 3 repos** (`role-assignments.ts:172-192`, `event-memberships.repo.ts:243-263`, `workspace-invitations/connection.ts:58-78`). **Rec:** extract a shared `cursor.ts` helper. Small change.
- **CQ-3 (bug, *verified*) — `update-role` lacks the in-tx lock+recheck** that `update-role-permissions`/`delete-role` use: it checks isSystem/deletedAt/permission BEFORE the tx, then `updateCustom` runs inside without re-read/lock. **Verified:** `updateCustom`'s SQL predicate (`roles.repo.ts:130`) is `and(eq(id), eq(isSystem,false))` and **omits `isNull(deletedAt)`** (unlike `updatePermissions`), so a concurrent `delete-role` between pre-check and write lets `updateCustom` mutate name/description on a now-soft-deleted role. The name-uniqueness-race clause was *refuted* (the partial unique index makes the write fail atomically). Low impact (stray edit on a soft-deleted row; no authz/isolation breach). **Rec:** minimal fix — add `isNull(roles.deletedAt)` to `updateCustom`'s WHERE (mirror `updatePermissions`); full lock+recheck parity optional. Small change.
- **CQ-4 (error-handling) — `restore-role` doesn't map the `clearDeletedAt` unique-violation to CONFLICT** (`create-role` wraps with `mapUniqueViolation`). A concurrent same-name restore surfaces a raw 500 instead of the documented `role_name_conflict_on_restore`. `restore-role.ts:30-46`. **Rec:** wrap with `mapUniqueViolation→CONFLICT`. Small change. *(Same pattern as 0001 CQ1.)*
- **CQ-5 (error-handling) — Mutation error mapping matches backend message strings** despite stable `details.code` (`UNKNOWN_PERMISSION`/`CROSS_SCOPE_PERMISSION`/`EMPTY_ASSIGNED_ROLE`) being available. `role-error-map.ts:33-57`. **Rec:** map on `details.code`, keep message matching only as fallback. Small change.

## Test coverage findings

- **Existing (strong):** `roles/resolvers.integration.test.ts` (13 cases incl. cross-ws leakage, system-role FORBIDDEN across all endpoints, deleteRole CONFLICT, empty-set, canonical metadata, permissionCatalog anti-enumeration), `custom-event-roles.integration.test.ts`, `{guards,permissions,assignability}.test.ts`, and a co-located test for every dashboard `roles/lib/*.ts`.
- **Missing:** **no `restoreRole` integration test at all** (happy path clears `deleted_at` + records `role.restored`; AC11 name-conflict CONFLICT) — spec Test Plan explicitly lists it; **no `role.updated` `{field:{from,to}}` metadata assertion** (only created/permissions_changed asserted); **no SQL-statement-count batching assertion** (Task 02 required ≤3 statements for N≥5 roles).
- **Weak:** the `permissions_changed` metadata test doesn't explicitly assert the absence of a full final permission-key list (spec: "do NOT include the full final list").
- **Recommended:** restoreRole happy + conflict integration tests; updateRole `role.updated` metadata test; the Task-02 SQL-count assertion; an explicit negative assertion for the permission-key array.

## Dead code and duplication

- Duplication: hardcoded event-key set (CQ-1); offset-cursor helpers ×3 (CQ-2).

## Readability, comments, and JSDoc

- Covered by CQ-3/CQ-4/CQ-5 recommendations (lock/recheck, mapUniqueViolation, code-based error mapping).

## Security, permissions, and data consistency

All **Low / positive**:
- **SEC-1 (workspace-isolation):** role assignment read fields scoped to the active workspace even though system rows are global (`roles/fields.ts`; mapper carries `workspaceContextId` separately; loaders key by `workspaceId:roleId`); cross-ws leakage tested.
- **SEC-2 (authorization):** every read/mutation gated; system-role immutability defended in depth (resolver guards + repo `isSystem=false`/`deletedAt IS NULL` SQL predicates).
- **SEC-3 (external-access):** escalation guards on both assign paths exceed spec (DIFF-2).
- **SEC-4 (data-consistency):** tokenHash stripped in `assignedInvitations`; role activity metadata is ids/scope/counts/diffs only.
- **SEC-5 (transaction):** activity in same tx for all five role mutations; delete + permissions lock memberships before re-validating. (update-role is the lone non-locking exception — CQ-3.)

## Recommended action plan

1. **Must fix before production:** none.
2. **Should fix soon:** CQ-1 (import canonical `OPERATIONAL_EVENT_PERMISSION_KEYS` in the dashboard filter); add `restoreRole` integration tests (the only spec-required behavior with zero coverage).
3. **Nice to have:** CQ-3 (add `isNull(deletedAt)` to `updateCustom` WHERE), CQ-4 (mapUniqueViolation on restore), CQ-5 (code-based error mapping), CQ-2 (shared cursor helper), `role.updated` metadata test + Task-02 SQL-count assertion.
4. **Spec/documentation updates:** DIFF-1 (gated permissionCatalog), DIFF-2 (escalation guards exist), DIFF-3 (assignment ordering), DIFF-5 (create-role error parity).

## Open questions for Gijs

> **All open questions resolved 2026-06-17.** Decisions are recorded in [the overall summary](0000-overall-validation-summary.md#resolved-decisions-2026-06-17-owner) (§Resolved decisions); the questions below are retained as the record of what was decided.


1. **DIFF-3:** Should assignment lists sort by `(createdAt,id)` (current, stable-cursor) or by name/event-name as the spec wording suggests? Purely a UX/spec-wording choice.
2. **CQ-3:** Confirm the minimal fix (add `isNull(deletedAt)` to `updateCustom`'s WHERE) is acceptable vs. full lock+recheck parity for `update-role`. *(Recorded as a finding; no code change made.)*
