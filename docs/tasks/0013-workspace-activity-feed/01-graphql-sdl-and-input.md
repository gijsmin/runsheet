# 01. GraphQL SDL for workspace activity

## Goal

Add the `WorkspaceActivityFilterInput` and the `workspaceActivity`
query field per
[0013 §SDL additions](../../specs/0013-workspace-activity-feed.md).

## Dependencies

- 0001.

## Scope

- Edit `apps/api/schema/activity.schema.graphql` (or a new file) to
  add the input type and extend `Query`:

  ```graphql
  input WorkspaceActivityFilterInput {
    actorUserIds: [ID!]
    types: [String!]
    since: DateTime
    until: DateTime
    includeEventScoped: Boolean
  }

  extend type Query {
    workspaceActivity(
      workspaceId: ID!
      filter: WorkspaceActivityFilterInput
      first: Int
      after: String
    ): ActivityConnection!
  }
  ```

- Reuse the existing `ActivityConnection`, `ActivityEdge`, and
  `ActivityLogEntry` types. Verify they have a `totalCount` field
  already; if not, this spec uses `pageInfo.hasNextPage` only and the
  field can be added later.
- Run `pnpm codegen`.

## Likely Files / Modules

- `apps/api/schema/activity.schema.graphql`

## Acceptance Criteria

- SDL typechecks; codegen succeeds.

## Test Expectations

- None in this task.

## Permission / Security Notes

- N/A (SDL only).

## Activity Logging Notes

- N/A.

## Handoff Notes

- Task 02 backs the SDL with a repository helper.
