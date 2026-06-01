# 01. GraphQL SDL additions for session management

## Goal

Add the GraphQL types, the new Query, and the two new mutations per
[0012 §New GraphQL surface](../../specs/0012-session-management.md).

## Dependencies

- 0001 core foundation.

## Scope

- Edit `apps/api/schema/auth.schema.graphql` to add:

  ```graphql
  type AuthSessionInfo {
    id: ID!
    userAgent: String
    ipAddress: String
    isCurrent: Boolean!
    createdAt: DateTime!
    expiresAt: DateTime!
  }

  type RevokeAllOtherSessionsPayload { revokedCount: Int! }

  type RevokeSessionPayload {
    session: AuthSessionInfo!
    signedOutCurrent: Boolean!
  }

  extend type Query {
    myActiveSessions: [AuthSessionInfo!]!
  }

  extend type Mutation {
    revokeSession(sessionId: ID!): RevokeSessionPayload!
    revokeAllOtherSessions: RevokeAllOtherSessionsPayload!
  }
  ```

- Run `pnpm codegen`.
- Confirm no field exposes `refresh_token_hash` or other sensitive fields. The
  session IP field intentionally exposes the stored IP address in full.

## Non-scope

- Resolver implementation — task 03.

## Likely Files / Modules

- `apps/api/schema/auth.schema.graphql`

## Acceptance Criteria

- The schema typechecks via `pnpm --filter @runsheet/api typecheck`.
- Codegen succeeds.

## Test Expectations

- None in this task.

## Permission / Security Notes

- The new types never expose refresh-hash. Session IP addresses are exposed in
  full by design.

## Activity Logging Notes

- N/A.

## Handoff Notes

- Task 02 adds the repo helpers; task 03 wires the resolvers.
