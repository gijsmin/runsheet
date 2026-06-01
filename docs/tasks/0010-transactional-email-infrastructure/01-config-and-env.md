# 01. Config and environment validation

## Goal

Add the email environment variables documented in
[0010 §Environment variables](../../specs/0010-transactional-email-infrastructure.md)
to `apps/api/src/app/config.ts`, validate them, and expose a typed
`config.mail` object plus a `recipientHash(email)` helper backed by the
new `MAIL_RECIPIENT_HASH_SECRET`.

## Context

[Operating manual §1](../../dev/operating-manual.md) restricts
`process.env` reads to `apps/api/src/app/config.ts`. The mail
infrastructure must follow that rule.

## Dependencies

- None.

## Scope

- Extend `apps/api/src/app/config.ts`:
  - Validate `MAIL_TRANSPORT` against `["smtp", "capture"]`, default
    `"capture"` outside production.
  - Validate `MAIL_FROM_ADDRESS` (email shape; required in prod).
  - Read `MAIL_FROM_NAME`, `MAIL_REPLY_TO`, `MAIL_MAX_RETRIES` (default
    `2`), `MAIL_RETRY_BACKOFF_MS` (default `500`).
  - When `MAIL_TRANSPORT === 'smtp'`, require `SMTP_HOST`, `SMTP_PORT`
    (integer), `SMTP_SECURE` (boolean), `SMTP_USERNAME`,
    `SMTP_PASSWORD`. Fail fast in production when missing.
  - Require `MAIL_RECIPIENT_HASH_SECRET` in production.
- Expose `config.mail` (typed) on `appContext`.
- Add `apps/api/src/modules/mail/redaction.ts` with
  `recipientHash(email)`:
  - `hmacSha256(config.mail.recipientHashSecret, normalizeEmail(email))`
    truncated base64url, 16 chars.
  - Pure function; test via unit test.

## Non-scope

- Mailer transports — owned by task 02.
- Templates — owned by task 03.
- Mutation wiring — owned by task 04.

## Implementation Notes

- Use the same zod-validation pattern the existing config block uses.
- Do not log secrets. Tests for missing env should assert the thrown
  error mentions which var was missing without leaking the value.

## Likely Files / Modules

- `apps/api/src/app/config.ts`
- `apps/api/src/modules/mail/redaction.ts` (new)
- `apps/api/src/modules/mail/redaction.test.ts` (new)

## Acceptance Criteria

- `config.mail` is typed and reflects the documented env vars.
- Production boot fails fast with a clear error when required vars
  are missing.
- Local dev with `MAIL_TRANSPORT=capture` (default) requires no
  additional env.
- `recipientHash` is stable for a given input + secret and changes
  with either.

## Test Expectations

- Unit tests for `recipientHash` (round-trip + different secret).
- Manual verification of the fail-fast behavior (no automated test
  exercises process startup).

## Permission / Security Notes

- The hash secret must never be logged.

## Activity Logging Notes

- N/A.

## Handoff Notes

- Task 02 builds on the typed `config.mail` object.
