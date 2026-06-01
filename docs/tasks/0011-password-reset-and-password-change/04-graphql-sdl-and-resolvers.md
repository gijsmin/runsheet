# 04. GraphQL SDL and resolvers

## Goal

Add the three password reset/change mutations with stable, conservative
security behavior.

## Dependencies

- Task 01 data model.
- Task 02 token/config/validation helpers.
- Task 03 repository helpers.
- Task 05 email outbox integration and 0010 sensitive-outbox dependency.

## Scope

- Update `apps/api/schema/auth.schema.graphql` with:

  ```graphql
  input RequestPasswordResetInput {
    email: String!
  }

  input ResetPasswordInput {
    token: String!
    newPassword: String!
  }

  input ChangePasswordInput {
    currentPassword: String!
    newPassword: String!
    signOutOtherSessions: Boolean = true
  }

  extend type Mutation {
    requestPasswordReset(input: RequestPasswordResetInput!): SuccessResponse!
    resetPassword(input: ResetPasswordInput!): SuccessResponse!
    changePassword(input: ChangePasswordInput!): SuccessResponse!
  }
  ```

- Run `pnpm codegen`.
- Implement `requestPasswordReset`:
  - Same success response for known and unknown emails.
  - Same HTTP status, response body shape, and response headers for known and
    unknown emails; timing should be comparable but tests should not rely on
    brittle CI timing thresholds.
  - Known accounts transact: lock identity/user, supersede active resets, insert
    new hash row, enqueue sensitive reset email.
  - Repeated requests inside the 0010 forgot-password collapse window do not
    supersede the existing reset row and do not enqueue a new email.
  - Enqueue/render failure rolls back and still returns generic success.
- Implement `resetPassword`:
  - Validate new password before consuming token.
  - Atomically consume token with `markUsedIfValidByHash`.
  - Fetch the password identity, reject missing identity generically, and reject
    new passwords that verify against the existing hash. These failures roll
    back token consumption.
  - Update password identity.
  - Revoke all sessions.
  - Clear auth cookies defensively.
  - Enqueue password-changed email.
- Implement `changePassword`:
  - `requireAuth(ctx)`.
  - Missing password identity returns `INVALID_INPUT`.
  - Wrong current password returns `INVALID_CREDENTIALS`.
  - New password must pass strength rules and differ from current password.
  - Current session survives.
  - `signOutOtherSessions !== false` revokes non-current sessions only.
  - Enqueue password-changed email.

## Error Contract

Use shared uppercase `ErrorCode` values only:

- `INVALID_INPUT`
- `INVALID_CREDENTIALS`
- `UNAUTHENTICATED`
- `RATE_LIMITED`

Do not introduce lowercase API `extensions.code` values.

## Non-scope

- Dashboard wiring.
- Rate-limit implementation details beyond operation names.

## Acceptance Criteria

- No raw token, token hash, reset URL, password, email body, or plaintext
  recipient appears in responses or logs.
- Reset invalid/expired/used/superseded/malformed/identity-missing cases map to
  the same public `INVALID_INPUT` reset error.
- Password reset revokes all sessions and does not auto-login.
- Password change keeps the current session and applies the checkbox semantics
  exactly.
- `system.password_changed.v1` enqueue failure rolls back reset/change and
  returns a generic server error to the authorized caller; for
  `requestPasswordReset`, enqueue failure still returns generic success to avoid
  enumeration.

## Test Expectations

- Integration coverage is owned by task 10.
