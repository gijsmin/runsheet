# 04. Dashboard gql.tada document and hook

## Goal

Add the handwritten gql.tada document and hook for the
`workspaceActivity` connection.

## Dependencies

- Task 01.

## Scope

- Add `apps/dashboard/src/graphql/queries/workspace-activity.ts`
  selecting the connection (edges + pageInfo + cursor + node fields
  needed for rendering).
- Add `apps/dashboard/src/modules/workspaces/activity/api/use-workspace-activity.ts`
  with pagination support (Load more state).

## Non-scope

- The page UI — task 06.

## Likely Files / Modules

- The new files listed above.

## Acceptance Criteria

- The document typechecks; the hook compiles and exposes
  `{ rows, hasNextPage, isFetching, fetchNext, error }`.

## Test Expectations

- None in this task.

## Permission / Security Notes

- N/A.

## Activity Logging Notes

- N/A.

## Handoff Notes

- Task 05 promotes the shared helpers; task 06 builds the UI.
