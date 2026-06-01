# 07. Dashboard GraphQL and hooks

## Goal

Add typed dashboard GraphQL documents and hooks for password reset and password
change.

## Dependencies

- Task 04 GraphQL SDL and resolvers.

## Scope

- Add gql.tada mutation documents:
  - `apps/dashboard/src/graphql/mutations/request-password-reset.ts`
  - `apps/dashboard/src/graphql/mutations/reset-password.ts`
  - `apps/dashboard/src/graphql/mutations/change-password.ts`
- Add hooks under the existing auth/account module patterns, likely:
  - `apps/dashboard/src/modules/auth/api/use-request-password-reset.ts`
  - `apps/dashboard/src/modules/auth/api/use-reset-password.ts`
  - `apps/dashboard/src/modules/account/api/use-change-password.ts`
- Run `pnpm codegen`.

## Non-scope

- Form UI implementation.
- New `/account/*` routes.

## Acceptance Criteria

- Operation names are `RequestPasswordReset`, `ResetPassword`, and
  `ChangePassword` so backend rate limiting sees them.
- Generated GraphQL artifacts are produced by codegen, not hand-edited.
- Hooks expose typed loading, success, and error states consistent with existing
  dashboard API hook patterns.

## Test Expectations

- Typecheck covers the documents/hooks.
- Form-state tests are owned by task 10.
