# 03. recomputeOverLimit + nightly reconciliation

## Goal

Implement `repos.workspaceBilling.recomputeOverLimit(workspaceId)`
that computes the current per-resource state and flips
`workspace_billing.over_limit` to true / false accordingly. Schedule
a nightly reconciliation job that runs the recompute across all
workspaces to correct any drift.

## Dependencies

- Task 02 (entitlements helpers).

## Scope

### `recomputeOverLimit` repo helper

In `apps/api/src/db/repositories/workspace-billing.ts`:

```ts
async function recomputeOverLimit(workspaceId: string): Promise<void> {
  // 1. Load the workspace's plan from workspace_billing.
  // 2. For each enforced resource:
  //    - Call the corresponding entitlements helper.
  //    - Collect violations.
  // 3. SET over_limit = (violations.length > 0).
  // 4. Set last_synced_at = now() (informational).
}
```

The helper queries the plan via `getPlanConfig` from the
plan-catalog module; queries each per-resource count via the repos
from task 02; consolidates into the boolean. Always issues a single
UPDATE so the read-after-write reflects the new state.

### Recompute trigger sites

`recomputeOverLimit(workspaceId)` is called from:

- Every resource-mutating mutation that could change a counted
  resource (after the create / archive / delete completes):
  - `createEvent`, `archiveEvent`, `restoreEvent`, `deleteEvent`
  - `inviteWorkspaceMember` (after success), `removeWorkspaceMember`,
    `leaveWorkspace`, `acceptWorkspaceInvitation`
  - Event-mode mutations as they exist: `createGuestlist`,
    `deleteGuestlist`, `createOrderWorkflow`, `deleteOrderWorkflow`,
    `importAttendees`, `createAttendee`, `deleteAttendee`,
    `submitOrder`, `deleteSubmittedOrder`
- The 0020 webhook handler when `customer.subscription.updated` /
  `customer.subscription.deleted` changes the plan (the webhook
  already updates `plan_key`; chain a recompute call).
- The nightly reconciliation job (below).

Recompute calls are best-effort within the existing mutation
transaction: include the call as the last statement of the
transaction; a failure rolls back the entire mutation (acceptable
because the flag must stay consistent with the resource state).

### Nightly reconciliation job

Create `apps/api/src/modules/billing/jobs/reconcile-over-limit-flags.ts`:

- Runs on a cron schedule (default: daily at 03:00 UTC; configurable
  via env).
- Queries all workspaces with `deactivated_at IS NULL` (skip
  deactivated workspaces).
- For each, calls `recomputeOverLimit(workspaceId)`.
- Logs aggregate stats (workspaces scanned, flag flipped count).
- Idempotent and safe to run on a live database.

### Initial reconciliation

The first deployment of 0022 must reconcile every existing
workspace's flag. Add a one-time migration-equivalent step (either
in the schema migration runner or as a one-shot script):

```sh
node apps/api/dist/scripts/reconcile-over-limit-flags.js
```

Document this in the rollout PR.

## Non-scope

- Per-mutation wiring (tasks 04, 05).
- UI changes (tasks 08, 09).
- Tests (task 07).

## Implementation Notes

- The job's scheduler can use the existing email-outbox worker
  pattern (a `setInterval` + cron-like helper) or the host
  platform's cron (e.g. ECS scheduled tasks). Decision in
  implementation — match the email-worker convention if available.
- Job duration scales linearly with workspace count. At launch
  this is fast (~hundreds of workspaces); at scale, consider
  parallelism or per-workspace recompute on triggers rather than
  a full nightly pass.
- The initial reconciliation may flip many workspaces to
  `over_limit=true` (all existing workspaces are on Free
  post-0020). The spec explicitly notes no emails / notifications
  are sent on detection; the in-app banner is the only nudge.

## Likely Files / Modules

- `apps/api/src/db/repositories/workspace-billing.ts` (extend with
  `recomputeOverLimit`)
- `apps/api/src/modules/billing/jobs/reconcile-over-limit-flags.ts` (new)
- `apps/api/src/app/scheduled-jobs.ts` (or equivalent — register
  the cron schedule)
- `apps/api/scripts/reconcile-over-limit-flags.ts` (new — one-shot
  CLI for the initial run)
- All resource-mutating mutations (touch many files; add the
  recompute call at the end of each transaction).

## Acceptance Criteria

- `recomputeOverLimit(workspaceId)` correctly flips `over_limit`
  based on current state.
- Helper is idempotent.
- Trigger sites all call the helper after successful state changes.
- Nightly job runs and updates flags.
- Initial reconciliation script exists.

## Test Expectations

- Unit tests (task 07) cover correct flipping.
- Integration tests verify trigger sites call the recompute.

## Permission / Security Notes

- The reconciliation job runs as a system actor; no per-workspace
  permission check.

## Activity Logging Notes

- Successful `recomputeOverLimit` that newly flips
  `over_limit=true` emits structured log
  `billing.over_limit_entered { workspace_id, plan_key,
  resources_over }`.
- Successful recompute that flips false emits
  `billing.over_limit_cleared { workspace_id, plan_key }`.

## Handoff Notes

- Task 04, 05 add the per-mutation wiring that calls into the
  helper.
- Task 08 wires the dashboard to render the over-limit banner
  based on the flag.
