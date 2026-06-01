# 10. Tests

## Goal

Add backend, unit/helper, frontend helper, redaction, and rate-limit coverage for
the full 0011 behavior.

## Dependencies

- Tasks 01-09.

## Backend integration tests

Suggested files:

- `apps/api/src/modules/auth/mutations/request-password-reset.integration.test.ts`
- `apps/api/src/modules/auth/mutations/reset-password.integration.test.ts`
- `apps/api/src/modules/auth/mutations/change-password.integration.test.ts`
- Extend `apps/api/src/app/rate-limit.test.ts` or add a focused auth
  rate-limit test.

Required cases:

- Known and unknown reset emails return the same success shape.
- Known reset queues one `system.forgot_password.v1` email through the sensitive
  outbox path; unknown queues none.
- Multiple reset requests supersede older tokens; only newest token succeeds.
- A repeated reset request inside the 0010 forgot-password collapse window does
  not supersede the existing reset row and leaves the already emailed token
  usable.
- Concurrent reset requests leave one active unused/unsuperseded row.
- Enqueue/render failure rolls back the reset row and does not expose account
  existence.
- Valid reset updates password, marks token used, clears cookies defensively,
  revokes every session, and allows login with the new password.
- Missing, malformed, expired, used, superseded, and identity-missing reset
  tokens all return the same `INVALID_INPUT` public error with no side effects.
- `expires_at == now` is invalid.
- Concurrent reset submissions cannot both succeed.
- Weak or identical new password rejects before token consume.
- Change password rejects unauthenticated callers, missing password identity,
  wrong current password, weak new password, and identical new password.
- Change password default/checked revokes non-current sessions only.
- Change password unchecked leaves other sessions active.
- Auth mutation rate limiting covers named and anonymous GraphQL documents.
- Auth mutation rate limiting covers misleading names, for example
  `mutation Foo { requestPasswordReset(...) }`.

## Backend unit/helper tests

- `password-reset-token.test.ts`
  - 24-character raw tokens.
  - 24-character deterministic HMAC hashes.
  - different secrets produce different hashes.
- `password-reset-validity.test.ts`
  - public invalid result for missing, expired, used, and superseded states.
- validation tests for `newPasswordSchema`.
- redaction tests for token/reset URL/current password/new password/email body
  fields.
- operation logger tests proving variables are not logged.

## Frontend pure-helper tests

Suggested files:

- `apps/dashboard/src/modules/auth/lib/password-reset-form-state.test.ts`
- `apps/dashboard/src/modules/auth/lib/password-reset-error-map.test.ts`
- `apps/dashboard/src/modules/auth/lib/reset-password-form-state.test.ts`
- `apps/dashboard/src/modules/account/lib/change-password-form-state.test.ts`
- `apps/dashboard/src/modules/account/lib/change-password-error-map.test.ts`

Required cases:

- Forgot-password validation, loading, confirmation, and resend cooldown.
- Reset missing token, weak password, confirm mismatch, success, and generic
  invalid-link mapping.
- Change-password current/new/confirm validation, default checkbox checked,
  checked/unchecked success copy, and error mapping.

## Verification commands

Run the narrowest useful tests during implementation, then before completion:

- `pnpm --filter @runsheet/api test`
- `pnpm --filter @runsheet/api test:integration`
- `pnpm --filter @runsheet/dashboard test`
- `pnpm codegen:check`
- `pnpm db:check`
- `pnpm typecheck`
- `pnpm lint`

## Acceptance Criteria

- Tests cover every blocker called out in the revised spec.
- Fixtures and captured logs do not include raw tokens, reset URLs, token
  hashes, passwords, plaintext email bodies, plaintext recipients, or GraphQL
  variables. Persisted `recipient_email` remains governed by 0010.
