# 14. Dashboard tests

## Goal

Pure-helper Vitest coverage for the dashboard work in tasks 10–12,
per
[apps/dashboard/CLAUDE.md](../../../apps/dashboard/CLAUDE.md) and
[0015 §Test Plan](../../specs/0015-workspace-deactivation-and-deletion.md).

## Dependencies

- Tasks 10, 11, 12.

## Scope

Tests are co-located beside the helper under each module's `lib/`
or `api/` directory, following the dashboard convention (Vitest
`*.test.ts`; no `*.test.tsx`, no React Testing Library, no jsdom,
no MSW).

Required cases:

- **Typed-name matcher** (task 10):
  - Returns true for exact match.
  - Returns true for trim-tolerant match (leading/trailing
    spaces).
  - Returns true for case-insensitive match.
  - Returns false for empty input.
  - Returns false for partial match.
- **Deactivate-error mapper** (task 10):
  - `WORKSPACE_ALREADY_DEACTIVATED` → success-state key.
  - `NOT_FOUND` → forbidden key.
  - `FORBIDDEN` → forbidden key.
  - Unknown → generic destructive key.
- **Switcher partition helper** (task 11):
  - Given a list of memberships and viewer roles, returns active
    and closed correctly.
  - Closed list only includes workspaces where viewer is Owner-
    system-role and `deactivatedAt IS NOT NULL`.
  - Sort order within each group is stable and matches the
    pre-existing sort logic.
- **Last-workspace-slug guard** (task 11):
  - Writing a deactivated workspace's slug is a no-op.
  - Reading a previously-stored slug that now points at a
    deactivated workspace returns null.
- **Restore-render-decision** (task 12):
  - Returns `render-restore-page` for the Owner of a deactivated
    workspace.
  - Returns `redirect-to-events` for the Owner of an active
    workspace (`restorableWorkspace` returned null).
  - Returns `404` for non-Owner callers (where the query returned
    null).
- **Restore-error mapper** (task 12):
  - `WORKSPACE_NOT_DEACTIVATED` → success-state key.
  - `NOT_FOUND` / `FORBIDDEN` → forbidden key.
  - Unknown → generic key.
- **Post-deactivation redirect helper** (task 10):
  - Returns `/workspaces` regardless of other memberships
    (consistent with the spec's D11 lock).

## Non-scope

- Backend tests (task 08).
- UI behavior verification (covered by manual QA in task 15).
- Locale tests for other languages (only `en` ships in MVP).

## Implementation Notes

- Use the existing `vitest` config in the dashboard package.
- Helpers must be pure; if a helper currently depends on a hook
  or a side-effect, refactor it inside its task to be pure before
  the test lands.
- Use small fixtures inline; do not introduce a heavy fixture
  module just for these tests.

## Likely Files / Modules

- `apps/dashboard/src/modules/workspaces/settings/lib/deactivate-workspace-confirmation.test.ts`
- `apps/dashboard/src/modules/workspaces/settings/lib/workspace-lifecycle-error-map.test.ts`
- `apps/dashboard/src/modules/workspaces/lib/workspace-selection.test.ts`
- `apps/dashboard/src/lib/storage.test.ts`
- `apps/dashboard/src/modules/workspaces/settings/lib/workspace-closed-route.test.ts`
- `apps/dashboard/src/lib/index-redirect.test.ts`

## Acceptance Criteria

- All cases above pass locally and in CI.
- Each helper has at least one positive and one negative case.

## Test Expectations

- This is the test task. No follow-up dashboard test coverage is
  owed elsewhere for 0015a.

## Permission / Security Notes

- N/A (pure helpers).

## Activity Logging Notes

- N/A on the dashboard.

## Handoff Notes

- Manual QA in task 15 verifies the UI flows end-to-end.
