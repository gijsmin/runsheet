# 02. Backend token mechanism + repo

## Goal

Implement the HMAC token hash helper using `TOKEN_SECRET`,
the public verify URL helper, and the `email_verifications`
repository with insert / supersede / consume / find-by-hash methods.

## Dependencies

- Task 01 (schema).

## Scope

### Config/constants

- `TOKEN_SECRET` (required at boot in production; dev/test may follow the
  existing auth-secret fallback pattern).
- `EMAIL_VERIFICATION_TTL_HOURS` (code constant, default 24).
- `EMAIL_VERIFICATION_REQUESTS_PER_USER_PER_HOUR` (code constant,
  default 5).
- `EMAIL_VERIFICATION_REQUESTS_PER_IP_PER_HOUR` (code constant,
  default 20).
- `EMAIL_VERIFICATION_VERIFY_ATTEMPTS_PER_IP_PER_HOUR` (code constant,
  default 60).
- Public app origin uses the existing dashboard origin config
  (`DASHBOARD_ORIGIN` today, exposed as `env.dashboardOrigins`).
- Document `TOKEN_SECRET` in `apps/api/.env.example`.
- Boot-time validation rejects missing/blank production secret and
  nonsensical origin values.

### Token helper

In `apps/api/src/modules/auth/helpers/email-verification-token.ts`:

```ts
const EMAIL_VERIFICATION_TOKEN_PATTERN = /^[A-Za-z0-9_-]{24}$/;

export function generateEmailVerificationToken(): string {
  return randomBytes(18).toString("base64url");
}

// Hash existing raw
export function hashEmailVerificationToken(raw: string): string {
  return createHmac("sha256", env.TOKEN_SECRET)
    .update(raw)
    .digest("base64url")
    .slice(0, 24);
}

export function isEmailVerificationTokenFormat(raw: string): boolean {
  return EMAIL_VERIFICATION_TOKEN_PATTERN.test(raw);
}
```

Pattern mirrors 0011's password-reset token mechanism. Keep the secret
read inside `apps/api/src/app/config.ts`; helpers import `env` rather
than reading `process.env` directly.

Add a small bounded collision-retry helper that task 03 can call:
generate token → hash → attempt insert; on global `token_hash` unique
collision, retry a small bounded number of times; if the budget is
exhausted, fail internally and log a safe event without raw
token/hash/URL/email.

### URL helper

Update `packages/email/src/build-url.ts` so `buildEmailVerifyUrl(origin,
rawToken)` returns an absolute `/verify-email?token=<encoded>` URL using
the public dashboard/app origin. Existing preview data must also use the
same route shape. This corrects the current legacy
`/verify-email/<token>` helper shape.

All backend verification-email helpers must import and use
`buildEmailVerifyUrl` rather than composing verification URLs inline.

### Repository

In `apps/api/src/db/repositories/email-verifications.repo.ts`:

- `insert({ userId, tokenHash, emailAtRequestTime, expiresAt, requestedIp?, requestedUserAgent? }): Promise<EmailVerificationRow>`.
- `supersedeForUser(userId): Promise<void>` — sets `superseded_at = now()` on all unconsumed unsuperseded rows for the user.
- `findByHash(tokenHash): Promise<EmailVerificationRow | null>` —
  returns the row if found; resolver/helper logic applies the generic
  invalid-link behavior for expired/consumed/superseded rows so all
  token failures remain indistinguishable.
- `consumeIfActive({ id, consumedAt }): Promise<EmailVerificationRow | null>` —
  conditional update with `consumed_at IS NULL AND superseded_at IS NULL
  AND expires_at > consumedAt`; returns the row if successfully consumed,
  null if already consumed/superseded/expired.
- `countCreatedForUserSince({ userId, since }): Promise<number>` for
  the per-user hourly resend bucket.
- `countCreatedForIpSince({ requestedIp, since }): Promise<number>` for
  the per-IP hourly resend bucket. Add supporting indexes such as
  `(user_id, created_at)` and `(requested_ip, created_at)` if query plans
  need them.
- `lockUserVerificationRows(userId): Promise<void>` or an equivalent
  transaction-level serialization helper used before supersede + insert,
  mirroring the password-reset rotation pattern. If implementation
  chooses retry-on-`email_verifications_user_active_idx` instead, document
  that as the task outcome and test it. Do not treat active-token unique
  conflicts as token-hash collisions.

## Non-scope

- GraphQL mutations (task 03).
- Outbox enqueue orchestration (task 03 / 04).

## Implementation Notes

- HMAC + truncated-to-24-chars matches 0011's pattern; reuse the
  base64url helper if shared.
- Repository methods never open transactions themselves. Callers pass the
  transaction-scoped `repos` bundle so supersede + insert + enqueue can
  commit or roll back together.
- Repositories remain data-access only: no token generation, hashing,
  URL construction, email normalization, or resolver orchestration.

## Likely Files / Modules

- `apps/api/src/modules/auth/helpers/email-verification-token.ts` (new)
- `apps/api/src/db/repositories/email-verifications.repo.ts` (new)
- `apps/api/src/db/repositories/index.ts` (register repo)
- `apps/api/src/app/config.ts` (env vars)
- `apps/api/.env.example` (document new env vars)
- `packages/observability/src/redaction.ts` (token alias redaction, if
  needed)
- `packages/email/src/build-url.ts` (fix verify URL helper)
- `packages/email/src/preview/preview-data.ts` (route shape)
- `packages/email/src/render.test.ts` or focused URL helper test

## Acceptance Criteria

- Token helper produces deterministic hash for a given raw + secret.
- Raw token length is exactly 24 chars; hash length is exactly 24 chars.
- Malformed tokens fail the format helper.
- Different secrets produce different hashes.
- Bounded collision retry behavior is available to task 03 and called
  out in tests.
- Repo methods compile and pass unit tests.
- Env/config enforced at boot.
- `buildEmailVerifyUrl` builds `/verify-email?token=...`.
- Concurrent resend serialization leaves exactly one active row.

## Test Expectations

- Unit tests for token generation, format validation, deterministic hash,
  hash length, different-secret behavior, bounded collision retry, and
  verify URL construction.
- Unit tests for each repo method (covered in task 08).

## Permission / Security Notes

- Raw token never persisted; only the truncated HMAC hash.
- Secret rotation invalidates outstanding tokens (acceptable —
  TTL is 24h).
- Do not log raw email, raw token, token hash, or raw verification URL.
- Ensure redaction covers likely email-verification token aliases such as
  `rawToken`, `raw_token`, `verificationToken`,
  `verification_token`, `emailVerificationToken`, and
  `email_verification_token`.

## Activity Logging Notes

- N/A.

## Handoff Notes

- Task 03 builds the mutations on top of this repo.
