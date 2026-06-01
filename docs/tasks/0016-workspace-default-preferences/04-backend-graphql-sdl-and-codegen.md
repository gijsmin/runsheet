# 04. Backend GraphQL SDL + codegen

## Goal

Extend the workspace GraphQL SDL with the `WorkspaceStartOfWeek`
enum and the three new nullable fields on `Workspace` and
`UpdateWorkspaceInput`, then run codegen to refresh
`@generated/resolvers`, `@generated/type-defs`, and the dashboard
`graphql-env.d.ts`.

## Dependencies

- 03 (validation schemas committed so the Zod enum values match the
  SDL enum values exactly).

## Scope

- Edit `apps/api/schema/workspace.schema.graphql`:
  - Add the GraphQL enum:
    ```graphql
    enum WorkspaceStartOfWeek {
      SUNDAY
      MONDAY
    }
    ```
  - Add three nullable fields to `type Workspace`:
    ```graphql
    defaultTimezone: String
    defaultLocale: String
    startOfWeek: WorkspaceStartOfWeek
    ```
  - Mirror three optional fields on `input UpdateWorkspaceInput`:
    ```graphql
    defaultTimezone: String
    defaultLocale: String
    startOfWeek: WorkspaceStartOfWeek
    ```
  - All three input fields are optional/nullable so callers can
    omit them or pass `null` to clear (see 0016 §D11 and the
    refine in task 03).
- Run `pnpm codegen` so:
  - `@generated/resolvers` reflects the new resolver signature.
  - `@generated/type-defs` reflects the new enum / fields.
  - `apps/api/generated/schema.graphql` (consumed by the dashboard)
    is regenerated.
- Run `pnpm codegen:check` to confirm no drift.

## Non-scope

- Resolver / mapper / repo wiring — task 06.
- Dashboard gql.tada document changes — task 08.
- Tests — task 07.

## Implementation Notes

- Use SCREAMING_SNAKE for GraphQL enum values
  (`SUNDAY`, `MONDAY`) per the existing repo convention
  (see other GraphQL enums in `apps/api/schema/*.schema.graphql`).
  The resolver maps to the lowercase DB enum values
  (`sunday`/`monday`) in task 06.
- Do not expose the three fields on any list or aggregate type
  that is not workspace-scoped. They live only on `Workspace`.
- Per [operating-manual.md §5](../../dev/operating-manual.md), SDL
  exposes product contract fields; do not introduce a parallel
  `WorkspaceSettings` type — the fields land directly on `Workspace`.

## Likely Files / Modules

- `apps/api/schema/workspace.schema.graphql`
- `apps/api/generated/schema.graphql` (regenerated)
- `apps/api/generated/resolvers.ts` (regenerated, do not hand-edit)
- `apps/api/generated/type-defs.ts` (regenerated, do not hand-edit)
- `apps/dashboard/graphql-env.d.ts` (regenerated, do not hand-edit)

## Acceptance Criteria

- `pnpm codegen` runs to completion and produces no diff besides
  the SDL additions and the regenerated artifacts.
- `pnpm codegen:check` passes after the codegen run.
- `pnpm typecheck` passes — note that resolver wiring (task 06)
  may temporarily land alongside SDL to keep type checks green;
  if this task lands alone, the existing `updateWorkspaceResolver`
  must still type-check with the new optional input fields
  ignored (which it will, because they default to `undefined`).
- No hand-edits to any file under `generated/` or in
  `apps/dashboard/graphql-env.d.ts`.

## Test Expectations

- N/A in this task. Behavior tests live in task 07.

## Permission / Security Notes

- N/A. The mutation signature does not change; the existing
  `requireWorkspacePermission(..., "workspace.update")` guard
  continues to apply.

## Activity Logging Notes

- N/A in this task.

## Handoff Notes

- Task 05 adds the API-local timezone helper consumed by task 06.
- Task 06 wires the new fields through the resolver, repo, and
  mapper.
- Task 08 consumes the regenerated dashboard `graphql-env.d.ts`
  to extend gql.tada documents.
