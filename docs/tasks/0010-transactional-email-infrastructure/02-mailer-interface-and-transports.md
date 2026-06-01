# 02. Mailer interface and transports

## Goal

Implement the typed `Mailer` interface, the `smtp.ts` (`nodemailer`)
transport, the `capture.ts` transport (no network), the mailer factory
that selects between them at boot, and the bounded retry behavior.

## Context

[0010 §Backend module layout](../../specs/0010-transactional-email-infrastructure.md)
specifies the file layout. The interface should be small enough that
downstream modules (invitation, password reset) consume it without
caring about the provider.

## Dependencies

- Task 01 (config + recipientHash).

## Scope

- Add `apps/api/src/modules/mail/types.ts` with the documented
  `MailerSendInput`, `MailerSendResult`, and `Mailer` types.
- Add `apps/api/src/modules/mail/transport/smtp.ts`:
  - Builds a `nodemailer` `Transporter` from `config.mail` (host, port,
    secure, auth).
  - `send(input)` calls `transporter.sendMail(...)` and maps the
    result.
  - Implements bounded retry: up to `config.mail.maxRetries`,
    exponential backoff starting at `config.mail.retryBackoffMs`,
    retrying only on transient errors (codes that look transient:
    `EAI_AGAIN`, `ETIMEDOUT`, SMTP 4xx). 5xx and 401 fail immediately.
- Add `apps/api/src/modules/mail/transport/capture.ts`:
  - Uses `nodemailer.createTransport({ jsonTransport: true })` for
    deterministic capture.
  - Records each send in an in-memory `MailerCapture` log accessible
    to tests via a small accessor.
  - Prints the rendered envelope (recipient, subject, text body
    preview) to stdout when `NODE_ENV !== 'production'` and
    `MAIL_TRANSPORT === 'capture'`. The stdout output is human-facing
    CLI output, not the structured logger — same precedent as the
    invitation seed-data token print.
- Add `apps/api/src/modules/mail/mailer.ts`:
  - `createMailer(config)` returns the appropriate transport.
- Add `apps/api/src/modules/mail/module.ts` re-exporting the public
  factory and types.
- Wire the mailer into `appContext` so other modules access it via
  `appContext.mail.send(input)`.
- Add a small `MailerCapture` helper for tests, with `reset()` and
  `messages` accessors.

## Non-scope

- Templates — owned by task 03.
- Mutation wiring — owned by task 04.
- Logger redaction — owned by task 05.

## Implementation Notes

- Use the operating-manual's module layout
  ([§4](../../dev/operating-manual.md)): `module.ts`, `types.ts`,
  `mailer.ts`, no dotted filenames.
- Bounded retry should produce one log entry per attempt — see task 05.
- Tests run with the capture transport so the smtp transport is
  exercised via mocking the transporter only.

## Likely Files / Modules

- `apps/api/src/modules/mail/types.ts` (new)
- `apps/api/src/modules/mail/mailer.ts` (new)
- `apps/api/src/modules/mail/transport/smtp.ts` (new)
- `apps/api/src/modules/mail/transport/capture.ts` (new)
- `apps/api/src/modules/mail/module.ts` (new)
- `apps/api/src/app/app-context.ts` (register `appContext.mail`)
- `apps/api/src/modules/mail/capture-store.ts` (new — small in-memory
  log accessor for tests)

## Acceptance Criteria

- `appContext.mail.send(input)` works.
- SMTP transport invokes `nodemailer` with the documented env vars and
  applies bounded retry on transient errors.
- Capture transport records sends in memory and prints a stdout
  preview outside production.
- The mailer never reads `process.env` directly; it consumes
  `config.mail`.
- Tests can substitute the mailer via `createAppContext` overrides.

## Test Expectations

- Unit tests for the retry helper covering: success on first attempt,
  success after one transient failure, permanent failure exits early.
- Capture transport unit test asserting in-memory storage of a
  sent message.

## Permission / Security Notes

- No raw passwords or tokens flow through the mailer. The mailer never
  generates or hashes credentials.

## Activity Logging Notes

- The mailer writes no `activity_log` rows.

## Handoff Notes

- Task 03 adds the invitation template that this mailer accepts.
- Task 04 wires the invitation mutation.
