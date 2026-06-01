# 03. Backend central workspace status guard

## Goal

Extend `requireWorkspacePermission` so it rejects deactivated
workspaces by default and exposes a single explicit opt-out for
the restore-side callers, per
[0015 §API or Handler Changes](../../specs/0015-workspace-deactivation-and-deletion.md)
and [0015 §Decisions Applied (D8, D16)](../../specs/0015-workspace-deactivation-and-deletion.md).

## Dependencies

- Task 02 (schema migration).

## Scope

- Update the signature of
  `apps/api/src/modules/workspaces/members/access.ts`:
  ```ts
  requireWorkspacePermission(
    ctx: GraphQLContext,
    workspaceId: string,
    requiredKey: string,
    opts?: { allowDeactivated?: boolean },
  ): Promise<MembershipAccess>;
  ```
- After `resolveMembershipAccess` returns successfully and before
  `assertWorkspaceAccessPermission` runs, fetch the workspace row's
  `deactivated_at`. Reject with `NOT_FOUND` (consistent with the
  rest of the workspace-isolation error model and with 0014's
  enumeration-leak convention) when `deactivated_at IS NOT NULL`
  and `opts?.allowDeactivated !== true`.
- When `opts.allowDeactivated === true`, skip the deactivation
  check but keep the active-membership and permission-set checks.
  Only the restore mutation (task 05) and the
  `restorableWorkspace` query (task 05) may pass this flag.
- Add (or reuse, if already present) a `findById` helper on the
  workspaces repository that returns the row including
  `deactivated_at`. Avoid introducing a DataLoader in this task
  unless N+1 risk is real and measured; the workspace row is read
  once per `requireWorkspacePermission` call.
- Do not add per-resolver deactivation checks anywhere. The
  central guard is the only enforcement point.

## Non-scope

- New mutations (tasks 04 / 05).
- Amendments to other mutations (task 06).
- Email integration (task 07).
- Tests (task 08).

## Implementation Notes

- Per [operating-manual.md §4](../../dev/operating-manual.md), the
  guard runs **outside** the resolver transaction; the resolver
  receives the resolved `MembershipAccess` and starts its own
  transaction for writes. Inside that transaction, the resolver
  may re-check `deactivated_at` for write-time race protection
  using `SELECT ... FOR UPDATE` on the workspaces row (see task
  04 for the conditional-update pattern that handles this).
- The error code used for non-Owner active members on the
  deactivation guard is `NOT_FOUND` to keep parity with 0014's
  enumeration-leak protection. (Active non-Owner members of an
  active workspace still receive `FORBIDDEN` from
  `assertWorkspaceAccessPermission` when they lack a key; that
  path is unchanged.)
- Audit logs in
  `apps/api/src/core/permissions/*` (if any logging exists) should
  remain unchanged unless this task explicitly improves them.
- Document the call-site contract in a short JSDoc above the
  helper noting that `allowDeactivated: true` is reserved for the
  two restore-side callers in 0015a; future agents must justify
  any new caller in code review.

## Likely Files / Modules

- `apps/api/src/modules/workspaces/members/access.ts`
- `apps/api/src/db/repositories/workspaces.repo.ts` (or equivalent;
  add `findById` if missing)
- Any in-tree callers of `requireWorkspacePermission` that need a
  type update due to the new optional `opts` parameter — they
  pass nothing and remain unchanged at runtime.

## Acceptance Criteria

- `requireWorkspacePermission` accepts the new `opts` parameter
  and respects `allowDeactivated`.
- Default-path callers reject on deactivated workspaces with
  `NOT_FOUND`.
- The new path is exercised by the tests in task 08.
- No per-resolver workspace-status checks are introduced.

## Test Expectations

- Pure-helper coverage of the guard lives in task 08 alongside the
  mutation tests; a unit test of the helper in isolation is also
  appropriate if it reads cleanly.

## Permission / Security Notes

- The opt-out is intentionally narrow: it bypasses **only** the
  deactivation check. Membership and permission-set checks always
  run.
- New permission keys (`workspace.deactivate`, `workspace.restore`)
  are added by tasks 04 / 05 alongside the mutations that use
  them, not by this task.

## Activity Logging Notes

- N/A in this task.

## Handoff Notes

- Tasks 04 / 05 use the helper, including the
  `allowDeactivated: true` opt-out for the restore mutation and
  `restorableWorkspace` query.
- Task 06 amends `acceptWorkspaceInvitation` to perform its own
  in-transaction status re-check (the central guard catches the
  pre-transaction case; the in-transaction check covers the
  membership-accept race).
