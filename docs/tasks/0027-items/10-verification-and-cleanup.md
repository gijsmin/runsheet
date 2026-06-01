# 10. Verification and cleanup

Status: **blocked** — Task 09 is not fully signed off because manual browser QA
is still blocked in the current remote environment, and the root aggregate
`pnpm test:integration` command still has a package-level shared-database
concurrency blocker.

## Spec Section

[0027 §Rollout/Migration Notes](../../specs/0027-items.md).

## Goal

Final gate sweep before merging.

## Dependencies

- 01–09.

## Scope

- `pnpm codegen` regenerates artifacts; `pnpm codegen:check` clean.
- `pnpm db:check` clean.
- `pnpm typecheck` clean.
- `pnpm test` + `pnpm test:integration` green.
- `pnpm verify` green.
- Verify roles UI reflects new `item.*` keys.
- Confirm no generated files hand-edited.
- Confirm no broad `utils.ts` / `helpers.ts` files added.
- Confirm DataLoader files use folder-scoped names.

## Non-scope

- Features / refactors.

## Implementation Notes

- Final gate, not polish.

## Likely Files / Modules

- Repo-wide verify commands.

## Acceptance Criteria

- All gates green.

## Test Expectations

- N/A.

## Permission / Security Notes

- N/A.

## Activity Logging Notes

- N/A.

## Handoff Notes

- Do not mark this task complete until Task 09's remaining verification blockers
  are resolved.
- After merge, `0028` (Create Event v13) becomes unblocked.
