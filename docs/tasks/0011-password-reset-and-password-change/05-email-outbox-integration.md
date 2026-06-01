# 05. Email outbox integration

## Goal

Integrate 0011 with the current 0010 email architecture without persisting raw
reset links in plaintext.

## Dependencies

- 0010 transactional email infrastructure.
- 0010 task 07 or an equivalent accepted design for sensitive token-bearing
  outbox content.
- Task 02 token helpers.

## Scope

- Use existing `packages/email` templates:
  - `system.forgot_password.v1`
  - `system.password_changed.v1`
- Use `apps/api/src/modules/email/outbox/enqueue.ts` rather than a direct mailer
  call.
- Add auth helper modules as needed, for example:
  - `enqueue-password-reset-email.ts`
  - `enqueue-password-changed-email.ts`
- Build absolute reset URLs from the dashboard origin with path
  `/reset-password/<encoded-token>`.
- Use 0010 recipient-hash and forgot-password collapse behavior before token
  rotation. A collapsed reset request must not supersede the existing reset row.
- Ensure password reset email uses the sensitive outbox path so rendered bodies
  containing raw reset URLs are encrypted or otherwise not persisted plaintext.
- Update existing email URL helpers and preview data so reset links use the path
  parameter shape and password-changed account links use `?account=password` /
  `?account=sessions`, not `/account/*` paths.

## Non-scope

- Creating `apps/api/src/modules/mail/templates/password-reset.ts`.
- Sending reset emails before the 0010 sensitive-outbox dependency is resolved.
- SMTP provider work.

## Implementation Notes

- `system.password_changed.v1` does not contain a raw token and may use the
  normal outbox path unless 0010 marks it sensitive.
- Do not log `resetUrl`, raw token, rendered `html`, rendered `text`, or
  plaintext recipients.
- Unknown-email reset requests enqueue nothing.

## Acceptance Criteria

- Reset email uses `system.forgot_password.v1`.
- Password reset/change success enqueue `system.password_changed.v1`.
- A repeated reset request inside the collapse window does not invalidate the
  already delivered link.
- DB/log inspection shows no plaintext reset URL outside encrypted sensitive
  content.
- Capture transport manual QA can still expose the email to developers through
  the approved capture surface.

## Test Expectations

- Email enqueue tests cover template key, collapse-window behavior, sensitive
  flag or encrypted body behavior, and absence of raw URL in plaintext outbox
  columns.
