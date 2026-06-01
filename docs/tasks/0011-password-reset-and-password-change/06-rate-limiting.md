# 06. Rate limiting

## Goal

Harden the existing Fastify rate-limit integration for all auth-sensitive
mutations and close the anonymous GraphQL operation bypass.

## Dependencies

- Task 04 for the mutation names.

## Scope

- Update `apps/api/src/core/http/rate-limit.ts`.
- Keep using the existing `@fastify/rate-limit` plugin and config vars:
  - `AUTH_RATE_LIMIT_PER_MINUTE` code constant
  - `AUTH_REFRESH_RATE_LIMIT_PER_MINUTE` code constant
- Ensure the auth GraphQL bucket covers:
  - `Login`
  - `Register`
  - `RequestPasswordReset`
  - `ResetPassword`
  - `ChangePassword`
- Detect auth mutation fields even when `operationName` is missing. Either parse
  the GraphQL document or reject anonymous auth mutations with the same
  conservative rate-limit/error behavior.
- Detect auth mutation fields even when `operationName` is present but arbitrary
  or misleading, for example `mutation Foo { requestPasswordReset(...) }`.
- Keep `POST /auth/refresh` in the refresh bucket.

## Non-scope

- Per-account lockout.
- Captcha.
- New rate-limit package installation; the package already exists.

## Acceptance Criteria

- Named auth operations are rate-limited.
- Anonymous GraphQL documents containing auth mutation fields are rate-limited or
  rejected; they cannot bypass limits by omitting `operationName`.
- Named GraphQL documents with non-canonical operation names but auth mutation
  fields are also rate-limited.
- Exceeded GraphQL requests return HTTP 429 and `extensions.code:
  "RATE_LIMITED"`.
- Logs never include GraphQL variables.

## Test Expectations

- Extend existing API rate-limit tests for `RequestPasswordReset`,
  `ResetPassword`, `ChangePassword`, anonymous mutation documents, and named
  operations such as `mutation Foo { requestPasswordReset(...) }`.
