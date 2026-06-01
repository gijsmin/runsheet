# 02. Audit and tighten invitation event-grant validation and materialization

## Goal

Audit `validateInvitationEventGrants` and
`materializeInvitationEventGrants` against
[0008 §Validation Rules](../../specs/0008-workspace-invitation-event-grants.md)
and §Decisions Applied. Tighten only where the shipped code diverges
from the spec. Add archived-event handling. Add the co-located pure
unit tests these helpers were missing.

This is **not** a ground-up implementation task. The validator and
materializer in
[apps/api/src/modules/workspaces/invitations/event-grants.ts](../../../apps/api/src/modules/workspaces/invitations/event-grants.ts)
already implement most rules. The audit-and-tighten phasing is
deliberate: it minimizes churn and avoids re-introducing bugs into
behavior that has shipped.

## Context

`validateInvitationEventGrants` is called from
[apps/api/src/modules/workspaces/mutations/invite-workspace-member.ts](../../../apps/api/src/modules/workspaces/mutations/invite-workspace-member.ts).

`materializeInvitationEventGrants` is called from inside the
`acceptWorkspaceInvitation` transaction at
[apps/api/src/modules/invitations/mutations/accept-workspace-invitation.ts](../../../apps/api/src/modules/invitations/mutations/accept-workspace-invitation.ts).

Per the spec:

- Reject duplicate `(eventId, roleId)` pairs in the invite input.
- Reject grants whose event is deleted, archived, or in a different
  workspace.
- Reject grants whose role is missing, deleted, not event-scoped, or
  whose workspace mismatches the event.
- Re-check `event.members.manage` per grant via
  `requireEventPermission`.
- Re-validate each grant at accept time on structural/state invariants
  only — never re-check the inviter's permissions.
- Skip silently on accept-time staleness (deleted event, **archived
  event**, re-parented event, deleted role, wrong-scope role,
  wrong-workspace role).
- Treat a unique-violation on
  `(workspace_membership_id, event_id, role_id)` as success
  (idempotent). Do **not** write a duplicate
  `event.membership_granted` row in that case.
- Use the transaction's `repos` exclusively inside the accept callback.

## Dependencies

- 0008 task 01 (spec amendments) — for cross-references in PR description.
- 0001's `workspace_invitations`, `event_memberships`, `roles`,
  `requireEventPermission` helper.

## Scope

### Audit

Produce an audit table mapping each spec rule to its current location
in code and a verdict of **matches**, **divergent**, or **missing**.
Land the audit in the task handoff doc
(`docs/tasks/0008-workspace-invitation-event-grants/implementation-handoff.md`).

Rules to audit:

For `validateInvitationEventGrants`:

- Duplicate `(eventId, roleId)` rejection.
- Event lookup; reject if missing.
- Event `deleted_at` rejection.
- Event `status = 'archived'` rejection (**likely missing — add this**).
- Event same-workspace check.
- Per-event `event.members.manage` via `requireEventPermission`.
- Role lookup; reject if missing.
- Role `deleted_at` rejection.
- Role `scope = 'event'` rejection.
- Role workspace check (`role.workspaceId === null ||
  role.workspaceId === event.workspaceId`).
- Returns validated, deduped, ordered array.

For `materializeInvitationEventGrants`:

- Dedupe on `(eventId, roleId)` inside the helper (defense against
  direct writes outside the mutation).
- Re-load event using the transaction's `repos`.
- Skip silently when event missing.
- Skip silently when event `deleted_at IS NOT NULL`.
- Skip silently when event `status = 'archived'` (**likely missing —
  add this**).
- Skip silently when event's workspace differs from the invitation's
  workspace.
- Re-load role; skip silently when missing, deleted, wrong scope, or
  wrong workspace.
- Create `event_memberships` row with `createdBy = grant.grantedBy`.
- Wrap each create in try/catch; treat `isUniqueViolation(err)` as
  success.
- Call `recordEventMembershipGranted` only for **newly-created** rows;
  do not write activity for the idempotent-skip branch.
- Use the transaction's `repos` exclusively inside the accept callback.

### Tighten

Implement only the rules the audit marks divergent or missing. The
expected diff is the addition of `status === 'archived'` checks in
both helpers and (depending on the audit) a structural separation of
the `event_memberships.create` try/catch from the
`recordEventMembershipGranted` call so that an idempotent-skip does
not produce a duplicate activity row.

### Tests (pure unit, no DB)

Add `apps/api/src/modules/workspaces/invitations/event-grants.test.ts`
with the following cases. Use lightweight mocked `repos` and `ctx`;
this is not an integration test (those live in task 07).

`validateInvitationEventGrants`:

- Empty/undefined grants → returns `[]`.
- One valid grant → returns one validated grant with `grantedBy` and
  `grantedAt` set.
- Duplicate pair → throws `INVALID_INPUT` "Duplicate event grant".
- Missing event → throws `NOT_FOUND`.
- Soft-deleted event → throws `NOT_FOUND`.
- Archived event → throws `INVALID_INPUT` "Event is archived".
- Event in a different workspace → throws `INVALID_INPUT`.
- Caller without `event.members.manage` on the event → throws
  `FORBIDDEN` (mock `requireEventPermission` to throw).
- Missing role → throws `INVALID_INPUT` "Role is not available".
- Soft-deleted role → throws `INVALID_INPUT`.
- Workspace-scope role → throws `INVALID_INPUT` "Role scope is not
  event".
- Custom event role whose `workspaceId` mismatches the event's
  workspace → throws `INVALID_INPUT`.

`materializeInvitationEventGrants`:

- Empty grants → no-op.
- All valid → creates one membership per grant; records
  `event.membership_granted` per row.
- Internal duplicate `(eventId, roleId)` in stored grants is deduped.
- Skip when event missing.
- Skip when event soft-deleted.
- Skip when event archived.
- Skip when event workspace mismatches the invitation's workspace.
- Skip when role missing, soft-deleted, wrong scope, or
  wrong-workspace.
- Unique violation on create → no exception, no second
  `event.membership_granted` row.
- Non-unique error inside create → re-throws (caller can roll back the
  transaction).

## Non-scope

- Activity metadata extension on `workspace.member_invited` — owned by
  task 03.
- SDL changes — already shipped, no change needed.
- Dashboard changes — owned by tasks 04–06.
- Backend integration tests — task 07.

## Implementation Notes

- Per [operating-manual.md §5](../../dev/operating-manual.md), keep
  resolver files thin. The two helpers live in the invitations concern
  folder; the resolver calls them inline.
- Use the transaction's `repos` inside the accept callback; verify by
  searching the file for any reference to outer `ctx.repos` and remove
  if found.
- `isUniqueViolation` is in `apps/api/src/core/db/errors.ts`.
- Don't introduce a new permission key. Per-grant permission still uses
  `event.members.manage`.
- The archived-event check uses `events.status === 'archived'` as the
  domain canonical (see
  [docs/domains/events.md](../../domains/events.md) and
  [CONVENTIONS.md §Event Lifecycle Conventions](../../ai/CONVENTIONS.md)).

## Likely Files / Modules

- `apps/api/src/modules/workspaces/invitations/event-grants.ts`
- `apps/api/src/modules/workspaces/invitations/event-grants.test.ts`
  (new, co-located pure unit test)
- `apps/api/src/modules/workspaces/mutations/invite-workspace-member.ts`
  (no functional change expected; verify call site)
- `apps/api/src/modules/invitations/mutations/accept-workspace-invitation.ts`
  (no functional change expected; verify the call runs inside the
  transaction's `repos`)
- `docs/tasks/0008-workspace-invitation-event-grants/implementation-handoff.md`
  (new, holds the audit table)

## Acceptance Criteria

- Audit table is in the handoff doc and assigns a verdict to every spec
  rule listed in §Scope.
- Every divergence flagged by the audit has been fixed.
- Archived events are rejected at invite time and skipped at accept
  time.
- Idempotent-skip on unique violation does not produce a second
  `event.membership_granted` row.
- The materialization step uses the transaction's `repos` exclusively.
- Co-located pure unit tests pass for both helpers.
- `pnpm --filter @runsheet/api typecheck` and
  `pnpm --filter @runsheet/api test` pass.

## Test Expectations

- Pure unit tests for the helpers covering the cases enumerated above.
  Integration coverage is task 07.

## Permission / Security Notes

- Backend authorization is mandatory. Per-grant permission re-checks
  `event.members.manage` via the union of workspace role permissions
  and event memberships for the target event.
- Workspace isolation: every lookup uses the invitation's workspace as
  the authoritative scope; client-supplied event/role ids must reference
  records inside that workspace.
- Accept-time materialization does **not** re-check the inviter's
  permissions; the stored grants are the authority.

## Activity Logging Notes

- `event.membership_granted` is recorded per **newly-created** event
  membership at accept time (already in the catalog). Idempotent-skipped
  grants and stale-skipped grants produce no activity row.

## Handoff Notes

- Task 03 layers the `workspace.member_invited` metadata extension on
  top.
- Task 07 covers backend integration tests against the tightened
  behavior.
