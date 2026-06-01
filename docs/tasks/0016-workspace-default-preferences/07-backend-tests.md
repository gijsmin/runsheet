# 07. Backend tests

## Goal

Cover the new validation, resolver, and activity behavior with
focused backend tests. Integration tests for the resolver,
co-located unit tests for the patch / diff helpers, and the
timezone helper test from task 05 already in place.

## Dependencies

- 06 (resolver wiring done).
- 05 (timezone helper tests already exist; do not duplicate them
  here).

## Scope

- Extend `apps/api/src/modules/workspaces/workspace/resolvers.integration.test.ts`
  (or the equivalent existing test owner) with the cases below.
  Use the existing app-backed test harness (`describeWithTestApp`,
  GraphQL helper) per [operating-manual.md §13](../../dev/operating-manual.md).

### Resolver integration cases

- Accepts valid `defaultTimezone` (`Europe/Amsterdam`); the column
  persists and the returned `Workspace.defaultTimezone` matches.
- Rejects invalid `defaultTimezone` (`Mars/Olympus_Mons`) with code
  `INVALID_TIMEZONE` and `path: ["defaultTimezone"]`.
- Accepts an allowlisted `defaultLocale` (e.g. `nl-NL`); the column
  persists.
- Rejects an unsupported locale (`xx-ZZ`) with the Zod
  field-level error and `path: ["defaultLocale"]`.
- Accepts each `startOfWeek` enum value (`SUNDAY`, `MONDAY`); the
  column persists with the lowercase DB value.
- Rejects an invalid `startOfWeek` (e.g. `FRIDAY`) with the
  GraphQL enum validation error.
- Viewer without `workspace.update` is rejected `FORBIDDEN` even
  when other fields in the payload would otherwise succeed.
- Cross-workspace caller (member of A targeting B) is rejected
  without leaking workspace existence. Current resolver behavior is
  `NOT_FOUND`; this is acceptable because the spec requires rejection
  by existing guards, not an existence-revealing `FORBIDDEN`.
- Unauthenticated caller is rejected `UNAUTHENTICATED`.
- Successful single-field update writes exactly one
  `workspace.updated` activity row whose `metadata` is
  `{ "default_timezone": { "from": null, "to": "Europe/Amsterdam" } }`
  (use a literal equality assertion against the activity row).
- Combined `name` + `defaultTimezone` + `startOfWeek` update writes
  exactly one activity row whose `metadata` contains all three
  field deltas under snake_case keys (`name`, `default_timezone`,
  `start_of_week`).
- No-op repeat (same value passed in) writes no activity row;
  the resolver returns the workspace unchanged.
- Clear-to-null: passing `defaultLocale: null` against a row whose
  current value is `"en-NL"` persists `null` and writes a
  `{ "default_locale": { "from": "en-NL", "to": null } }` delta.
- Pre-existing-null update: a workspace whose three columns are
  all NULL accepts a partial patch (e.g. `defaultTimezone` only)
  without constraint crashes; the other two columns remain NULL.
- Deactivated workspace rejects preference edits via the central
  guard introduced by 0015.

### Pure unit cases (co-located beside the helpers)

- `apps/api/src/modules/workspaces/workspace/patches.test.ts`:
  - `buildWorkspacePatch` forwards `defaultTimezone`,
    `defaultLocale`, `startOfWeek` only when present.
  - Explicit `null` is preserved; `undefined` is dropped.
- `apps/api/src/core/activity/changes.test.ts` (extend if
  necessary; otherwise add a new co-located test):
  - `diffFields` returns `{ from: null, to: "Europe/Amsterdam" }`
    for null→value and `{ from: "Europe/Amsterdam", to: null }`
    for value→null on each new field.
  - `diffFields` omits unchanged keys when the patch repeats the
    current value.
- The timezone helper unit test from task 05 covers the
  `Intl.DateTimeFormat` constructor cases; do not duplicate here.

### Validation unit cases (co-located beside `packages/validation/src/index.ts`)

- `updateWorkspaceInputSchema.parse` succeeds for each new field
  individually and combined.
- Generalized `.refine`: passes with only `defaultTimezone`, only
  `defaultLocale`, or only `startOfWeek`; fails with empty `{}`.
- Explicit `null` for any new field is accepted by the refine.
- `parse({ defaultLocale: "xx-ZZ" })` yields issue path
  `["defaultLocale"]`.
- `parse({ startOfWeek: "FRIDAY" })` yields issue path
  `["startOfWeek"]`.

## Non-scope

- Dashboard tests — task 12.
- Manual QA — task 13.
- Re-testing existing `updateWorkspace` name/slug behavior beyond
  the smoke required to confirm the new fields do not regress it.

## Implementation Notes

- Per [operating-manual.md §13](../../dev/operating-manual.md), use
  `*.integration.test.ts` for the resolver cases (DB-backed) and
  `*.test.ts` for the pure unit cases. Do not introduce
  `*.db.test.ts`.
- Use the existing GraphQL request helper (typically
  `apps/api/test/helpers/graphql.ts`) and the test factories for
  workspaces, members, and roles. Do not mock Drizzle.
- The literal-metadata equality assertions are intentional — they
  pin the snake_case key shape, which is a load-bearing decision
  in the spec.
- Tests should be selective. Do not add tests that only prove
  Drizzle works (e.g. round-tripping a single column without
  involving the resolver behavior).

## Likely Files / Modules

- `apps/api/src/modules/workspaces/workspace/resolvers.integration.test.ts`
  (extend)
- `apps/api/src/modules/workspaces/workspace/patches.test.ts`
  (new, co-located)
- `apps/api/src/core/activity/changes.test.ts` (extend if
  needed)
- `packages/validation/src/*.test.ts` (extend the existing
  validation test file or co-locate a focused one)

## Acceptance Criteria

- All listed test cases pass under `pnpm --filter @runsheet/api test:integration`
  and `pnpm --filter @runsheet/api test`.
- Validation unit tests pass under `pnpm --filter @runsheet/validation test`
  (or the corresponding root-level command).
- The literal-metadata equality assertions confirm the snake_case
  key shape on activity rows.

## Test Expectations

- This task **is** the backend test pass.

## Permission / Security Notes

- Tests must cover `FORBIDDEN` (viewer without `workspace.update`),
  cross-workspace, and `UNAUTHENTICATED` paths to confirm the
  existing guard still applies to the new input.

## Activity Logging Notes

- Tests pin the snake_case activity metadata key shape and the
  single-row consolidation behavior. Do not loosen these
  assertions.

## Handoff Notes

- Once backend tests pass, the dashboard PRs (tasks 08–12) can
  rely on the documented contract.
- Task 13 manual QA includes a smoke confirmation that activity
  rows in the dashboard feed match the snake_case keys.
