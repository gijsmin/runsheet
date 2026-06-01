# 05. Backend timezone validation helper

## Goal

Add a server-only runtime IANA timezone helper at
`apps/api/src/modules/workspaces/workspace/timezone.ts`. It must
reject invalid identifiers and surface `INVALID_TIMEZONE` with
`path: ["defaultTimezone"]` so the resolver can return a
field-level error. Mirror the existing precedent in
`apps/api/src/modules/users/mutations/update-me.ts`.

## Dependencies

- 04 (SDL + codegen done so the resolver can be reasoned about
  with the new optional input field present).

## Scope

- Create `apps/api/src/modules/workspaces/workspace/timezone.ts`
  exporting an `assertValidWorkspaceTimezone(value: string): void`
  function (and any narrow helper required by task 06's wiring).
  - Implementation: `new Intl.DateTimeFormat(undefined, { timeZone: value })`
    inside a `try`/`catch`.
  - On failure: `throwApiError("INVALID_TIMEZONE", "Invalid timezone identifier", { path: ["defaultTimezone"] })`
    using the helper at `apps/api/src/core/errors/api-error.ts`.
- Add a one-line JSDoc per [operating-manual.md §12](../../dev/operating-manual.md):
  "Throws `INVALID_TIMEZONE` if `value` is not a valid IANA
  timezone identifier accepted by `Intl.DateTimeFormat`."
- Co-locate a Vitest unit test
  `apps/api/src/modules/workspaces/workspace/timezone.test.ts`:
  - Accepts `Europe/Amsterdam`, `UTC`, `America/Los_Angeles`.
  - Rejects `Mars/Olympus_Mons`, an empty string, a whitespace-only
    string (note that whitespace-only never reaches this helper in
    practice — the validation package coerces empty/whitespace to
    `null` — but the helper should still reject it as a defensive
    guard).
  - Confirms the thrown error has code `INVALID_TIMEZONE` and the
    expected `path`.

## Non-scope

- Wiring the helper into `update-workspace.ts` — task 06.
- Backend integration tests for the resolver — task 07.
- Any locale validation — that is handled by Zod in task 03.

## Implementation Notes

- Mirror the existing precedent: review the timezone-validation
  block in `apps/api/src/modules/users/mutations/update-me.ts`
  (search for the user-timezone branch that constructs an
  `Intl.DateTimeFormat`). Use the same error code and the same
  shape.
- Per [operating-manual.md §12](../../dev/operating-manual.md),
  helpers stay folder-scoped. `timezone.ts` lives beside
  `mapper.ts`, `patches.ts`, and `activity.ts` in the
  `workspaces/workspace/` concern folder. Do not promote to
  `core/` until a second module needs it.
- The helper must not import anything from `@runsheet/validation`
  to avoid a cycle — validation owns the syntactic schema,
  this helper owns the runtime IANA check, and they are independent.
- Do not memoize the set of supported timezones at module load.
  The `Intl.DateTimeFormat` constructor is cheap and side-effect-free.

## Likely Files / Modules

- `apps/api/src/modules/workspaces/workspace/timezone.ts` (new)
- `apps/api/src/modules/workspaces/workspace/timezone.test.ts` (new)
- `apps/api/src/core/errors/api-error.ts` (consumed via existing
  `throwApiError` helper — no edits expected)

## Acceptance Criteria

- The helper exists and throws `INVALID_TIMEZONE` with
  `path: ["defaultTimezone"]` on invalid input.
- The helper is a no-op (returns `void`) on valid input.
- The co-located Vitest test covers the documented cases and
  passes.
- The helper is server-only — no import in `packages/validation`
  or in any dashboard file.

## Test Expectations

- Unit tests as listed above. No DB or app harness required.

## Permission / Security Notes

- The helper does not perform permission checks; that remains in
  `update-workspace.ts`. The helper is called only inside a
  resolver path that has already passed the `workspace.update`
  guard.

## Activity Logging Notes

- N/A in this task. The helper never writes activity.

## Handoff Notes

- Task 06 imports the helper at
  `apps/api/src/modules/workspaces/workspace/timezone.ts` and
  calls it inside `update-workspace.ts` only when
  `parsed.defaultTimezone` is a non-null string.
