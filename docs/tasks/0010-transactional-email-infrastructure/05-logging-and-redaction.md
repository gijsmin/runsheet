# 05. Logging and redaction

## Goal

Extend the pino redaction list and the operation log denylist so the
mailer never leaks email subjects, bodies, recipient addresses, or
provider credentials. Document the recipient-hash logging shape.

## Dependencies

- Task 02 (mailer transports).

## Scope

- Extend `packages/observability/src/redaction.ts`:
  - Add paths matching mailer-specific fields if they could appear in
    structured logs (e.g. `*.smtp.password`, `*.smtp.username`,
    `*.mail.body`, `*.mail.subject`, `*.mail.to`). Match the existing
    redaction syntax; do not weaken existing entries.
- Ensure the operation log (Yoga operation plugin) never logs GraphQL
  variables — already enforced in
  [operating-manual.md §1](../../dev/operating-manual.md). Confirm by
  inspecting the plugin config and add a comment if the redaction
  relies on the variables filter to keep `password` / `token` /
  `inviteLink` out.
- In `apps/api/src/modules/mail/transport/smtp.ts` and
  `capture.ts`, ensure every log call uses the documented shape:
  `{ template, recipientHash, attempt, durationMs, ok }` (or
  `{ ok: false, error: <message-only> }` for failures). The full
  `error` object must be stripped of stack traces that might contain
  the body.
- Add a small `mailLog(event, payload)` helper in the mail module to
  enforce the shape and avoid accidental leakage.

## Non-scope

- Activity rows (none for the mailer).
- Webhook ingestion (future).

## Implementation Notes

- Verify by manually grepping the mailer code for any `logger.info`,
  `logger.warn`, `logger.error` that includes anything other than the
  documented shape.

## Likely Files / Modules

- `packages/observability/src/redaction.ts`
- `apps/api/src/modules/mail/log.ts` (new — small helper)
- `apps/api/src/modules/mail/transport/smtp.ts`
- `apps/api/src/modules/mail/transport/capture.ts`

## Acceptance Criteria

- The structured logger receives only the documented shape from any
  mailer log call.
- Provider credentials never appear in logs.
- `redaction.ts` covers any mailer fields that could plausibly appear
  in structured logs.

## Test Expectations

- Unit test for `mailLog` shape enforcement (calling with the wrong
  shape should fail-fast).
- Manual verification with the capture transport printing to stdout
  while the structured logger remains clean.

## Permission / Security Notes

- The recipient hash uses the secret from task 01; do not log the
  secret.

## Activity Logging Notes

- N/A.

## Handoff Notes

- Task 06 covers the test coverage.
