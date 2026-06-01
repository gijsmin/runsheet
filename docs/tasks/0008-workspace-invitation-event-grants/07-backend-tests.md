# 07. Backend tests for invitation event grants

## Goal

Cover the tightened backend validation + materialization + activity
behavior with DB-backed integration tests under
`apps/api/src/modules/workspaces/invitations/`. Pure-helper unit tests
land alongside task 02; this task adds the integration coverage.

## Context

Tests must reflect
[0008 §Test Plan](../../specs/0008-workspace-invitation-event-grants.md).
The existing
[apps/api/src/modules/workspaces/invitations/resolvers.integration.test.ts](../../../apps/api/src/modules/workspaces/invitations/resolvers.integration.test.ts)
is the natural home; if the file grows large, split into a
co-located `event-grants.integration.test.ts`.

## Dependencies

- Task 02 (validation + materialization tightening, including
  archived-event handling).
- Task 03 (activity metadata extension).

## Scope

Add the following integration cases:

### Invite-time validation

- Invite with no `eventGrants` records `workspace.member_invited`
  without `event_grants`; the row's `event_grants` column equals
  `'[]'::jsonb`.
- Invite with one valid `(eventId, roleId)` stores the grant and
  records `workspace.member_invited` with the corresponding
  `event_grants` metadata entry. Assert the metadata shape exactly:
  `{ event_id, role_id }`, no other fields, snake_case keys, input
  order preserved.
- Invite with a duplicate `(eventId, roleId)` pair rejects with
  `INVALID_INPUT` "Duplicate event grant".
- Invite with an event from a different workspace rejects.
- Invite with a deleted event rejects.
- Invite with an **archived event** (`status = 'archived'`) rejects
  with `INVALID_INPUT` "Event is archived".
- Invite when the caller lacks `event.members.manage` on a granted
  event rejects (workspace-scoped permission on the caller's
  workspace role still short-circuits the per-event check).
- **Cross-workspace caller**: a caller in workspace A invoking
  `inviteWorkspaceMember` with an `eventId` belonging to workspace B
  rejects (combination of "event in different workspace" and
  caller-permission denial). Assert the rejection occurs before any
  state change.
- Invite with a workspace-scope `roleId` in `eventGrants` rejects.
- Invite with a deleted role in `eventGrants` rejects.
- Invite with a custom event role whose workspace differs rejects.

### Accept-time materialization

- Accept materializes one `event_memberships` row per valid grant,
  records `event.membership_granted` per newly-created row, and treats
  duplicate `(workspace_membership_id, event_id, role_id)` as success.
- **Idempotency-without-duplicate-activity**: when a grant resolves to
  a `(workspace_membership_id, event_id, role_id)` that already
  exists, the unique-violation is swallowed and **no second
  `event.membership_granted` activity row** is written. Assert the
  activity count is unchanged.
- Accept skips a grant whose event was deleted between invite and
  accept (no membership row, no activity row).
- Accept skips a grant whose event became **archived** between invite
  and accept (no membership row, no activity row).
- Accept skips a grant whose role was soft-deleted between invite and
  accept.
- Accept skips a grant whose event was **re-parented to another
  workspace** between invite and accept (defensive — cannot happen via
  product flows, but the materializer guards against it).
- Accept-time materialization does **not** re-check the inviter's
  current permissions: a grant whose inviter has since lost
  `event.members.manage` still materializes if structural invariants
  hold.
- **Transaction rollback**: force a non-unique error inside the accept
  transaction (e.g. stub `recordEventMembershipGranted` to throw on
  one grant). Assert that the workspace membership and any earlier
  grants are rolled back — the whole accept fails atomically.

### Resolver behavior

- `WorkspaceInvitation.eventGrants` resolves `event`, `role`, and
  `grantedBy` through DataLoaders **without N+1**. Assertion
  technique: install a query counter (or batch counter) in the
  loaders' source-of-truth call site and assert exactly one batched
  load per loader across a payload of N grants. Equivalent assertions
  via per-loader call-count spies are acceptable.
- Stale grants still resolve: a grant whose underlying event is
  soft-deleted or archived returns the underlying record (with
  `deletedAt` / `status` populated). A grant whose underlying role is
  soft-deleted returns the underlying role. The GraphQL types remain
  non-null.

### eventAccessSummary

- `WorkspaceInvitation.eventAccessSummary.allEvents` is true when the
  workspace role carries any operational event permission; otherwise
  `false` with a correct `specificEventCount`.
- `specificEventCount` deduplicates across `(eventId, roleId)` — an
  event with two distinct role grants counts as two.

### Workspace isolation

- A query from workspace A does not return invitations or grants
  belonging to workspace B, even when ids are explicitly supplied.
- A mutation from workspace A naming an event in workspace B rejects.

### Resend (revoke-and-resend)

- Resending (re-invoking `inviteWorkspaceMember` for the same email)
  discards the prior `event_grants` with the revoked row
  (`reason = 'superseded_by_resend'`) and stores the resender's
  freshly validated grants on the new invitation row.
- Resending with an empty `eventGrants` clears the grants on the new
  row (the prior grants are discarded with the revoked row).

## Non-scope

- Dashboard tests — owned by task 08.
- Schema migration tests — there are no migrations.
- Pure helper unit tests — already covered in task 02.

## Implementation Notes

- Use the shared `describeWithTestApp` helper from
  `apps/api/test/helpers/`.
- Use `app.inject(...)` and the shared GraphQL helpers per
  [operating-manual.md §13](../../dev/operating-manual.md).
- Build test invitations through repository factories rather than
  direct SQL; rely on existing helpers under
  `apps/api/test/helpers/` (e.g. `workspaces.ts`, `users.ts`,
  `events.ts`).
- For the archive transition, mutate `events.status` directly through
  the events repository or test helper rather than introducing a new
  archive mutation.
- For the rollback test, stub the activity helper to throw on a
  specific grant; assert that `workspace_memberships` is empty and
  `event_memberships` is empty after the accept call.
- For the N+1 assertion: prefer a method that wraps the existing
  loader sources with a counter (e.g. a `vi.spyOn` on the underlying
  repository's `findMany` / `findByIds`). Document the chosen
  technique in the implementation handoff so reviewers know how to
  read the assertion.
- Avoid restating schema defaults; focus on behavior assertions.

## Likely Files / Modules

- `apps/api/src/modules/workspaces/invitations/event-grants.integration.test.ts`
  (new or extension of `resolvers.integration.test.ts`)

## Acceptance Criteria

- Every case in §Scope has a passing assertion.
- Tests gate on `TEST_DATABASE_URL` via the existing helpers; no
  manual skip blocks.
- `pnpm --filter @runsheet/api test:integration` includes the new
  cases.

## Test Expectations

- DB-backed integration tests only. No dashboard component tests.

## Permission / Security Notes

- Tests assert the documented permission-denial paths and the absence
  of cross-workspace leakage.
- Activity-metadata assertions verify no tokens/hashes/raw URLs/storage
  keys leak.

## Activity Logging Notes

- Tests verify the `workspace.member_invited` metadata extension
  (presence and shape) and the per-grant `event.membership_granted`
  rows (one per newly-created membership, zero on idempotent-skip).

## Handoff Notes

- Task 08 covers the dashboard tests, which are minimal Vitest unit
  tests per the dashboard test rules.
