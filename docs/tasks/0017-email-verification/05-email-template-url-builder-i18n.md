# 05. Email template, URL builder, and i18n

## Goal

Wire the existing email-verification template contract, correct the
verification URL helper to `/verify-email?token=...`, and add dashboard
i18n keys consumed by later UI tasks.

## Dependencies

- Task 02 (token/config helpers).
- Task 03 (GraphQL contract for copy/error semantics).

## Scope

### Email template payload

Reuse the existing `system.email_verification.v1` template. Do not add a
new template.

The exact payload from `packages/email/src/schemas.ts` is:

- `firstName`
- `verifyUrl`
- `expiresAt`

`firstName` fallback follows existing user/display-name conventions:
profile `firstName` when present; otherwise the first token from the
best available display name; otherwise generic copy such as `"there"`.
It must be non-empty.

Do not add recipient email, raw token, or alternate verification URL
fields to the template payload.

`expiresAt` formatting follows existing email/date conventions in
`@runsheet/email` / `@runsheet/i18n`.

### URL builder

Update `packages/email/src/build-url.ts`:

- `buildEmailVerifyUrl(origin, rawToken)` returns an absolute
  `/verify-email?token=<encoded raw token>` URL.
- It uses the public dashboard/app origin from the same config source as
  other transactional email links.
- It does not produce an auth-prefixed route, a path-segment token
  route, or the legacy `/verify?token=...` shape.

Update email preview data so
`packages/email/src/preview/preview-data.ts` uses the same public route
shape.

### i18n keys

Under `packages/i18n/src/locales/en/account.ts`:

- `account.profile.verified.badgeLabel` — "Verified"
- `account.profile.verified.badgeAriaLabel` — "Email verified"
- `account.profile.verified.notVerifiedLabel` — "Not verified"
- `account.profile.verified.resendButton` — "Send verification email"
- `account.profile.verified.sendingButton` — "Sending..."
- `account.profile.verified.requestSentToast` — "Verification email sent. Check your inbox."
- `account.profile.verified.rateLimitError` — "Please wait a moment before requesting another email."
- `account.profile.verified.requestError` — generic failure copy for
  enqueue or masked internal errors.

Under `packages/i18n/src/locales/en/auth.ts`:

- `auth.verify.loading` — "Verifying..."
- `auth.verify.success.title` — "Email verified"
- `auth.verify.success.body` — "Your email address is now verified."
- `auth.verify.success.continueCta` — "Continue to Runsheet"
- `auth.verify.invalid.title` — "Verification link no longer works"
- `auth.verify.invalid.body` — "This link may have expired or already been used. Open Runsheet and request a new one."
- `auth.verify.invalid.signedInCta` — "Resend verification email"
- `auth.verify.invalid.anonymousCta` — "Sign in"
- `auth.verify.rateLimited.title` — "Try again in a moment"
- `auth.verify.rateLimited.body` — generic copy for the
  verify-submit/IP throttle, without confirming token validity.
- `auth.verify.error.title` — "We couldn't verify your email"
- `auth.verify.error.body` — transient/network failure copy.
- `auth.verify.error.retryCta` — "Try again"

Do not add registration-success verification hint keys.

## Non-scope

- Creating a new template.
- Backend token/resolver implementation.
- Dashboard route or Profile tab UI.

## Implementation Notes

- The email template is already registered as critical and
  token-URL-bearing; preserve the sensitive outbox path.
- Raw verification URLs must not be logged or persisted outside the
  encrypted sensitive outbox body.

## Likely Files / Modules

- `packages/email/src/build-url.ts`
- `packages/email/src/preview/preview-data.ts`
- `packages/email/src/render.test.ts`
- `packages/i18n/src/locales/en/account.ts`
- `packages/i18n/src/locales/en/auth.ts`

## Acceptance Criteria

- `buildEmailVerifyUrl` builds absolute `/verify-email?token=...` URLs.
- Preview data uses `/verify-email?token=preview`.
- The template input shape remains `firstName`, `verifyUrl`,
  `expiresAt`.
- All documented i18n keys exist.
- No registration hint copy is added.

## Test Expectations

- Email package tests cover URL construction and rendering with the
  existing `system.email_verification.v1` template.
- i18n usage has no missing-key warnings after tasks 07 and 08 consume
  the keys.

## Permission / Security Notes

- Do not log raw email, raw token, token hash, or full verification URL.

## Activity Logging Notes

- N/A.

## Handoff Notes

- Task 06 consumes the Profile-tab keys.
- Task 07 consumes the landing-route keys.
