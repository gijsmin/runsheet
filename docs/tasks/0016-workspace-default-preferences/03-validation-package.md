# 03. Validation package — locale, start of week, refine

## Goal

Extend `@runsheet/validation` with curated workspace-locale and
start-of-week schemas, reuse the existing trimmed-nullable-timezone
syntactic shape for `defaultTimezone`, and extend
`updateWorkspaceInputSchema` so that any of `name`, `slug`,
`defaultTimezone`, `defaultLocale`, or `startOfWeek` satisfies the
"at least one field" refinement. Explicit `null` must count as a
supplied clearing value.

## Dependencies

- 02 (schema + enum committed so the start-of-week values can be
  mirrored in `@runsheet/validation`; the package cannot import
  server-only `@/db/enums` modules, so the values are duplicated as
  a typed constant here per
  [operating-manual.md §12](../../dev/operating-manual.md)).

## Scope

- Add a curated MVP locale allowlist to `packages/validation/src/index.ts`
  (or a focused `workspace-preferences.ts` if the file gets large):
  - `workspaceLocaleValues = ["en-US", "en-GB", "nl-NL", ...] as const`
    — the exact list is product's call but must include at least
    `en-US`, `en-GB`, and `nl-NL` for MVP. Keep it small.
  - `workspaceLocaleSchema = z.enum(workspaceLocaleValues)`.
- Add the start-of-week schema and exported values:
  - `workspaceStartOfWeekValues = ["sunday", "monday"] as const`
    — mirror the DB enum values verbatim. Per
    [operating-manual.md §12](../../dev/operating-manual.md),
    `@runsheet/validation` cannot import API DB enums; this is the
    documented duplication exception. A short comment in the file
    must call this out and reference `apps/api/src/db/enums/workspaces.ts`.
  - `workspaceStartOfWeekSchema = z.enum(workspaceStartOfWeekValues)`.
- Reuse the existing `trimmedNullableTimezone` (or its equivalent
  shape: trimmed string, `max(64)`, empty-coerced to `null`,
  `.nullable()`) for `defaultTimezone`. Do **not** add an `Intl`
  membership check here; that lives in task 05's API-local helper.
- Extend `updateWorkspaceInputSchema`:
  - Accept `defaultTimezone`, `defaultLocale`, and `startOfWeek` as
    optional fields. Each field accepts the typed value or `null`.
  - Generalize the existing `.refine((value) => value.name !== undefined || value.slug !== undefined, ...)`
    to use a generic predicate that returns true when **any** of
    `name`, `slug`, `defaultTimezone`, `defaultLocale`, or
    `startOfWeek` is `!== undefined`. Explicit `null` counts as
    supplied. The refine message stays the same: "Provide at least
    one field to update".
- Export the new schemas, types, and value arrays through
  `packages/validation/src/index.ts` so the dashboard can import
  them.

## Non-scope

- API-side runtime timezone helper — task 05.
- SDL changes — task 04.
- `mapper.ts`, `patches.ts`, resolver, and repo edits — task 06.
- Validation tests beyond a focused unit pass — see Test
  Expectations.

## Implementation Notes

- Keep `@runsheet/validation` portable. It must not import any
  `apps/api/**` modules and must not call `Intl` at module load
  time. Per [operating-manual.md §12](../../dev/operating-manual.md):
  "`packages/validation` may own portable validation constants
  shared with the dashboard. It must not import API DB enums or
  server-only modules."
- The duplication of `workspaceStartOfWeekValues` between
  `@runsheet/validation` and `@/db/enums` is intentional and the
  one place where the operating-manual rule explicitly tolerates a
  duplicate constant. Add a one-line comment explaining the reason.
- The generalized `.refine` predicate should iterate over the keys
  rather than hard-coding a long boolean expression — keeps the
  refine maintainable when future fields are added.
- Confirm `z.enum(...)` rejects unknown values with a Zod issue
  whose `path` is `["defaultLocale"]` / `["startOfWeek"]` so the
  resolver can surface field-level errors.

## Likely Files / Modules

- `packages/validation/src/index.ts` (extend, or extract to)
- `packages/validation/src/workspace-preferences.ts` (new, optional)
- (Re-exports if a new file is added.)

## Acceptance Criteria

- `workspaceLocaleSchema`, `workspaceLocaleValues`,
  `workspaceStartOfWeekSchema`, and `workspaceStartOfWeekValues` are
  exported from `@runsheet/validation`.
- `updateWorkspaceInputSchema.parse` succeeds when any of
  `name`, `slug`, `defaultTimezone`, `defaultLocale`, or
  `startOfWeek` is supplied alone.
- `updateWorkspaceInputSchema.parse({ defaultLocale: null })`
  succeeds (explicit clearing is supplied).
- `updateWorkspaceInputSchema.parse({})` still fails with the
  existing "Provide at least one field to update" message.
- `updateWorkspaceInputSchema.parse({ defaultLocale: "xx-ZZ" })`
  fails with the issue path `["defaultLocale"]`.
- `updateWorkspaceInputSchema.parse({ startOfWeek: "friday" })`
  fails with the issue path `["startOfWeek"]`.

## Test Expectations

- Add focused Zod unit tests (`*.test.ts`) for the new schemas and
  the generalized refine. Co-locate beside the source file. These
  tests are pure and require no DB.

## Permission / Security Notes

- N/A. Validation rejects invalid input; permission enforcement
  remains in `update-workspace.ts` (task 06).

## Activity Logging Notes

- N/A in this task.

## Handoff Notes

- Task 04 mirrors these schemas into GraphQL SDL.
- Task 06 wires the schemas into the resolver and adds the
  runtime timezone helper call (from task 05).
