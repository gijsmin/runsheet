# 11. Dashboard tests for the account dialog

## Goal

Cover the pure helpers introduced by tasks 03–06 with Vitest unit
tests.

## Dependencies

- Tasks 03, 05, 06.

## Scope

Add `*.test.ts` files for:

- `apps/dashboard/src/modules/account/lib/account-dialog-search.test.ts`
  (covers task 03's helpers):
  - Opening sets `account=profile` and preserves all other search
    params.
  - Switching tabs replaces `account` while preserving other
    params.
  - Closing strips only the `account` key; pathname and other
    search params are untouched.
  - Invalid `account` values from the URL coerce to `profile`
    (or fall back as documented in task 03).
- `apps/dashboard/src/modules/account/lib/profile-autosave.test.ts` —
  `shouldAutosave(savedValue, draftValue)` returns true only when the
  trimmed draft differs and is within length bounds; coerces
  whitespace-only to null; respects the 120-character max.
- `apps/dashboard/src/modules/account/lib/account-error-map.test.ts` —
  each documented error code maps to a known `account.errors.*` key;
  unknown errors fall back to the generic key.
- (Optional, if a helper is extracted in task 06.) Client-side
  avatar-extension validator.

## Non-scope

- JSX rendering / accessibility audits — verified manually via the
  preview workflow (see `apps/dashboard/CLAUDE.md`: dashboard tests
  are Vitest-only `*.test.ts`, no React Testing Library, no jsdom,
  no `*.test.tsx`).

## Implementation Notes

- `*.test.ts` only.
- Helpers are pure functions; do not instantiate the router. For
  `account-dialog-search.test.ts`, exercise the helpers by passing
  in plain objects to model "current search" and assert on the
  shape the helper returns.

## Likely Files / Modules

- The `*.test.ts` files listed above.

## Acceptance Criteria

- Every documented test case passes.
- `pnpm --filter @runsheet/dashboard test` passes.

## Test Expectations

- Pure helpers only.

## Permission / Security Notes

- N/A.

## Activity Logging Notes

- N/A.

## Handoff Notes

- This task closes the 0009 task batch.
