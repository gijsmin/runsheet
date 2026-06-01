# 02. Token helpers and config

## Goal

Add reset-token config, helpers, redaction coverage, and the new-password
validation rule.

## Dependencies

- Task 01.

## Scope

- Extend `apps/api/src/app/config.ts` with:
  - `TOKEN_SECRET`, required in production.
  - `PASSWORD_RESET_TTL_MINUTES`, code constant default 30.
- Add `apps/api/src/modules/auth/helpers/password-reset-token.ts`:
  - `generatePasswordResetToken()` returns
    `randomBytes(18).toString("base64url")` (exactly 24 base64url chars).
  - `hashPasswordResetToken(raw, secret)` returns
    `base64url(HMAC_SHA256(key = secret, message = raw)).slice(0, 24)`.
- Add or expose a `newPasswordSchema` in `@runsheet/validation`:
  - 8-128 characters.
  - At least one letter and one digit.
  - Symbols allowed.
  - Reject empty or whitespace-only values.
- Update `packages/observability/src/redaction.ts` to cover top-level and nested
  reset/change fields:
  - `token`
  - `tokenHash`
  - `passwordResetToken`
  - `resetUrl`
  - `currentPassword`
  - `newPassword`
  - email body fields if not already covered.

## Non-scope

- Reset repository.
- Resolver implementation.
- Dashboard form validation.

## Implementation Notes

- Prefer a new-password-specific schema unless the team intentionally wants to
  tighten login/register password acceptance globally.
- Document that `TOKEN_SECRET` rotation invalidates outstanding
  reset links in MVP.

## Acceptance Criteria

- Raw token length is exactly 24 base64url characters.
- Hash length is exactly 24 base64url characters.
- Different secrets produce different hashes.
- Production config fails without `TOKEN_SECRET`.
- Redaction tests prove raw tokens, reset URLs, and password fields are masked.

## Test Expectations

- Unit tests for token generation/hash determinism and length.
- Validation tests for accepted and rejected new passwords.
- Redaction tests for nested and top-level sensitive fields.
