# 07. Backend tests + operational reliability smoke test

## Goal

Comprehensive backend tests for the entitlements service,
per-mutation enforcement, recompute helper, downgrade overrun,
and the critical operational reliability invariant.

## Dependencies

- Tasks 02–06.

## Scope

### Entitlements service unit tests

Under `apps/api/src/modules/billing/entitlements/__tests__/`:

- Each helper returns `{ ok: true }` when current < limit.
- Each helper returns `{ ok: false, reason: "limit", current, limit }`
  when current >= limit.
- Helpers return `{ ok: true }` when limit is null (unlimited).
- `canAddAttendee` returns `{ ok: false, reason: "soft_limit", ... }`
  at-or-over.
- `canPublishEvent` aggregates and returns the violation list.
- `hasFeature` boolean returns.
- `planDowngradeOverrun` returns the correct violation list.

### Per-mutation enforcement integration tests

- `inviteWorkspaceMember` on Free at limit → `PLAN_LIMIT_EXCEEDED`.
- `inviteWorkspaceMember` under limit → succeeds; `over_limit`
  recomputed correctly.
- Two concurrent invite calls on a workspace one-below-limit:
  only one succeeds (race-safe via lock).
- `acceptWorkspaceInvitation` enforces similarly.
- `removeWorkspaceMember` / `leaveWorkspace` recompute correctly;
  `over_limit` may flip false.
- `createEvent` enforces.
- `restoreEvent` enforces.
- `archiveEvent` / `deleteEvent` recompute.
- For event-mode mutations that exist today: test enforcement
  (some may stub-only — see task 05).

### Recompute tests

- `recomputeOverLimit` correctly flips true → false when resources
  are removed.
- `recomputeOverLimit` correctly flips false → true when plan
  is downgraded.
- Reconciliation job processes all workspaces and updates flags.
- Initial reconciliation script runs correctly on a fixture
  database.

### Downgrade overrun tests

- Workspace at Scale limits → planDowngradeOverrun to Pro returns
  the expected violations (e.g. largest event attendee count
  above Pro's 750 limit).
- Workspace at Pro limits → planDowngradeOverrun to Free returns
  the expected violations.
- Workspace at Free → planDowngradeOverrun to Free returns empty
  list.
- Cross-workspace ID returns `NOT_FOUND`.
- Permission gate enforced.

### **Operational reliability smoke test (critical)**

Setup: Create a workspace, push it to `over_limit=true`, then
exercise existing non-billing event operation paths and verify they
succeed.

None of these paths may consult `over_limit` or the entitlements
service. The test asserts both success AND that the entitlements
service is NOT called (via a spy/mock on the service module).

### Activity log assertions

- Failed plan-limit mutations write only the structured log
  (`billing.limit_rejected`); no `activity_log` row.
- Successful mutations that flip `over_limit=true` emit
  `billing.over_limit_entered` structured log.
- Activity rows from existing flows (invitation, membership
  change, etc.) are unchanged.

## Non-scope

- Frontend tests (task 10).
- Manual QA (task 10's manual checklist).

## Implementation Notes

- The operational reliability smoke test is the highest-value safety
  net in this spec. Make it explicit and prominent: a single
  test file `operational-reliability.integration.test.ts` that
  covers the relevant existing non-billing event operation paths.
  Failing this test
  blocks merge.
- Use existing test fixtures from `apps/api/test/helpers/` for
  workspace + event + attendee setup.
- Mock or spy on the entitlements service module to verify it's
  not called on those operation paths.

## Likely Files / Modules

- `apps/api/src/modules/billing/entitlements/__tests__/*.test.ts`
- `apps/api/src/modules/billing/__tests__/recompute.integration.test.ts`
- `apps/api/src/modules/billing/__tests__/plan-downgrade-overrun.integration.test.ts`
- `apps/api/src/modules/workspaces/members/__tests__/plan-enforcement.integration.test.ts`
- `apps/api/src/modules/events/__tests__/plan-enforcement.integration.test.ts`
- `apps/api/src/modules/events/__tests__/operational-reliability.integration.test.ts`
  (new — critical)

## Acceptance Criteria

- All listed test cases pass.
- The operational reliability smoke test passes and is wired into
  CI as a blocking test.
- Coverage report shows the entitlements service is well-tested.

## Test Expectations

- This task IS the test task.

## Permission / Security Notes

- Test fixtures are hermetic; no production data.

## Activity Logging Notes

- Tests verify activity row / structured-log assertions.

## Handoff Notes

- Task 10 includes a manual QA pass on the over-limit scenarios.
