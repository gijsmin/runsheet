# Validation: 0006 - Workspace Members and Invitations

Source spec: `./docs/specs/0006-workspace-members-and-invitations.md`
Task dir: `./docs/tasks/0006-workspace-members-and-invitations/` (01–12)

## Status

- Implementation status: **Complete**
- Confidence: **High**
- Risk level: **Low**

Verification: typecheck/lint/unit PASS; `apps/api` integration PASS incl. `members/resolvers.integration.test.ts`, `members/member-read-fields.integration.test.ts`, `invitations/resolvers.integration.test.ts`, `members/ownership-flows.integration.test.ts`, `events/memberships/resolvers.integration.test.ts`. Member-management mutations re-derive access and re-run protections **inside the transaction under a row lock** — exemplary. Token handling exceeds spec (no `inviteLink` field anywhere). All findings are Low.

## Scope reviewed

Backend `workspaces/mutations/{invite-workspace-member,revoke-workspace-invitation,update-workspace-member-role,remove-workspace-member}.ts`; `invitations/{mutations,helpers}/accept-workspace-invitation.ts`; `workspaces/members/{access,activity,constants,fields,last-owner,owner-target,labels}.ts`; `workspaces/invitations/{activity,fields,mapper}.ts`; `events/mutations/{grant,revoke}-event-membership.ts` + `memberships/grantability.ts`; `loaders/memberships.ts`; `activity-log/member-feed.ts`; `packages/validation/operational-event-permissions.ts`; dashboard `modules/workspaces/{members,invitations}/**`; members drawer route; integration tests listed above.

## Spec/task implementation matrix

All 12 tasks + AC1–AC18 are **Implemented** with file:line evidence. Highlights:

| Item | Status | Evidence |
|---|---|---|
| Task 01–03: SDL read fields + DataLoaders + dashboard hooks | Implemented | `workspace.schema.graphql:105-134`; `loaders/memberships.ts:45-80` |
| Task 04: unified list (active + pending), filters, sort, mobile | Implemented | `members-list-page.tsx`, `member-list-filtering.ts` |
| Task 05: invite + revoke-and-resend + revoke | Implemented | `invite-member-dialog.tsx`; `invitation-details-tab.tsx` |
| Task 07: event access editor (grant/revoke/role-change + partial-failure) | Implemented | `member-event-access-card.tsx`; `event-role-change-plan.ts` |
| Task 08: member Activity tab (grouped, filters, cursor) | Implemented | `member-activity-tab.tsx`; `member-feed.ts` (server-side inclusion + per-record permission gate) |
| AC6: re-invite = revoke-and-resend; two activity rows | Implemented | `invite-workspace-member.ts:107-130`; test:397 (`superseded_by_resend` + `member_invited`) |
| AC9/AC10/AC11: owner-target / last-owner / self-remove protection | Implemented | `owner-target.ts`, `last-owner.ts`, `remove-workspace-member.ts:30-32`; tests |
| AC13: reject cross-ws/deleted-event/ws-role/duplicate grants | Implemented | `grant-event-membership.ts:39-49`; `grantability.ts`; mapUniqueViolation→CONFLICT |
| AC14: remove cascades event memberships in same tx | Implemented | `remove-workspace-member.ts:72-76`; test:354 |
| AC16/AC17: no raw tokens/inviteLink anywhere | Implemented | mapper strips tokenHash; SDL exposes only `invitation`+`emailSent` |
| Update self-target role change | **Different** | `update-workspace-member-role.ts:69-71` rejects ALL self role changes (DIFF-1) |
| `eventAccessSummary.allEvents` key set | **Different** | `OPERATIONAL_EVENT_PERMISSION_KEYS` (~38 keys) vs spec's 8 (DIFF-2) |
| `WorkspaceMember.activity` args | **Different** | also `filter` + `totalCount` (DIFF-3) |
| removeWorkspaceMember idempotency on already-removed | **Different** | returns NOT_FOUND, not the removed row (DIFF-4) |
| Pending-invitation Activity tab | **Different** | intentionally MVP-omitted (DIFF-5, documented) |

## Implementation vs spec differences

- **DIFF-1 — Self-target role change rejected unconditionally** (`FORBIDDEN 'Cannot change your own role'`), not just when it violates last-owner/owner-target. *Spec outdated* — stricter is safer (self-demotion flows through 0014 transfer). Update §Self-lockout prevention.
- **DIFF-2 — `allEvents` uses the full `OPERATIONAL_EVENT_PERMISSION_KEYS` (~38)**, not the narrow 8. *Spec outdated* — matches `docs/domains/workspaces.md` (a role with any operational event permission is effectively an event member of every event). Update spec L150 + Task 01; note the constant lives in `@runsheet/validation`.
- **DIFF-3 — `WorkspaceMember.activity` also accepts `filter` + exposes `totalCount`.** *Spec outdated* — backs the spec's own Activity-tab filters. Update the SDL snippet.
- **DIFF-4 — removeWorkspaceMember on an already-removed target → NOT_FOUND** (spec wanted idempotent return). *Both acceptable* — UI removes the row on success so a second remove never fires. See Open Q.
- **DIFF-5 — Pending-invitation Activity tab omitted** (intentional MVP per README). *No action.*

## Code quality findings

### Critical / High / Medium — none.

### Low
- **CQ-1 (duplication) — `readMemberListSortKey`/`readMemberListSortDirection` duplicated:** exported in `member-list-filtering.ts:42-50` and re-declared privately in `member-detail-drawer.tsx:140-146`. **Rec:** import the exported helpers, delete the copies. Small change.
- **CQ-2 (error-handling) — Revoke-invitation confirm has no error handling:** `revokeWorkspaceInvitation(...).then(...)` with no `.catch` (`invitation-details-tab.tsx:191-198`). A failed revoke (race) is swallowed — no toast, dialog stays open. **Rec:** add a `.catch` → destructive toast, mirroring the other destructive actions. Small change.
- **CQ-3 (error-handling) — Error mappers match backend message strings** (`LAST_OWNER_MESSAGE`/`OWNER_TARGET_MESSAGE`). `member-error-map.ts:4-50`. A wording change silently degrades the toast to generic FORBIDDEN. **Rec:** use a stable `details.reason` discriminator, or assert the shared constant in both packages. Medium refactor.
- **CQ-4 (readability) — Member-feed inclusion SQL omits `actor_type='user'`** (matches by `actor_user_id` only). `member-feed.ts:125`. Identical result set (`actor_user_id` null for non-user actors) but a fidelity-to-spec nuance. **Rec:** add the conjunct or a comment. Small change.

## Test coverage findings

- **Existing (strong):** `members/resolvers.integration.test.ts` (last-owner/owner-target/self/privilege-escalation/cascade/cross-ws), `member-read-fields.integration.test.ts` (batching + isolation + inclusion rule + redaction + per-record permission filtering), `invitations/resolvers.integration.test.ts` (invite/resend/accept matrix + no token leak), `ownership-flows.integration.test.ts`; dashboard pure-helper tests.
- **Missing:** **Task 02's SQL-query-counter anti-N+1 assertion** (≥5 members → ≤2 batched statements) — no counter helper exists; batching correctness is verified but the N+1 guard is absent. `removeWorkspaceMember` idempotency on already-removed target (DIFF-4) untested.
- **Weak:** error-map tests lock exact backend strings (cross-package drift not enforced — CQ-3).
- **Recommended:** add the query-counter helper + N≥5 batching assertion; add a test documenting the already-removed remove response (DIFF-4 contract).

## Dead code and duplication

- Duplication: sort-key/direction readers (CQ-1).

## Readability, comments, and JSDoc

- `member-feed.ts:125` — add explicit `actor_type='user'` conjunct or a one-line comment (CQ-4).

## Security, permissions, and data consistency

All **Low / positive**:
- **SEC-1 (authorization):** every member mutation re-derives access + re-runs protections **inside the tx after a row lock** (`update-workspace-member-role.ts:56-115`, `remove-workspace-member.ts:40-83`) — race-safe.
- **SEC-2 (workspace-isolation):** read fields/queries scope by `parent.workspaceId`; path id treated as opaque; cross-ws verified by tests.
- **SEC-3 (token):** raw tokens + token_hash never exposed; `InviteWorkspaceMemberPayload` has no `inviteLink` field at all; accept enforces hashed lookup + lowercased email match + expiry/revoked/already-accepted + deactivated re-check.
- **SEC-4 (authorization):** event-membership grant has a privilege-escalation guard + revoke has a self-lockout guard — stronger than spec.
- **SEC-5 (data-consistency):** activity in same tx; revoke-and-resend records superseded revocation only when the conditional update flipped the row.

## Recommended action plan

1. **Must fix before production:** none.
2. **Should fix soon:** CQ-1 (dedup sort helpers); CQ-2 (add error handling to revoke-invitation confirm).
3. **Nice to have:** Task-02 SQL-query-counter + N≥5 batching test; CQ-3 (stable error-code discriminator); CQ-4 (`actor_type` conjunct); decide + test DIFF-4.
4. **Spec/documentation updates:** DIFF-1 (unconditional self role-change rejection), DIFF-2 (full `OPERATIONAL_EVENT_PERMISSION_KEYS` + location), DIFF-3 (activity `filter`+`totalCount`), DIFF-4 (already-removed contract).

## Open questions for Gijs

> **All open questions resolved 2026-06-17.** Decisions are recorded in [the overall summary](0000-overall-validation-summary.md#resolved-decisions-2026-06-17-owner) (§Resolved decisions); the questions below are retained as the record of what was decided.


1. **DIFF-4:** Re-removing an already-removed member — return NOT_FOUND (current) or idempotently return the removed row with no second activity (spec L307)?
2. **DIFF-2:** Confirm the broader `OPERATIONAL_EVENT_PERMISSION_KEYS` is the intended `allEvents` definition (it matches the domain docs but the spec scoped it to 8 keys), since it collapses the per-event editor for workspace roles carrying guestlist/item/attendee keys.
