# 04. Backend `register` auto-send hook

## Goal

Extend the existing `register` mutation to enqueue a verification email
after registration commits. Failure to enqueue does NOT roll back
registration and must not leave an active token without a matching
successfully enqueued outbox row.

## Dependencies

- Task 03 (the request flow + token helper that the hook calls).

## Scope

In `apps/api/src/modules/auth/mutations/register.ts`:

Keep the existing user/password-identity/session transaction focused on
registration. After it commits and before returning, call a helper that
runs token creation + outbox enqueue in its own transaction. Thread the
created user id plus the already-normalized registration email and
profile names out of the existing transaction so the post-commit helper
does not need to re-read them.

Return the created user's `id`, `email`, `firstName`, and `lastName`
from the registration transaction. Catch failures outside the second
transaction, classify the failure, log only safe metadata, and still
return `{ success: true }`.

The helper supersedes existing active rows, generates a token with
bounded collision retry, inserts the row, and enqueues
`system.email_verification.v1` in the same transaction. If any step
throws, that second transaction rolls back; registration still succeeds
and no active verification token remains.

## Non-scope

- Independent `requestEmailVerification` calls (task 03 owns).
- Dashboard verification-specific registration success hint (out of
  scope; not added in MVP).

## Implementation Notes

- The post-registration enqueue is best-effort to keep registration
  robust against email-provider or template failures.
- This hook does not call `requestEmailVerification`; it should share
  the lower-level token+outbox helper so registration is not charged
  against the manual resend bucket.
- Classify enqueue failures before logging. Do not log the raw error
  object unless the repo's logger redacts nested email bodies,
  recipients, URLs, tokens, hashes, and GraphQL variables by
  construction. The structured log captures only safe reason/category
  metadata for monitoring.
- Invalid verification env/config fails at boot; do not treat bad TTL or
  limit config as a runtime invalid-token path.

## Likely Files / Modules

- `apps/api/src/modules/auth/mutations/register.ts`
- `apps/api/src/modules/auth/helpers/security-email.ts` or focused
  verification-email helper

## Acceptance Criteria

- New registrations enqueue a verification email when the second
  transaction succeeds.
- Email URL points to `/verify-email?token=<raw>`.
- Enqueue failure does not roll back registration and leaves no active
  verification token without a successfully enqueued outbox row.
- Structured log captures failures with safe metadata only.

## Test Expectations

- Backend test in task 08: register → outbox row exists with
  correct template + URL.
- Register + outbox-failure scenario: registration still succeeds and
  `email_verifications` has no active row for that user.

## Permission / Security Notes

- The raw token is shown once in the email URL.
- Token is single-use; consuming it sets `users.email_verified_at` only
  when the existing value is null.
- Do not log raw token, token hash, raw URL, or plaintext recipient.

## Activity Logging Notes

- N/A (no new activity rows).

## Handoff Notes

- Task 06 intentionally does not add a verification-specific register
  success hint.
