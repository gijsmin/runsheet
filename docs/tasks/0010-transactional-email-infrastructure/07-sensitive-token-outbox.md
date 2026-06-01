# 07. Sensitive token-bearing outbox bodies

## Goal

Prevent raw token-bearing URLs from being persisted in plaintext email outbox
body columns before password reset email from 0011 ships.

## Dependencies

- Current 0010 `packages/email` registry and `email_outbox` implementation.
- 0011 password reset email integration.

## Scope

- Add `MAIL_OUTBOX_BODY_ENCRYPTION_KEY` to `apps/api/src/app/config.ts`.
- Mark token-bearing templates in the email registry with a flag such as
  `containsTokenUrl: true`.
- Update `enqueueEmail` so rendered `html` and `text` for those templates are
  encrypted before insertion into `email_outbox`.
- Update the worker so encrypted bodies are decrypted only immediately before
  provider send.
- Keep capture-provider developer output available after decrypting through the
  approved capture surface.
- Ensure rendered subjects for sensitive templates do not include raw token URLs.
- Keep retention purge behavior for encrypted bodies.

## Non-scope

- Encrypting plaintext `recipient_email`; 0010 still governs recipient storage.
- Changing password reset token generation; owned by 0011.
- SMTP provider work.

## Implementation Notes

- Use authenticated encryption with a random nonce per field and an encoded
  envelope that includes a version and key id.
- Do not log plaintext `html`, `text`, reset URLs, invite URLs, verification
  URLs, provider payloads, or encryption keys.
- Invitation emails also contain token URLs, so the sensitive-body path must not
  regress existing invitation delivery.

## Acceptance Criteria

- Password reset, invitation, and verification template bodies containing raw
  token URLs are not stored plaintext in `email_outbox.html` or
  `email_outbox.text`.
- The worker can send encrypted-body rows through capture and real providers.
- Body purge clears encrypted bodies at the documented retention deadline.
- Tests prove raw token URLs are absent from persisted plaintext columns and
  structured logs.
- 0011 can depend on this task before enabling reset email sending.

## Test Expectations

- Unit tests for encrypt/decrypt helpers, wrong-key failure, malformed envelope
  failure, and nonce uniqueness.
- Outbox enqueue tests proving sensitive template rows are encrypted.
- Worker/capture tests proving decrypted content is sent only through provider
  payloads.
- Redaction tests proving token URLs and body fields remain masked in logs.
