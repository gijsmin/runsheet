# 06. Backend `updateWorkspace` wiring

## Goal

Extend the existing `updateWorkspace` mutation pipeline end-to-end
so the three new fields are validated, persisted, diffed, and
recorded as a `workspace.updated` activity row with snake_case
metadata keys. No new mutation, no new permission key, no new
activity type.

## Dependencies

- 03 (validation schemas).
- 04 (SDL + codegen).
- 05 (timezone helper).

## Scope

- Extend `apps/api/src/db/repositories/workspaces.repo.ts`:
  - Extend the local `UpdateWorkspaceInput` type to include
    `defaultTimezone`, `defaultLocale`, and `startOfWeek`
    (`Partial<Pick<NewWorkspace, "name" | "slug" | "defaultTimezone" | "defaultLocale" | "startOfWeek">>`).
  - In `update(id, input)`, conditionally forward each new key when
    it is present in `input`, preserving explicit `null` and
    dropping `undefined` (same shape as the existing `name`/`slug`
    handling).
- Extend `apps/api/src/modules/workspaces/workspace/patches.ts`:
  - `buildWorkspacePatch` must accept and forward
    `defaultTimezone`, `defaultLocale`, and `startOfWeek` from the
    parsed input. Preserve explicit `null` (clears the column).
- Extend `apps/api/src/modules/workspaces/workspace/mapper.ts`:
  - The workspace parent shape and `toGraphQLWorkspace` must expose
    `defaultTimezone`, `defaultLocale`, and `startOfWeek` from the
    row. Map the lowercase DB enum (`sunday`/`monday`)
    to the SCREAMING_SNAKE GraphQL enum (`SUNDAY`/`MONDAY`)
    via a small case map, matching how other DB-enum → GraphQL-enum
    fields are handled in the codebase.
- Update `apps/api/src/modules/workspaces/mutations/update-workspace.ts`:
  - After `parseInput(updateWorkspaceInputSchema, input)`, when
    `parsed.defaultTimezone` is a non-null string, call
    `assertValidWorkspaceTimezone(parsed.defaultTimezone)` from
    task 05. Let any thrown `ApiError` bubble — the existing
    `parseInput`/throw plumbing produces the field-level error.
  - Pass the parsed input into `buildWorkspacePatch` as today.
  - Continue to compute `changes = diffFields(current, patch)` and
    short-circuit when `changes` is empty.
  - Inside the existing transaction, call
    `repos.workspaces.update(workspaceId, patch)` and then
    `recordWorkspaceUpdated(repos, { workspaceId, actorUserId, workspaceName, changes })`.
    The `changes` object will already use snake_case keys because
    `diffFields` keys off the Drizzle row shape, which is the DB
    column names. **Confirm this** during implementation; if the
    diff keys are camelCase due to the Drizzle inferred type, map
    them to snake_case in the activity helper before recording.
- No changes to the resolver's authorization sequence; the existing
  `requireWorkspacePermission(ctx, workspaceId, "workspace.update")`
  call is reused.

## Non-scope

- Tests — task 07.
- Dashboard wiring — task 08.
- Any new mutation, permission, or activity type.

## Implementation Notes

- Per [operating-manual.md §4](../../dev/operating-manual.md),
  activity rows are written inside the transaction using the
  transaction's `repos`. Do not call `recordActivity` directly;
  continue to use `recordWorkspaceUpdated`.
- Per [operating-manual.md §5](../../dev/operating-manual.md),
  keep the resolver near the top of the file; extract any new
  helper functions below.
- Per the spec §D8, activity metadata keys must be the snake_case
  DB column names: `default_timezone`, `default_locale`,
  `start_of_week`. Verify this by inspecting an integration test
  output (task 07). If `diffFields` returns camelCase, add a small
  key-rewrite step in `recordWorkspaceUpdated` (or a focused
  helper) that maps `{ defaultTimezone → default_timezone, defaultLocale → default_locale, startOfWeek → start_of_week }`
  before persisting the activity row. Keep the rewrite local to
  the workspace activity helper; do not change `diffFields`.
- The existing `assertSafeActivityMetadata` denylist check
  (`core/activity/metadata.ts`) is unaffected — the new keys do
  not match any denylisted pattern.
- Per [operating-manual.md §7](../../dev/operating-manual.md), do
  not duplicate the `WorkspaceStartOfWeek` union in resolver,
  mapper, or repo files. Import it from `@/db/enums`.

## Likely Files / Modules

- `apps/api/src/db/repositories/workspaces.repo.ts`
- `apps/api/src/modules/workspaces/workspace/patches.ts`
- `apps/api/src/modules/workspaces/workspace/mapper.ts`
- `apps/api/src/modules/workspaces/workspace/activity.ts` (only if
  snake_case key mapping is required there)
- `apps/api/src/modules/workspaces/mutations/update-workspace.ts`

## Acceptance Criteria

- `updateWorkspace` accepts any subset of the three new fields and
  persists them on the row.
- Setting a value to `null` clears the column.
- A no-op call (same values) writes no activity row and returns
  the workspace unchanged, matching today's behavior.
- A multi-field change writes exactly one `workspace.updated`
  activity row whose `metadata` contains every changed field under
  snake_case keys.
- An invalid timezone produces `INVALID_TIMEZONE` with
  `path: ["defaultTimezone"]`.
- An invalid locale or start-of-week is caught by Zod / GraphQL
  enum validation, returning the standard field-level error
  shape.
- The mapper exposes the three new fields on the returned
  `Workspace`.
- `pnpm typecheck` passes.

## Test Expectations

- Backend integration coverage lives in task 07.

## Permission / Security Notes

- The `requireWorkspacePermission(..., "workspace.update")` guard
  remains the sole authorization gate. No new key.
- Workspace isolation is preserved — `workspaceId` is derived
  from the verified membership, not from the input.
- The metadata denylist in
  `apps/api/src/core/activity/metadata.ts` continues to apply.

## Activity Logging Notes

- Reuses `workspace.updated`. Metadata keys are snake_case
  (`default_timezone`, `default_locale`, `start_of_week`). One
  row per mutation; multi-field updates collapse into one row.

## Handoff Notes

- Task 07 adds the integration tests that pin the activity
  metadata shape down to a literal `{ "default_timezone": { "from": null, "to": "Europe/Amsterdam" } }`
  comparison.
- Task 08 extends the dashboard's gql.tada documents to read the
  three new fields and to send them in the mutation payload.
