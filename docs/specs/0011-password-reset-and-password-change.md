# Password Reset & Password Change

## Status

shipped

Implementation decisions were resolved against the current repo architecture:
password change lives in the existing account dialog Password tab, reset links
use the existing `/reset-password?token=...` route shape, reset requests store
the requested IP per final implementation scope, and password change always
keeps the current session active while revoking other sessions.

## Audit notes (2026-05-21)

- Final status: `shipped`.
- Evidence: `password_resets` table at
  `apps/api/src/db/schema/password-resets.ts` (migration
  `0001_omniscient_hiroim.sql`) and repo
  `apps/api/src/db/repositories/password-resets.repo.ts`; mutations
  [apps/api/src/modules/auth/mutations/request-password-reset.ts](../../apps/api/src/modules/auth/mutations/request-password-reset.ts),
  `reset-password.ts`, `change-password.ts`, with helpers
  `apps/api/src/modules/auth/helpers/password-reset-token.ts` (+ test)
  and integration test `password-reset.integration.test.ts`;
  rate-limit operations include `RequestPasswordReset`, `ResetPassword`,
  `ChangePassword` in `apps/api/src/core/http/rate-limit.ts`;
  templates `system.forgot_password.v1` and
  `system.password_changed.v1` registered in
  `packages/email/src/registry.ts`; dashboard pages
  `apps/dashboard/src/routes/_auth/forgot-password.tsx` and
  `reset-password.tsx`; account-dialog Password tab + form with
  `password-change-form.test.ts`.
- Remaining gaps: none material.

## Context

The dashboard already ships public `/forgot-password` and `/reset-password`
pages backed by `_auth` route-group files. They currently render unavailable
status panels and have no backend mutation wiring. There is also no
authenticated change-password surface for a signed-in user who knows their
current password.

[docs/dev/auth.md](../dev/auth.md) lists password change and session
invalidation as future work and notes that `repos.authSessions.revokeAllForUser`
already exists but is not exposed through GraphQL. The auth surface today is:

- `register` / `login` set `rs_access` and `rs_refresh` cookies.
- `POST /auth/refresh` rotates the refresh token.
- `logout` / `POST /auth/logout` revoke the current session and clear cookies.
- App-level origin hardening and cookie settings provide the existing CSRF
  baseline; this spec does not weaken those controls.

This spec replaces the unavailable reset pages with real flows and fills the
Password tab in the global account dialog introduced by
[0009-user-account-and-profile.md](0009-user-account-and-profile.md). It
depends on [0010-transactional-email-infrastructure.md](0010-transactional-email-infrastructure.md)
for durable email delivery and on
[0012-session-management.md](0012-session-management.md) for non-current
session revocation semantics.

Affected personas: every authenticated user for password change and every
registered password-identity account for password reset.

## Goals

- Replace `/forgot-password` with an enumeration-safe request-password-reset
  flow that emails a one-time reset link to matching password-identity accounts.
- Replace `/reset-password?token=<token>` with a real reset flow that sets a new
  password and revokes all existing sessions.
- Add authenticated password change inside the existing account dialog Password
  tab opened with `?account=password`.
- Define reset token storage, hashing, expiry, single-use, replay protection,
  and superseding behavior.
- Define conservative session revocation for reset and change.
- Align email delivery with 0010's `packages/email`, `email_outbox`, and
  `enqueueEmail` architecture.
- Harden auth rate limiting for named and anonymous GraphQL auth mutations.
- Define i18n, tests, rollout, and manual preview checks.

## Non-Goals / Out of Scope

- Email-address change; tracked in 0009.
- Two-factor authentication.
- OAuth / social-login passwordless recovery.
- Per-workspace password rules, breach checks, forced rotation, or account
  lockout. MVP uses one global new-password rule.
- Captcha and bot mitigation beyond rate limiting and enumeration-safe
  responses.
- A `/account/security` route or any new `/account/*` route.
- Current-device logout from the password-change form. Users can sign out of
  the current device through logout/session-management surfaces.

## Product Docs Consulted

- [docs/README.md](../README.md)
- [docs/product/mvp.md](../product/mvp.md) §Authentication
- [docs/product/core-flows.md](../product/core-flows.md) §Flow 1
- [docs/product/glossary.md](../product/glossary.md) — user

## Domain Docs Consulted

- [docs/domains/users-roles-and-permissions.md](../domains/users-roles-and-permissions.md)
- [docs/domains/activity.md](../domains/activity.md) §Workspace Boundary
- [docs/dev/auth.md](../dev/auth.md)
- [docs/dev/operating-manual.md](../dev/operating-manual.md)
- [docs/ai/CONVENTIONS.md](../ai/CONVENTIONS.md)

## Decisions Applied

- **Account surface.** Password change replaces the Password placeholder tab in
  the global account dialog opened with `?account=password`. No `/account` route
  is introduced by this spec.
- **Email security dependency.** Password reset email must not persist raw reset
  URLs or raw tokens in plaintext database columns. Reset emails use the
  existing outbox with encrypted sensitive body content so token-bearing URLs are
  not stored plaintext.
- **Email templates.** Reset requests consume `system.forgot_password.v1`;
  successful reset/change flows enqueue `system.password_changed.v1`.
- **Reset token model.** The raw reset token is 18 random bytes encoded
  as exactly 24 base64url characters. The stored hash is
  `base64url(HMAC_SHA256(key = TOKEN_SECRET, message = rawToken)).slice(0, 24)`.
  `password_resets.token_hash` is `varchar(24)` and tests assert the raw and
  stored token lengths.
- **30-minute TTL.** `expires_at = created_at + PASSWORD_RESET_TTL_MINUTES`,
  where `PASSWORD_RESET_TTL_MINUTES` is a code constant,
  defaulting to 30 minutes.
- **One active reset per user.** The DB enforces one unused, unsuperseded reset
  row per user. Requesting a new reset locks the password identity/user row,
  supersedes all previous unused and unsuperseded rows, including expired rows,
  and inserts the new row in the same transaction.
- **Reset requests rotate the active token.** A known-account reset request
  supersedes previous unused and unsuperseded reset rows and enqueues a new
  reset email. The API response remains enumeration-safe.
- **Single-use and replay safety.** Reset consumes the token with one
  conditional update inside the password-update transaction. Two concurrent
  submissions of the same token cannot both update the password.
- **Email enumeration defense.** `requestPasswordReset` always returns
  `{ success: true }`. Unknown accounts do not enqueue mail. Known-account
  enqueue/render failure rolls back the reset row, logs/alerts without secrets,
  and still returns the same generic success shape.
- **Session invalidation on reset.** Successful `resetPassword` revokes every
  active session for the user, including any current browser session, clears auth
  cookies defensively, and does not auto-login the user.
- **Session invalidation on change.** `changePassword` always keeps the current
  session alive. `signOutOtherSessions` is accepted for UI compatibility and
  represents "Sign out of other devices"; whether omitted, true, or false, the
  backend revokes every non-current active session after a successful password
  change.
- **Rate limiting.** The existing Fastify rate-limit integration protects
  `Login`, `Register`, `RequestPasswordReset`, `ResetPassword`, `ChangePassword`,
  and refresh. GraphQL auth mutations are limited even when `operationName` is
  absent.
- **Activity logging.** Password reset and change are user-scoped events. They
  do not write workspace `activity_log` rows in MVP. Structured logs may record
  redacted event metadata only.
- **i18n namespaces.** Public reset-page copy stays under existing
  `auth.forgotPassword` and `auth.resetPassword`; account-dialog password copy
  lives under `account.password.*`; email copy stays under `email.*`.

## Data Model Changes

### New: `password_resets`

| Column | Type | Null | Notes |
| --- | --- | --- | --- |
| `id` | uuid | NO | Primary key, `defaultRandom()`. |
| `user_id` | uuid | NO | FK `users.id` ON DELETE CASCADE. |
| `token_hash` | varchar(24) | NO | Truncated HMAC hash; raw token is never stored. |
| `requested_ip` | text | YES | IP observed for the reset request; never includes tokens or reset URLs. |
| `expires_at` | timestamptz | NO | `created_at + PASSWORD_RESET_TTL_MINUTES` code constant. |
| `used_at` | timestamptz | YES | Set on successful reset. |
| `superseded_at` | timestamptz | YES | Set when a newer reset is requested. |
| `created_at` | timestamptz | NO | `now()`. |

`requested_ip` is included because the final implementation scope requested it.
It must not be used to infer account existence in API responses.

**Indexes and constraints:**

- `password_resets_token_hash_idx` unique on `(token_hash)`.
- `password_resets_user_active_idx` unique partial on `(user_id)` where
  `used_at IS NULL AND superseded_at IS NULL`.
- CHECK `used_at IS NULL OR superseded_at IS NULL`.

### No changes to other tables

- `users` is unchanged.
- `auth_identities.password_hash` is mutated by `resetPassword` and
  `changePassword`.
- `auth_sessions` revocation uses existing `revokeAllForUser` and the 0012
  `revokeAllForUserExceptSession({ userId, sessionId, now })` helper.

## API or Handler Changes

### GraphQL SDL

```graphql
input RequestPasswordResetInput {
  email: String!
}

input ResetPasswordInput {
  token: String!
  newPassword: String!
}

input ChangePasswordInput {
  currentPassword: String!
  newPassword: String!
  signOutOtherSessions: Boolean
}

extend type Mutation {
  requestPasswordReset(input: RequestPasswordResetInput!): SuccessResponse!
  resetPassword(input: ResetPasswordInput!): SuccessResponse!
  changePassword(input: ChangePasswordInput!): SuccessResponse!
}
```

`SuccessResponse` is the existing `{ success: Boolean! }` type. After SDL or
dashboard GraphQL document edits, run `pnpm codegen`.

### `requestPasswordReset`

1. Validate and normalize email.
2. Look up the password identity by normalized email.
3. Perform comparable/minimum-latency work for known and unknown accounts.
4. If no identity exists, log only recipient hash metadata and return
   `{ success: true }`.
5. If identity exists, inside one transaction:
   - lock the user/password-identity row,
   - supersede all unused and unsuperseded reset rows for that user,
   - generate raw token and 24-character hash,
   - insert the new reset row,
   - enqueue `system.forgot_password.v1` through 0010's sensitive outbox path.
6. If enqueue/render fails, roll back the transaction, alert/log without tokens,
   URLs, email bodies, or plaintext recipients, and still return
   `{ success: true }`.

### `resetPassword`

1. Validate input.
2. Validate the new password strength before consuming the token.
3. Hash the supplied token.
4. Inside one transaction:
   - atomically mark the reset row used with
     `token_hash = ? AND used_at IS NULL AND superseded_at IS NULL AND expires_at > now`,
     returning the row,
   - if no row returns, reject with `INVALID_INPUT` and the generic reset-link
     message,
   - fetch the user's password identity,
   - if the identity is missing, throw `INVALID_INPUT` and roll back,
   - verify the new password is not identical to the existing password hash; if
     identical, throw `INVALID_INPUT` and roll back,
   - update the user's password identity,
   - revoke all sessions for the user,
   - enqueue `system.password_changed.v1`.
5. Clear auth cookies defensively and return `{ success: true }`. The dashboard
   sends the user to `/login`.

Missing, malformed, expired, used, superseded, and identity-missing tokens all
return `INVALID_INPUT` with the same public reset-link message. Weak or
identical new passwords return `INVALID_INPUT` as field-level password errors.
Because all reset writes run in one transaction, failures after token consume
roll back `used_at`.

### `changePassword`

1. `requireAuth(ctx)`.
2. Validate input.
3. Look up the caller's password identity. If missing, reject with
   `INVALID_INPUT` mapped to "This account does not have a password sign-in
   method."
4. Verify current password. Wrong current password returns `INVALID_CREDENTIALS`.
5. Validate the new password and require it to differ from the current password.
6. Inside one transaction:
   - update `auth_identities.password_hash`,
   - enqueue `system.password_changed.v1`,
   - call
     `repos.authSessions.revokeAllForUserExceptSession({ userId, sessionId, now })`.
7. Return `{ success: true }`. Do not clear current-session cookies.

## Email Integration

0011 does not add `apps/api/src/modules/mail/templates/password-reset.ts` and
does not call `appContext.mail.send` directly. It consumes 0010 through
`packages/email` and `apps/api/src/modules/email/outbox/enqueue.ts`.

- Password reset request uses `system.forgot_password.v1` with a full dashboard
  URL whose path is `/reset-password?token=<encoded-token>`.
- Password reset/change success uses `system.password_changed.v1`.
- Reset email enqueue requires the 0010 sensitive outbox amendment so raw token
  URLs are not persisted plaintext.
- Repeated known-account requests rotate the reset token by superseding previous
  active rows and enqueueing a new reset email.
- Helpers may live under `apps/api/src/modules/auth/helpers/`, but they enqueue
  outbox rows rather than sending email synchronously.
- Existing email URL helpers and preview data must use the
  `/reset-password?token=<encoded-token>` reset-link shape and
  password-changed links must target account dialog search params such as
  `?account=password` or `?account=sessions`, not `/account/*` routes.

## Permissions

Backend authorization is mandatory.

| Action | Permission key | Scope | Notes |
| --- | --- | --- | --- |
| `requestPasswordReset` | none | global | unauthenticated; rate-limited; never reveals account existence |
| `resetPassword` | none | global | unauthenticated; valid reset token authorizes password update |
| `changePassword` | authenticated session | global | current password and password identity required |

No workspace or event permission catalog entries are added. Workspace last-owner
rules are unaffected because password changes do not modify workspace
memberships.

## Activity Log And Logging

No workspace `activity_log` rows are written.

Structured logs may record:

- `auth.password_reset_requested`
- `auth.password_reset_no_account`
- `auth.password_reset_completed`
- `auth.password_reset_failed`
- `auth.password_changed`
- `auth.password_change_failed`

Log metadata must use hashes and coarse reasons only. Do not log raw tokens,
token hashes, reset URLs, current passwords, new passwords, email bodies,
GraphQL variables, or plaintext recipient addresses. Redaction must cover
`token`, `tokenHash`, `passwordResetToken`, `resetUrl`, `currentPassword`,
`newPassword`, and nested variants.

## Token/Code Handling

Per [docs/ai/CONVENTIONS.md §Token and Code Conventions](../ai/CONVENTIONS.md):

- Raw reset token: generated server-side with `randomBytes(18)` and encoded as
  exactly 24 base64url characters.
- Stored hash: HMAC-SHA256 keyed by `TOKEN_SECRET`, base64url
  encoded and truncated to 24 characters. In helper signatures and tests, write
  this unambiguously as `HMAC_SHA256(key = secret, message = rawToken)`.
- Helpers live under
  `apps/api/src/modules/auth/helpers/password-reset-token.ts`.
- The raw token reaches the user only inside the one-time email URL.
- `TOKEN_SECRET` has one active value in MVP; rotation
  invalidates outstanding reset links.

## Validation And Error Contract

`requestPasswordResetInputSchema`:

- `email`: valid email format, lowercase-normalized.

`resetPasswordInputSchema`:

- `token`: non-empty string, length 16-128.
- `newPassword`: passes the new-password strength check.

`changePasswordInputSchema`:

- `currentPassword`: non-empty string.
- `newPassword`: passes the new-password strength check and must differ from
  `currentPassword`.
- `signOutOtherSessions`: optional boolean accepted from the dashboard; the
  backend always revokes non-current sessions and keeps the current session.

New-password strength:

- Length 8-128 characters.
- At least one letter and at least one digit.
- Symbols are allowed but not required.
- Backend is authoritative; dashboard mirrors the rule for faster feedback.
- If legacy login passwords may not meet the new rule, split this into
  `newPasswordSchema` rather than tightening login acceptance.

API errors use shared uppercase `ErrorCode` values only:

| Case | API code | UI mapping |
| --- | --- | --- |
| invalid reset link | `INVALID_INPUT` | invalid or expired reset link |
| weak or identical new password | `INVALID_INPUT` | new password field error |
| wrong current password | `INVALID_CREDENTIALS` | current password field error |
| no password identity | `INVALID_INPUT` | no password sign-in method |
| unauthenticated change | `UNAUTHENTICATED` | sign-in required |
| rate limited | `RATE_LIMITED` | try again later |

Lowercase values are i18n keys or helper identifiers only, never API
`extensions.code` values.

## State Transitions

`password_resets`:

- created with `expires_at = created_at + TTL`.
- `used_at` set on successful reset; final.
- `superseded_at` set when a newer reset is requested; final.
- expired rows remain unused/unsuperseded until a newer request supersedes them.

`auth_sessions`:

- `resetPassword` revokes every session for the user.
- `changePassword` always revokes non-current sessions and keeps the current
  session alive.

## UI Notes

### Public routes

- `/forgot-password` replaces the current unavailable panel.
- `/reset-password?token=<token>` replaces the current unavailable panel and
  reads the token from the search parameter.
- `/login` receives the reset-success redirect.

The `_auth` path segment is an internal route group, not part of public URLs.

### Account dialog

- The Change password form lives in the account dialog Password tab opened with
  `?account=password`.
- No `/account/security` or nested account route is added.
- 0012 may later fill the Sessions tab; this spec does not add a sessions UI.

### Forgot password page

- Email input and submit button.
- Success panel copy: "If an account exists for {email}, we sent a reset link.
  Check your inbox."
- The panel resets the form and prevents same-page resubmission for about 60s.
- `RATE_LIMITED` renders inline beneath the submit area; unexpected errors use
  a destructive toast.

### Reset password page

- Missing token state: "This reset link is missing a token. Request a new link."
- Form: new password and confirm new password.
- Success: redirect to `/login` with "Password updated. Sign in to continue."
- Invalid, expired, used, and superseded links show the same generic error.

### Account Password tab

- Fields: Current password, New password, Confirm new password.
- Checkbox label: "Sign out of other devices"; checked by default.
- On success:
  - success toast "Password updated. Other devices were signed out."
  - user stays signed in on the current device.
  - other sessions are revoked whether the checkbox was checked, unchecked, or
    omitted by the client.
- Wrong current password shows an inline field error.

### Accessibility and mobile

- Forms stack vertically on mobile.
- Inputs have labels and helper/error associations.
- Password fields use `type="password"` with an optional show/hide affordance.
- Error messages use `role="alert"`; success panels use `role="status"`.
- Confirmation panels move focus to their heading.

## Rate Limiting

Reuse the existing `@fastify/rate-limit` integration in the API.

- Auth GraphQL bucket covers `Login`, `Register`, `RequestPasswordReset`,
  `ResetPassword`, and `ChangePassword`.
- Refresh bucket covers `POST /auth/refresh`.
- Auth rate-limit constants remain `AUTH_RATE_LIMIT_PER_MINUTE = 10` and
  `AUTH_REFRESH_RATE_LIMIT_PER_MINUTE = 30`.
- The limiter must not rely only on `operationName`; anonymous GraphQL documents
  containing these mutation fields are also limited or rejected.
- 429 responses map to `RATE_LIMITED`. Logs must not include GraphQL variables.

## Test Plan

### Backend integration

- `requestPasswordReset` returns the same success shape for known and unknown
  emails.
- Known reset requests create one reset row, supersede prior active rows, and
  enqueue `system.forgot_password.v1` through the sensitive outbox path.
- Unknown reset requests enqueue no email and expose no account-existence signal.
- Enqueue/render failure rolls back the reset row and still returns generic
  success.
- Concurrent reset requests leave one active unused/unsuperseded row.
- A repeated known-account reset request supersedes the previous active row and
  leaves exactly one unused/unsuperseded reset row.
- `resetPassword` with a valid token updates the password, marks the row used,
  clears cookies defensively, and revokes all sessions.
- Missing, malformed, expired, used, superseded, and identity-missing reset
  tokens all return `INVALID_INPUT` with no distinguishing public error.
- `expires_at == now` is treated as expired.
- Two concurrent reset submissions cannot both succeed.
- Weak or identical new password rejects with no durable token consumption.
- `changePassword` requires auth, a password identity, correct current password,
  and valid/different new password.
- `changePassword` revokes non-current sessions and keeps the current session
  active whether `signOutOtherSessions` is omitted, true, or false.
- Rate limiting returns HTTP 429 and GraphQL `RATE_LIMITED` for named and
  anonymous auth mutation documents.

### Backend unit

- Token helper generates 24-character raw tokens and 24-character hashes.
- Different secrets produce different hashes.
- New-password schema accepts/rejects documented cases.
- Redaction covers token, reset URL, current password, new password, email
  bodies, and nested variants.
- Operation logger records operation metadata only, never variables.

### Dashboard pure-helper unit

- Forgot-password form validation, submit loading, resend cooldown, and generic
  confirmation.
- Reset form missing-token state, confirm mismatch, weak password, success state,
  and error mapping.
- Change-password form state, default checked checkbox, current/new/confirm
  validation, and error mapping.

### Manual preview checklist

- `/forgot-password` known and unknown emails show identical success.
- Capture provider shows one reset email for known accounts only.
- Reset link uses `/reset-password?token=<encoded-token>`.
- Expired, used, superseded, malformed, and missing-token links show the same
  invalid-link state.
- Successful reset signs out every existing session and requires login.
- Account dialog opens with `?account=password` on desktop and mobile.
- Change password signs out other devices but keeps current session, regardless
  of whether the checkbox is checked or unchecked.
- Wrong current password shows an inline error.
- Logs, DB rows, and operation logs contain no raw token, reset URL, password,
  plaintext email body, token hash, or GraphQL variables.

## Acceptance Criteria

1. The spec/task docs no longer require `/account/security`,
   `useStubbedPasswordReset`, API-local mail templates, lowercase API error
   codes, or current-session logout for password change.
2. Reset email sending uses encrypted sensitive outbox content before any
   token-bearing email body is persisted.
3. `password_resets` exists with the documented columns, indexes, and CHECK
   constraint.
4. Reset tokens are server-generated, hashed at rest, short-lived,
   single-use, replay-safe, and superseded on new requests.
5. `requestPasswordReset` never reveals account existence and is rate-limited.
6. `resetPassword` atomically consumes the token, updates the password, revokes
   all sessions, and does not auto-login.
7. `changePassword` re-checks the current password, revokes non-current
   sessions, and keeps the current session active.
8. Raw reset tokens, reset URLs, token hashes, passwords, GraphQL variables, and
   sensitive email bodies are never logged or persisted plaintext.
9. Dashboard forms use real GraphQL mutations, existing i18n namespaces, and the
   account dialog Password tab.
10. Backend and dashboard tests cover the matrix above.

## Open Questions

- Whether to add previous-secret verification for reset-token secret rotation.
  Default: no; rotation invalidates outstanding reset links.
- Per-account lockout and captcha remain future enhancements.

## Rollout/Migration Notes

- **Migration.** Add `password_resets` via `pnpm db:generate`. The table is
  empty at deploy time, so no backfill is needed.
- **Config/constants.** Use `TOKEN_SECRET` from
  `apps/api/src/app/config.ts` and `PASSWORD_RESET_TTL_MINUTES` from the auth constants module. Rate-limit
  vars already exist and should be reused.
- **Email dependency.** Reset email sending requires encrypted sensitive outbox
  body content in the deployed API.
- **Session dependency.** Consume or add
  `repos.authSessions.revokeAllForUserExceptSession({ userId, sessionId, now })`
  with 0012-compatible semantics.
- **Docs.** Update `docs/dev/auth.md` after implementation ships.
- **Verification.** Run `pnpm db:generate`, `pnpm codegen`, backend tests,
  dashboard tests, `pnpm codegen:check`, `pnpm db:check`, `pnpm typecheck`, and
  `pnpm lint` during feature implementation.

Before event dashboards? **Yes.** Password recovery remains a baseline
production requirement; event dashboards should not advance before a user who
forgets their password can recover access safely.
