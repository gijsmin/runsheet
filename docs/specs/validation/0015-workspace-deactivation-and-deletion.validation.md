# Validation: 0015 - Workspace Deactivation and Deletion

Source spec: `./docs/specs/0015-workspace-deactivation-and-deletion.md` (deactivation-only MVP)
Task dir: `./docs/tasks/0015-workspace-deactivation-and-deletion/` (01–15)

## Status

- Implementation status: **Complete**
- Confidence: **High**
- Risk level: **Low**

Verification: typecheck/lint/unit PASS; `apps/api` integration PASS incl. `deactivation.integration.test.ts` (8 cases) + `deactivate-workspace.test.ts`. Owner-only enforcement is exemplary defense-in-depth (catalog exclusion + assignment guard + system-role assert); deactivated-workspace access blocking is enforced at `resolveMembershipAccess` (broader than the spec's stated guard point). All findings Low.

## Scope reviewed

Backend `workspaces/members/access.ts`, `helpers/assertions.ts`, `mutations/{deactivate,restore}-workspace.ts`, `queries/restorable-workspace.ts`, `mutations/{leave-workspace,transfer-workspace-ownership}.ts`, `invitations/.../accept-workspace-invitation.ts`, `auth/oauth/invitation-accept-flow.ts`, `workspace/{activity,fields}.ts`, `core/permissions/{permissions,roles}.constants.ts`, `roles/{assignability,permissions}.ts`; `workspaces.repo.ts` + `schema/workspaces.ts`; `packages/email/templates/workspace-deactivated.tsx` + `definitions.ts` + `preferences/catalog.ts`; dashboard `$workspaceSlug.closed.tsx`, `deactivate-workspace-dialog.tsx`, `danger-zone-section.tsx`, `settings/lib/*`, `workspace-switcher.tsx`, `storage.ts`, `index-redirect.ts`, `workspace-picker.tsx`; domain docs; tests above.

## Spec/task implementation matrix

All AC1–AC18 + permission/email/event-status rows **Implemented**, except AC16 **Partial** (test gaps). Highlights:

| Item | Status | Evidence |
|---|---|---|
| AC1/AC2: deactivate/restore Owner-only mutations | Implemented | `deactivate-workspace.ts:20-33`; `restore-workspace.ts:17-23` |
| AC3: deactivated ws rejects all ws-scoped mutations except restore; NOT_FOUND cross-ws, FORBIDDEN non-Owner | Implemented | `access.ts:62-67,97-102` (`assertWorkspaceActive`); test:362-417 |
| AC4: `deactivated_at`/`deactivated_by` columns; no status enum | Implemented | `schema/workspaces.ts:31-37`; migration :571-572,667 |
| AC5: `workspace.deactivated`/`restored` canonical types; no `hard_deleted` | Implemented | `core/activity/types.ts:10-11`; `activity.ts:65-113` |
| AC6: activity in same tx as state change | Implemented | `deactivate-workspace.ts:36-57`; `restore-workspace.ts:26-54` |
| AC7: member emails best-effort; failure doesn't roll back; actor excluded | Implemented | `deactivate-workspace.ts:103-151`; `deactivate-workspace.test.ts:23-88` |
| AC8: acceptInvitation rejects deactivated → revokes `workspace_deactivated` | Implemented | accept helper :52-72; test:491-538 | throws `WORKSPACE_DEACTIVATED` (more specific than spec's INVALID_INPUT — DIFF-2) |
| AC9: leave/transfer reject on deactivated | Implemented | both via `resolveMembershipAccess`; test:399-417 |
| AC10: Deactivate Owner-only + typed-name confirm | Implemented | `danger-zone-section.tsx`; `deactivate-workspace-dialog.tsx` | matcher doesn't trim ws name (CQ-2) |
| AC11: after deactivation refetch bootstrap + redirect + banner | Implemented | `use-deactivate-workspace.ts:18-39`; `workspace-picker.tsx:86-92` |
| AC12: switcher shows deactivated to Owner-of-record only; recent-boot never auto-redirects in | Implemented | `workspace-switcher.tsx:101-137`; `storage.ts:25-33`; `index-redirect.ts:35-59` |
| AC13: /closed renders only for Owner of deactivated ws; others 404 | Implemented | `$workspaceSlug.closed.tsx:28-42`; `restorableWorkspace` Owner-of-record check |
| AC14: slug preserved while deactivated; no reuse | Implemented | test:540-554 (SLUG_TAKEN) |
| AC17: no `workspace.delete` key; no status enum | Implemented | catalog + schema confirm |
| Permissions Owner-only + excluded from custom roles | Implemented | `roles.constants.ts:15-26`; `permissions.constants.ts:129-136`; assignability guard |
| AC16: backend + dashboard tests | **Partial** | test gaps (restore idempotency, restorableWorkspace edge cases) |

## Implementation vs spec differences

All **non-defects** (better/clearer than spec):

- **DIFF-1 — Deactivation check lives in `resolveMembershipAccess`/`resolveGraphQLMembershipAccess`, not inside `requireWorkspacePermission`** as spec D8/task 03 stated. *Spec outdated* — strictly broader (covers leave/transfer which bypass `requireWorkspacePermission`); task 06's claim that those call `requireWorkspacePermission` is inaccurate.
- **DIFF-2 — Accept throws `WORKSPACE_DEACTIVATED`** (dedicated code), not INVALID_INPUT. *Spec outdated* — clearer; invitation still revoked with reason `workspace_deactivated`.
- **DIFF-3 — `deactivateWorkspace` passes `allowDeactivated:true`** then relies on `deactivateIfActive` for `WORKSPACE_ALREADY_DEACTIVATED` idempotency. *Both acceptable* — Owner authz still fully enforced; the conditional update is the idempotency source.
- **DIFF-4 — `input.reason` is never read** (resolver destructures only `workspaceId`); the documented 500-char validation is absent. *Both acceptable* — reason is never persisted/logged/returned. Add the validation for forward-compat or note "accepted-and-ignored" in the spec.
- **DIFF-5 — Migration squashed into `0000_breezy_siren.sql`** (no `0003_amusing_korath.sql`). *Spec/task audit-note outdated.*

## Code quality findings

### Critical / High / Medium — none.

### Low
- **CQ-1 (error-handling) — `restorableWorkspace` resolver swallows only FORBIDDEN → null**, rethrowing NOT_FOUND; correct (non-member/cross-ws → NOT_FOUND; active-member-non-Owner → null) but the contract is implicit on `assertWorkspaceOwnerSystemRole`/`assertWorkspaceAccessPermission` throwing FORBIDDEN. `restorable-workspace.ts:15-26`. **Rec:** add a comment documenting which codes map to null vs propagate; consider an explicit allowlist. Small change.
- **CQ-2 (readability) — Typed-name confirm trims the input but not the workspace name** (`isWorkspaceDeactivateConfirmationValid`); a name with leading/trailing whitespace could never satisfy the gate. `deactivate-workspace-confirmation.ts:1-6`. Near-zero impact (names trimmed at creation; client-only gate). **Rec:** `workspaceName.trim().toLocaleLowerCase()`. Small change.
- **CQ-3 (performance) — `enqueueWorkspaceDeactivatedEmails` loads all recipient users into memory in one batch** inside the deactivation tx (`deactivate-workspace.ts:113-142`). Fine for MVP; at scale a large active-member list lengthens the lock window on the workspaces row. **Rec:** acceptable for MVP; move enqueue out of the tx or paginate if membership counts grow. Medium refactor (future).

## Test coverage findings

- **Existing (strong):** `deactivation.integration.test.ts` (Owner happy path + data preserved + event stays active + activity metadata `{}` + member email + actor excluded + free-plan-no-billing; paid → one cancel action + idempotent second deactivate; already-canceling → no action; non-Owner FORBIDDEN / unauth; deactivated-ws read/mutation matrix → NOT_FOUND; accept → WORKSPACE_DEACTIVATED + revoke; slug reserved; restore doesn't reactivate billing); `deactivate-workspace.test.ts` (commit despite enqueue rejection; Owner-system-role required even with a custom role; billing via outbox); permission-constants test; dashboard helper tests.
- **Missing (spec/task-listed):** `restoreWorkspace` → `WORKSPACE_NOT_DEACTIVATED` on an active workspace (idempotent restore retry); `restorableWorkspace` → null for Owner-of-record on an active ws; `restorableWorkspace` cross-ws → NOT_FOUND; the new activity types added to the shared `expectNoSensitiveActivityMetadata` representative set (write-time guard still enforces it).
- **Weak:** restore assertion checks only `previously_deactivated_by`, not `previously_deactivated_at`; email assertion checks count + recipient but not template vars or the zero-recipient (Owner-only) case.
- **Recommended:** restore-on-active → `WORKSPACE_NOT_DEACTIVATED`; the two `restorableWorkspace` edge cases; strengthen the restore metadata assertion; an Owner-only deactivate test asserting zero emails + commit.

## Dead code and duplication

None found.

## Readability, comments, and JSDoc

- `restorable-workspace.ts:15-26` — document the swallow/propagate code mapping (CQ-1).
- `deactivate-workspace-confirmation.ts:1-6` — trim the workspace name too (CQ-2).

## Security, permissions, and data consistency

All **Low / positive**:
- **SEC-1 (authorization):** Owner-only deactivate/restore layered — catalog exclusion + assignment guard + `assertWorkspaceOwnerSystemRole` (rejects a custom role holding the key). Exemplary defense-in-depth.
- **SEC-2 (workspace-isolation):** non-member/cross-ws → NOT_FOUND (never FORBIDDEN); `restorableWorkspace` returns null rather than leaking existence for active/non-Owner.
- **SEC-3 (race-condition):** `deactivateIfActive` (WHERE `deactivated_at IS NULL`), `restoreIfDeactivated`, and invitation-accept `FOR UPDATE` re-check close write-time races (guards read outside the resolver tx by design; conditional updates are authoritative).
- **SEC-4 (data-consistency):** activity in same tx; `assertSafeActivityMetadata` on every write; deactivation email carries no token URL; metadata = ids only.

## Recommended action plan

1. **Must fix before production:** none.
2. **Should fix soon:** add the missing tests (restore-on-active → `WORKSPACE_NOT_DEACTIVATED`, `restorableWorkspace` Owner-on-active + cross-ws edge cases) — they're explicitly in the spec Test Plan / task 08.
3. **Nice to have:** CQ-1 (document `restorableWorkspace` error mapping), CQ-2 (trim ws name in the confirm matcher), strengthen the restore metadata assertion, add an Owner-only zero-email deactivate test; CQ-3 (paginate emails) is future work.
4. **Spec/documentation updates:** DIFF-1 (guard injection point), DIFF-2 (`WORKSPACE_DEACTIVATED` code), DIFF-3 (`allowDeactivated:true` for idempotency), DIFF-4 (`reason` accepted-and-ignored), DIFF-5 (squashed migration).

## Open questions for Gijs

> **All open questions resolved 2026-06-17.** Decisions are recorded in [the overall summary](0000-overall-validation-summary.md#resolved-decisions-2026-06-17-owner) (§Resolved decisions); the questions below are retained as the record of what was decided.


1. **DIFF-4:** `deactivateWorkspace`'s `reason` input is accepted but ignored (never stored/logged/returned). Add the documented 500-char validation for forward-compat, or record it as "accepted-and-ignored, no validation in MVP" in the spec?
