# 08. Tests and manual QA

## Goal

Add focused backend, helper, dashboard, log-safety, and manual QA
coverage for the complete 0017 behavior.

## Dependencies

- Tasks 01-07.

## Scope

### Backend integration tests

Under `apps/api/src/modules/auth/`:

`requestEmailVerification`:

- Happy path: new row inserted, prior active rows superseded, and outbox
  row enqueued.
- Already verified no-op: no row inserted, no email enqueued,
  `{ success: true }`.
- Per-user hourly resend limit returns `RATE_LIMITED`.
- Per-IP hourly resend limit returns `RATE_LIMITED`.
- Enqueue/render/encrypt failure rolls back token creation and
  superseding changes; no active token remains without a matching
  successfully enqueued outbox row.
- Resend invalidates the previous link: first link fails after resend,
  second link succeeds once, re-clicking second link fails as consumed.
- Concurrent `requestEmailVerification` submissions leave exactly one
  active row and no active token without a matching successfully enqueued
  outbox row.
- Token-hash unique collision retry succeeds; exhausted retry budget
  fails internally without logging token/hash/URL.

`verifyEmail`:

- Valid anonymous verify sets `users.email_verified_at`, consumes token,
  returns `{ success: true, user: null }`.
- Valid signed-in matching user returns refreshed `user`.
- Valid signed-in different user verifies the token user and returns
  `user: null`.
- Already verified current email consumes token, returns success, and
  leaves `email_verified_at` unchanged.
- Missing/malformed token shape, invalid token, expired token, consumed
  token, superseded token, email-mismatch token, nonexistent token, and
  replayed token all return the same generic `INVALID_INPUT` behavior.
- Concurrent consume has one winner.
- Verify-token-submit/IP throttle returns `RATE_LIMITED` and does not
  share resend counters.
- No `activity_log` rows are written.

`register` auto-send hook:

- New registration commits user/session and enqueues
  `system.email_verification.v1` with `/verify-email?token=...`.
- Mocked outbox failure leaves registration successful and no active
  verification token without a successfully enqueued outbox row.

### Backend helper/unit tests

- Raw token generation returns exactly 24 base64url characters.
- Format helper accepts only `^[A-Za-z0-9_-]{24}$`.
- Hash helper returns 24 characters.
- Hash helper is deterministic for raw token + secret.
- Different secrets produce different hashes.
- Collision retry path is covered.
- `buildEmailVerifyUrl` builds an absolute
  `/verify-email?token=...` URL from the public dashboard/app origin.
- Email match helper uses normalized current email vs
  `email_at_request_time`.
- Auth GraphQL rate-limit detector covers `RequestEmailVerification`
  operation name and `requestEmailVerification` field name in anonymous
  documents.
- Log-safety assertions confirm logs do not contain raw email, raw
  token, token hash, full verification URL, GraphQL variables, rendered
  email body, or plaintext recipient address when the repo harness can
  capture logs.

### Dashboard tests

Under `apps/dashboard/src/modules/account/lib/` and
`apps/dashboard/src/modules/auth/lib/`:

- Profile badge predicate from `emailVerifiedAt`.
- Resend CTA enabled/disabled/pending state.
- Resend error mapping for `RATE_LIMITED` and generic/masked failures.
- Landing route query parsing: missing token invalid state without
  mutation; present token calls `verifyEmail`.
- Landing route states: loading, success with `user`, success with
  `user: null`, invalid-link `INVALID_INPUT`, `RATE_LIMITED`,
  transient/network retry.
- Signed-in and anonymous CTA destinations:
  - success signed-in → `/workspaces`;
  - success anonymous → `/login`;
  - invalid signed-in → `/workspaces?account=profile`;
  - invalid anonymous → `/login`.
- Nullable user behavior does not infer account data.

### Manual QA checklist

- Register new account → verification email arrives → link verifies →
  success route renders → Profile badge appears.
- Registration success flow does not show a verification hint/banner.
- Profile refresh keeps the badge.
- Resend verification → second email arrives → first link renders
  invalid-link state → second link succeeds exactly once.
- Re-click second link → invalid-link state.
- Rate-limited resend → friendly inline error.
- Missing token landing → invalid-link state and no mutation call.
- Invalid / malformed / expired / consumed / superseded /
  email-mismatch / nonexistent token landing → same friendly invalid-link
  state and CTA.
- Anonymous verify route succeeds without sign-in and continues to
  `/login`.
- Signed-in same-user verify succeeds and refreshes the current user/badge.
- Signed-in different-user verify succeeds with no account-data leak and
  no refreshed user.
- Already verified user requesting verification returns success no-op and
  does not enqueue email.
- Mobile: Profile badge collapses to an accessible dot/icon and
  unverified hint/button stack under the email field.

## Non-scope

- Adding new product behavior.
- Cleanup/retention job.

## Implementation Notes

- Prefer pure helper tests for dashboard state mapping unless the repo's
  dashboard convention requires component rendering tests.
- Mock the outbox at the `enqueueEmail` helper boundary rather than the
  provider SDK; 0010 owns provider behavior.

## Likely Files / Modules

- `apps/api/src/modules/auth/**/*.integration.test.ts`
- `apps/api/src/modules/auth/helpers/*email-verification*.test.ts`
- `apps/api/src/app/rate-limit.test.ts`
- `packages/email/src/render.test.ts`
- `apps/dashboard/src/modules/account/lib/*.test.ts`
- `apps/dashboard/src/modules/auth/lib/*.test.ts`

## Acceptance Criteria

- Backend integration tests cover request, verify, registration, resend,
  concurrency, rate-limit, and no-activity behavior.
- Helper/unit tests cover token generation/hash/format, collision retry,
  URL helper, and rate-limit detection.
- Dashboard tests cover Profile and landing-route states.
- Manual QA checklist is recorded in the implementing PR.

## Test Expectations

- This task is the verification task.

## Permission / Security Notes

- Tests assert no profile data leaks to anonymous or mismatched signed-in
  callers.
- Tests assert raw secrets and token-bearing URLs are not logged where
  harness support exists.

## Activity Logging Notes

- Tests assert no workspace `activity_log` rows are written.

## Handoff Notes

- 0018 Google OAuth can use the verified flag for safe auto-linking
  decisions once 0017 is live.
- 0023 Account email change owns any future mutation of `users.email`
  and must preserve the invariant that `email_verified_at` verifies the
  current email address.
