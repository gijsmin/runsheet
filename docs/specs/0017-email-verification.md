# Email Verification

## Status

shipped

The originally approved implementation has landed on `main`. The task
plan at
[docs/tasks/0017-email-verification/](../tasks/0017-email-verification/)
is now an implementation record. Use the current codebase as the
source of truth when this document conflicts with implementation.

## Audit notes (2026-05-21)

- Final status: `shipped`.
- Evidence:
  - Migration `apps/api/src/db/migrations/0005_sleepy_carmella_unuscione.sql`
    creates the `email_verifications` table and adds
    `users.email_verified_at`.
  - Mutations
    [apps/api/src/modules/auth/mutations/request-email-verification.ts](../../apps/api/src/modules/auth/mutations/request-email-verification.ts)
    and `verify-email.ts`; helpers under
    `apps/api/src/modules/auth/helpers/email-verification*.ts` with
    unit tests; integration test
    `apps/api/src/modules/auth/email-verification.integration.test.ts`.
  - Register auto-send hook in
    `apps/api/src/modules/auth/mutations/register.ts`.
  - Public dashboard route
    [apps/dashboard/src/routes/_auth/verify-email.tsx](../../apps/dashboard/src/routes/_auth/verify-email.tsx)
    with landing-state helper and tests at
    `apps/dashboard/src/modules/auth/lib/verify-email-landing-state.ts`.
  - Profile-tab Verified badge wiring at
    `apps/dashboard/src/modules/account/components/email-field.tsx`
    and helper `…/lib/email-verification-profile.ts` with tests.
  - Template `system.email_verification.v1` registered in
    `packages/email/src/registry.ts`.
- Remaining gaps: none material.

## Context

Account registration creates `users` rows whose email address is never
verified server-side. The user receives a `system.email_verification.v1`
template through the 0010 outbox only when a flow requires it (e.g. a
future email-change flow), but no general verification flow is exposed
today. There is no `users.email_verified_at` column, no verification
landing route, and no UI badge in the account dialog.

[0009-user-account-and-profile.md](0009-user-account-and-profile.md)
§Non-Goals explicitly defers email verification to this spec:

> **Email-verification status / "Verified" badge.** Deferred to
> 0017-email-verification.md. 0009 renders no badge and no
> verification-related copy.

The Profile-tab design at
[docs/designs/account/](../designs/account/) shows a green "Verified"
badge next to the email field; the shipped UI does not render it.

This spec introduces the smallest end-to-end verification flow that:

- proves ownership of the email address on the user record
- persists verification state so downstream flows can trust it
- renders the existing design's "Verified" badge in the Profile tab
- reuses the existing `system.email_verification.v1` template through
  the existing 0010 outbox
- gates **sign-in** on a verified email (owner decision, 2026-06-17);
  invitation acceptance and destructive actions remain ungated

Email verification **supports safe automatic account-linking decisions**
in
[0018-google-oauth-social-sign-in.md](0018-google-oauth-social-sign-in.md)
and a **hard prerequisite for**
[0023-account-email-change.md](0023-account-email-change.md), which
reuses this spec's token mechanism.

Affected personas: every authenticated user with a password identity.
External partner contacts have no Runsheet account and never reach
this surface.

## Goals

- Add a nullable `users.email_verified_at` column persisting the
  timestamp at which the user's current email was confirmed.
- Add a `requestEmailVerification` mutation that enqueues a verification
  email through the existing 0010 outbox and is rate-limited.
- Add a `verifyEmail(token)` mutation that consumes a valid token and
  sets `users.email_verified_at` for the token's user when it is null,
  without leaking account data to anonymous callers.
- Add a verification landing route at `/verify-email?token=...`
  that consumes the token and surfaces success/failure states.
- Render the green "Verified" badge in the account dialog Profile tab
  when `users.email_verified_at IS NOT NULL`; render a "Send
  verification email" affordance when null.
- Auto-send a verification email after registration without blocking the
  registration flow or leaving an active token without a matching
  successfully enqueued outbox row.
- Reuse the existing `system.email_verification.v1` template; add no new
  template.
- Localize new copy under `account.profile.verified.*` and `auth.verify.*`.

## Non-Goals / Out of Scope

- **Sign-in gating (now required, owner decision 2026-06-17).** A verified
  email **is** required to sign in: `login` rejects unverified password
  accounts with `EMAIL_NOT_VERIFIED` and issues no session, and the dashboard
  `_app` route guard bounces an authenticated-but-unverified viewer to
  `/verify-email-required`, which resends through `requestEmailVerification`.
  A verified Google email (0018) initializes `email_verified_at`, so OAuth
  users are never bounced. No dashboard-wide warning banner or per-action
  gating is added beyond the sign-in gate.
- **Invitation-accept gating.** Invitation acceptance already proves
  email control via the invitation link; verification is not required
  to accept. The resulting session still respects the sign-in gate above —
  OAuth invitation-accept requires a verified Google email, and the
  GraphQL acceptance mutation runs against an already-authenticated session.
- **Destructive-action gating.** Destructive flows (delete workspace,
  transfer ownership, deactivate) have their own confirmation flows;
  this spec does not add verification to any of them.
- **Phone verification.**
- **Multiple email addresses per user.**
- **Workspace-level "require verified email for invited members"
  setting.**
- **Backfill of existing users.** Existing users start with
  `email_verified_at = NULL`; the Profile tab resend affordance is the
  only persistent in-app nudge. Registration may keep its normal
  post-signup routing/copy, but this spec adds no separate registration
  success hint or dashboard banner.
- **A new activity row in `activity_log`.** Email verification is a
  user-scoped concern; `activity_log` is workspace-scoped. Verification
  events are recorded via structured logs only, matching
  [0012-session-management.md](0012-session-management.md)'s session-
  event pattern.
- **Email-change flow.** Owned by
  [0023-account-email-change.md](0023-account-email-change.md).

## Product Docs Consulted

- [docs/README.md](../README.md)
- [docs/product/mvp.md](../product/mvp.md) §Authentication
- [docs/product/core-flows.md](../product/core-flows.md) §Flow 1
- [docs/designs/account/](../designs/account/) — Profile tab "Verified"
  badge
- [docs/designs/auth/](../designs/auth/) — auth-card route conventions
  for public, centered auth surfaces
- [docs/designs/emails/email-verification.png](../designs/emails/email-verification.png)
  and
  [docs/designs/emails/email-verification.mobile.png](../designs/emails/email-verification.mobile.png)
  — existing verification email design

## Domain Docs Consulted

- [docs/domains/users-roles-and-permissions.md](../domains/users-roles-and-permissions.md)
  §User Record, §Open Questions
- [docs/domains/activity.md](../domains/activity.md) §Workspace Boundary
- [docs/ai/CONVENTIONS.md](../ai/CONVENTIONS.md) §Token Conventions
- [docs/dev/operating-manual.md](../dev/operating-manual.md) §4, §9
- [docs/dev/auth.md](../dev/auth.md)

## Resolved MVP Decisions

- **Single nullable timestamp column on `users`.** The lifecycle state
  is the timestamp itself; no `email_verification_status` enum is
  introduced. `NULL` means "not verified". The timestamp verifies the
  current value of `users.email`, not the user's identity in general.
  Any future flow that mutates `users.email` must either clear this
  column immediately or set it only after confirming the new address;
  0023 owns that behavior.
- **Verification email reuses `system.email_verification.v1`.** No new
  email template; no new outbox plumbing. The template payload is
  `firstName`, `verifyUrl`, and `expiresAt`.
- **Token mechanism mirrors password-reset.** Raw token is 18 random
  bytes encoded as exactly 24 base64url characters. The stored hash is
  a 24-character truncated HMAC-SHA256
  using the shared `TOKEN_SECRET`. The raw value
  is shown once in the email URL and never persisted in plaintext.
- **No active token without outbox enqueue.** No active verification
  token may exist unless the matching verification email outbox row was
  successfully enqueued.
  Explicit resend requests create the token and outbox row in one
  transaction; enqueue/render/insert failure rolls both back.
- **One active verification token per user.** Requesting a new
  verification supersedes any prior unused-and-unsuperseded token rows
  for the same user inside the same transaction; only the newest token
  resolves. `token_hash` is globally unique across historical rows; on
  the unlikely unique-index collision, generation retries a bounded
  number of times and then fails internally with safe logging only.
- **Single-use, enumeration-safe consume.** `verifyEmail` consumes the
  token through one conditional update; concurrent submissions cannot
  both flip the timestamp. Invalid, malformed, missing, expired,
  consumed, superseded, email-mismatched, and nonexistent tokens return
  `INVALID_INPUT` with the same public invalid-link copy. Re-clicking a
  successfully consumed link returns the generic invalid-link state.
- **Already verified users stay stable.** If a valid active token
  matches the user's current email and `email_verified_at` is already
  non-null, consume the token and return success without changing the
  existing timestamp. The timestamp records the first successful
  verification of the current email and is never regressed.
- **Privacy-safe verify response.** The token proves email control, not
  permission to read the user profile. Anonymous callers and signed-in
  callers for a different user receive `user: null`; only a matching
  signed-in caller receives the refreshed user.
- **Activity is structured-log-only.** No `activity_log` rows. The
  structured-log event names are `auth.email_verification_requested` and
  `auth.email_verified`.
- **No new permission keys.** All mutations operate on the
  authenticated caller's own user id; no workspace permission applies.
- **Resending and token submit are rate-limited.** Existing auth GraphQL rate-limit
  infrastructure is reused for `requestEmailVerification`, with a
  verification-specific resend bucket layered in resolver logic. The
  auth GraphQL detector also includes `VerifyEmail` / `verifyEmail`, or
  an equivalent separate IP throttle, so repeated token submissions
  return `RATE_LIMITED` without confirming token validity. Token submit
  throttling must not reuse the resend bucket.
- **Auto-send after registration.** The existing `register` mutation
  commits user/session creation first. It then runs token creation and
  verification-email enqueue in a separate best-effort transaction. If
  that second transaction fails, registration still succeeds and no
  active verification token remains.
- **No cleanup job in MVP.** Consumed, expired, and superseded
  verification rows are retained like existing password-reset rows unless
  a separate cleanup spec is approved.

## Data Model Changes

One additive migration: a new nullable column on `users`.

| Column | Type | Default | Notes |
| --- | --- | --- | --- |
| `email_verified_at` | `timestamptz` NULL | `NULL` | Timestamp at which `users.email` was verified. `NULL` means not verified. Future email-change flows must clear it or set it only after confirming the new address. |

One new table: `email_verifications` (matches the `password_resets`
pattern from 0011).

| Column | Type | Notes |
| --- | --- | --- |
| `id` | uuid PK | |
| `user_id` | uuid FK `users.id` ON DELETE CASCADE | |
| `token_hash` | varchar(24) NOT NULL | truncated HMAC-SHA256 hash of the raw token |
| `email_at_request_time` | text NOT NULL | normalized email at the time the request was made; used to detect post-request email changes |
| `expires_at` | timestamptz NOT NULL | request creation + `EMAIL_VERIFICATION_TTL_HOURS` (default 24h) |
| `requested_ip` | text NULL | best-effort; reuses request-context IP helper |
| `requested_user_agent` | text NULL | best-effort; reuses request-context UA helper |
| `consumed_at` | timestamptz NULL | set on successful verify |
| `superseded_at` | timestamptz NULL | set when a new request supersedes this row |
| `created_at` | timestamptz NOT NULL DEFAULT now() | |

Indexes:

- UNIQUE index on `(token_hash)` — global uniqueness across historical
  rows and fast consume.
- UNIQUE partial index on `(user_id) WHERE consumed_at IS NULL AND superseded_at IS NULL` — one active token per user at a time.
- Index on `(user_id)` — user-scoped cleanup / assertions.
- CHECK `consumed_at IS NULL OR superseded_at IS NULL` — a row cannot be
  both consumed and superseded.

## API or Handler Changes

After editing SDL, run root `pnpm codegen` and `pnpm codegen:check`;
generated artifacts are committed per the operating manual.

### Schema additions

```graphql
extend type User {
  emailVerifiedAt: DateTime
}

type VerifyEmailPayload {
  success: Boolean!
  user: User
}

extend type Mutation {
  requestEmailVerification: SuccessResponse!
  verifyEmail(token: String!): VerifyEmailPayload!
}
```

### Resolver behavior

`requestEmailVerification`:

1. `requireAuth(ctx)`.
2. Add `RequestEmailVerification` / `requestEmailVerification` to the
   existing auth GraphQL rate-limit detector and enforce the resolver's
   verification-specific resend limits: max 5 requests per user per
   hour and max 20 requests per IP per hour by default, configurable via
   env.
3. If `users.email_verified_at IS NOT NULL`, return `{ success: true }`
   without enqueueing email (no-op).
4. Inside one transaction: supersede all unconsumed unsuperseded rows
   for the user; generate a raw token and globally unique hash (bounded
   retry on unique collision); insert the `email_verifications` row; and
   enqueue `system.email_verification.v1` through the 0010 outbox.
5. If render/encrypt/outbox insert fails, roll back the token row and
   superseding changes, log only safe metadata, and return the masked
   server error produced by existing error handling. No active token
   without a matching successfully enqueued outbox row may remain.
6. Return `{ success: true }`.

`verifyEmail(token)`:

1. Authentication is **optional**. The token itself proves ownership of
   the email address, but it does not authorize returning profile data
   to anonymous or mismatched signed-in callers.
2. Validate the token as exactly 24 base64url characters. Missing or
   malformed tokens return `INVALID_INPUT` with the same invalid-link
   public copy as all other token failures.
3. Hash the input token and look up the row by `token_hash`. If none /
   expired / consumed / superseded, return generic `INVALID_INPUT`.
4. If the user's current email no longer matches
   `email_verifications.email_at_request_time`, the token is invalid —
   the email changed in the meantime.
5. Inside a transaction: conditionally consume the token row (one
   atomic update guards against replay) and set
   `users.email_verified_at = consumed_at` only when the existing value
   is null. Already-verified rows keep their existing timestamp.
6. Return `{ success: true, user }`, where `user` is the refreshed user
   only when `ctx.user?.id` matches the token's user; otherwise return
   `user: null`.

### Registration hook

The existing `register` mutation in `apps/api/src/modules/auth/mutations/`
commits user, password identity, and session creation first. After that
commit succeeds, it runs `enqueueEmailVerification(...)` in a separate
best-effort transaction that creates the token row and enqueues the
email together. Failure is structured-logged with safe metadata only;
registration succeeds and no active verification token remains.

### Email payload and URL construction

`enqueueEmailVerification(...)` calls the existing 0010 `enqueueEmail`
helper with:

- `templateKey: "system.email_verification.v1"`
- `firstName`: profile `firstName` when present; otherwise the first
  token from the best available display name; otherwise generic
  `"there"` copy.
- `verifyUrl`: an absolute URL built from the public dashboard/app
  origin and `/verify-email?token=<encoded raw token>`.
- `expiresAt`: the token expiry timestamp; the template uses the
  existing email date / relative-duration formatting conventions.

The helper must not log or persist the raw URL outside the 0010
sensitive token-body outbox path. The existing
`buildEmailVerifyUrl(origin, rawToken)` helper must be corrected from
the legacy `/verify-email/<token>` path shape to the public
`/verify-email?token=...` query-string shape.

### Dashboard GraphQL documents

Under `apps/dashboard/src/graphql/`:

- `mutations/request-email-verification.ts`
- `mutations/verify-email.ts`
- `UserFieldsFragment` extended with `emailVerifiedAt`

Hooks live under `apps/dashboard/src/modules/account/api/` and a small
`apps/dashboard/src/modules/auth/api/` set for the landing route.
After dashboard GraphQL document or route-file edits, run root
`pnpm codegen` and `pnpm codegen:check`; generated gql.tada and route
artifacts are committed per repo convention.

## Permissions

No new permission catalog entries. All mutations are caller-scoped.

| Action | Permission key | Scope |
|---|---|---|
| Request verification | authenticated session | global |
| Verify email | none (token-proven) | global |

## Activity Log

No `activity_log` rows. Structured-log events only:

- `auth.email_verification_requested` — fields: `user_id`,
  `email_at_request_time` or recipient email only as a hash /
  recipient hash, optional `request_ip` per existing log redaction,
  template key, and coarse success/failure category.
- `auth.email_verified` — fields: `user_id`, `verified_at`,
  `time_to_verify_seconds`.

Never log raw email, raw token, token hash, raw verification URL,
GraphQL variables, email body, or plaintext recipient address. Enqueue
failure logs include safe reason/category and template key, not the
recipient address or URL.

Per [docs/domains/activity.md §Workspace Boundary](../domains/activity.md),
user-scoped events that happen outside a workspace context do not write
`activity_log` rows. This spec follows that boundary; a future
user-scoped activity surface (referenced in 0009 Open Questions) could
elevate these later in one pass with other user-scoped events.

## File Handling, If Relevant

Not applicable.

## Token/Code Handling

Per [docs/ai/CONVENTIONS.md §Token Conventions](../ai/CONVENTIONS.md):

- Raw verification token: 18 random bytes encoded as exactly 24 base64url characters.
- Stored value: `base64url(HMAC_SHA256(key = TOKEN_SECRET, message = rawToken)).slice(0, 24)`.
- Raw token appears only in the verification email URL and is shown
  exactly once.
- Token is single-use; consumption is gated by a conditional update.
- Token format accepted by `verifyEmail`: exactly 24 base64url
  characters (`^[A-Za-z0-9_-]{24}$`).
- Token TTL: 24 hours via the `EMAIL_VERIFICATION_TTL_HOURS` code constant.
- Config/constants:
  - `TOKEN_SECRET` — required at boot in production; rotation invalidates
    outstanding tokens.
  - `EMAIL_VERIFICATION_TTL_HOURS` — code constant, default 24.
  - `EMAIL_VERIFICATION_REQUESTS_PER_USER_PER_HOUR` — code constant,
    default 5.
  - `EMAIL_VERIFICATION_REQUESTS_PER_IP_PER_HOUR` — code constant, default 20.
  - `EMAIL_VERIFICATION_VERIFY_ATTEMPTS_PER_IP_PER_HOUR` — code constant,
    default 60.
  - Public app origin — use the existing dashboard/app origin config
    that backs transactional-email URLs (`DASHBOARD_ORIGIN` today).
    Missing or invalid origin config follows the existing app-origin
    validation pattern.
- Raw tokens, raw URLs, and hashes never appear in activity metadata,
  exports, or logs.

## Validation Rules

- `verifyEmail.token` must be exactly 24 base64url characters;
  missing or malformed strings return the same `INVALID_INPUT` public
  invalid-link error as expired/consumed/superseded/nonexistent tokens.
- `requestEmailVerification` accepts no input.
- Rate limit: max 5 verification requests per user per hour, max 20 per
  IP per hour, and max 60 verify-token submissions per IP per hour.
  Limits are configurable via env. `verifyEmail` uses a separate IP
  throttle and must not share the resend bucket.
- Verification emails skip enqueue when the user is already verified.
- Invalid config for the secret, TTL, or limits fails fast at boot in
  the same style as existing auth/email config validation.

## State Transitions

| From (`users.email_verified_at`) | To | Trigger | Records |
|---|---|---|---|
| `NULL` | `now()` | `verifyEmail` with a valid token | structured log `auth.email_verified` |
| `NOT NULL` | unchanged | `verifyEmail` with a valid active token for the current email | structured log `auth.email_verified` |
| `NOT NULL` | `NULL` or new confirmation timestamp | Future email-change flow | owned by 0023, not this spec |

## UI Notes

### Account dialog — Profile tab

- When the signed-in user's `emailVerifiedAt IS NOT NULL`: render a small green
  "Verified" badge inline with the email field, with `aria-label`
  `account.profile.verified.badgeAriaLabel`.
- When the signed-in user's `emailVerifiedAt IS NULL`: render a muted "Not verified"
  hint plus a "Send verification email" button. Clicking calls
  `requestEmailVerification`. Success surfaces a non-destructive toast
  with copy `account.profile.verified.requestSentToast`. Rate-limit
  errors render an inline message.

### Verification landing route

- New public route: `/verify-email?token=...`, implemented as
  `apps/dashboard/src/routes/_auth/verify-email.tsx`.
- Anonymous users can load the route. Signed-in users can load it
  without being redirected away. The route must not live under a route
  group that requires dashboard authentication.
- On mount: call `verifyEmail(token)` only when `token` is present.
- Missing token renders the invalid-link state without calling the
  mutation.
- Success: render a centered card with title
  `auth.verify.success.title` ("Email verified"), body
  `auth.verify.success.body`, primary action "Continue to Runsheet"
  that navigates to the existing signed-in app landing route (currently
  `/workspaces`) or `/login` if anonymous.
- Failure (`INVALID_INPUT` from token failure): render a centered card with title
  `auth.verify.invalid.title` ("Verification link no longer works"),
  body explaining the link may have expired or been used, primary
  action that navigates to `/workspaces?account=profile` to send a new
  verification email (when signed in) or navigates to `/login` (when
  anonymous).

### Registration page

- No new verification-specific registration success hint or banner. The
  verification email is the primary notification; the Profile tab resend
  affordance is the only persistent in-app nudge.

### Loading / error / empty

- Profile tab badge: no loading state (the column is in the bootstrap
  query already).
- Landing route: skeleton spinner while `verifyEmail` resolves; one
  retry button on transient network failure.

### Mobile

- Profile tab badge: collapses to a small dot with `aria-label` text.
- Landing route: centered card scales to mobile width.

### Keyboard / accessibility

- Badge is non-interactive; the resend button is keyboard-focusable.
- Landing route's primary action is the default focus.

### i18n

- New namespaces / keys: `account.profile.verified.*` and
  `auth.verify.*`.

## Test Plan

Backend integration (`apps/api/src/modules/auth/`):

- `requestEmailVerification` happy path: new row inserted, prior rows
  superseded, outbox entry enqueued.
- `requestEmailVerification` on an already-verified account: no row
  insert, no email enqueued, `{ success: true }` returned.
- `requestEmailVerification` per-user resend limit triggers
  `RATE_LIMITED`.
- `requestEmailVerification` per-IP resend limit triggers
  `RATE_LIMITED`.
- `requestEmailVerification` enqueue failure rolls back the token row
  and superseding changes.
- Resend invalidates the previous link: first link returns generic
  `INVALID_INPUT`, newest link succeeds once, and re-clicking newest
  link returns generic `INVALID_INPUT`.
- `register` enqueue failure does not roll back registration and leaves
  no active verification token.
- `verifyEmail` anonymous happy path: column set, row consumed,
  `{ success: true, user: null }` returned, structured log emitted.
- `verifyEmail` signed-in matching user: returns refreshed `user`.
- `verifyEmail` signed-in different user: verifies the token user but
  returns `user: null`.
- `verifyEmail` valid token for an already verified current email:
  consumes the token and leaves `email_verified_at` unchanged.
- `verifyEmail` invalid token: `INVALID_INPUT` response, no state
  change.
- `verifyEmail` missing / malformed token shape: `INVALID_INPUT`, no
  state change. The dashboard route does not call the mutation when the
  query token is missing.
- `verifyEmail` expired token: `INVALID_INPUT`, no state change.
- `verifyEmail` consumed token / re-click: `INVALID_INPUT`.
- `verifyEmail` superseded token: `INVALID_INPUT`.
- `verifyEmail` nonexistent token hash: `INVALID_INPUT`.
- `verifyEmail` after email change (email differs from
  `email_at_request_time`): `INVALID_INPUT`.
- Concurrent `verifyEmail` calls on the same token: only one wins.
- Activity log assertions: no rows are written.

Backend unit tests:

- Token generation length is 43 characters.
- Token hash helper is deterministic and returns 24 characters.
- Different secrets produce different hashes.
- Bounded token-hash collision retry.
- Email verify URL helper builds absolute `/verify-email?token=...`
  URLs from the public dashboard/app origin.
- Email match helper handles normalization edge cases.
- Rate-limit bucket integration tests.
- Log-safety assertions if the repo's test harness supports capturing
  structured log payloads.

Dashboard helper tests (`apps/dashboard/src/modules/account/lib/` and
`apps/dashboard/src/modules/auth/lib/`):

- Badge render predicate from the current user fragment.
- Resend button enabled/disabled decision.
- Landing route query parsing: missing `token` renders invalid-link state
  without mutation; present token calls `verifyEmail`.
- Landing route handles loading, success with `user`, success with
  `user: null`, generic `INVALID_INPUT`, `RATE_LIMITED`, and transient
  network retry states.
- Profile badge render, resend CTA state, nullable user handling, and
  signed-in/anonymous redirect decisions.

Manual preview checklist:

- Register new account → verification email arrives → click link →
  badge appears on Profile.
- Resend verification → second email arrives; first link returns the
  invalid-link state; second link succeeds once.
- Re-click the second link → invalid-link state because it is consumed.
- Rate-limit second-after-second resends.
- Missing-token landing → invalid-link state and no mutation call.
- Expired / invalid / malformed / consumed / superseded /
  email-mismatch / nonexistent token landing → same friendly error.
- Anonymous verify route succeeds without sign-in.
- Signed-in same-user route refreshes the current user; signed-in
  different-user route succeeds without returning account data.
- Profile badge remains after refresh.

## Acceptance Criteria

1. `users.email_verified_at` column exists, nullable, default NULL.
2. `email_verifications` table exists with the documented columns,
   indexes, and constraints.
3. `requestEmailVerification` and `verifyEmail` mutations exist with
   the documented authorization, validation, rate-limit behavior, and
   privacy-safe `VerifyEmailPayload` (`user` nullable and never
   returned solely because an anonymous token is valid).
4. Invalid, missing, malformed, expired, consumed, superseded,
   email-mismatched, nonexistent, and replayed tokens all produce the
   same public invalid-link behavior backed by `INVALID_INPUT`.
5. Verification emails use the existing `system.email_verification.v1`
   template through the 0010 outbox. No active token exists without a
   successfully enqueued outbox row.
6. The Profile tab renders the "Verified" badge when
   `emailVerifiedAt IS NOT NULL` and a "Send verification email"
   button when NULL.
7. The `/verify-email?token=...` landing route is public, works for
   anonymous and signed-in users, handles missing tokens without calling
   the mutation, consumes valid tokens, and surfaces success/failure
   states.
8. `register` commits the user/session first, then best-effort enqueues
   verification in a separate token+outbox transaction; enqueue failure
   does not roll back registration and leaves no active token.
9. No new `activity_log` rows are written; structured-log events are
   emitted instead.
10. No new permission keys are introduced.
11. New copy is localized under `account.profile.verified.*` and
    `auth.verify.*`.
12. The implementation tasks remain aligned with this spec and the
    consulted designs/docs.

## Remaining Open Questions

None for MVP. No product-blocking questions remain.

Login gating was subsequently added by owner decision (2026-06-17); see
§Non-Goals. Non-blocking future decisions stay out of scope for 0017:
invitation gating, destructive-action gating, a dashboard-wide
unverified-email banner, cleanup jobs, multi-address accounts, phone
verification, and workspace-level verified-email settings.

## Cleanup and Retention

No cleanup job ships in MVP. Consumed, expired, and superseded
verification rows are retained like existing password-reset rows. A
future cleanup task may be added only if the password-reset retention
model gains an approved cleanup convention.

## Rollout/Migration Notes

- **One migration**: adds `users.email_verified_at` column and the
  `email_verifications` table with indexes.
- **No backfill.** Existing users start with NULL; the Profile tab
  surfaces the resend CTA. No dashboard-wide banner or registration
  success hint is added.
- **No feature flag.** Mutations and the landing route ship together.
- **Config/constants**: document `TOKEN_SECRET` in `apps/api/.env.example`.
  Email-verification TTL, resend limits, and defensive verify-submit limits are
  code constants. Invalid production config fails fast at boot.
- **i18n**: add `account.profile.verified.*` and `auth.verify.*` under
  `packages/i18n/src/locales/en/`.
- **Cross-spec coordination.** 0018 Google OAuth uses
  `users.email_verified_at` to gate safe auto-linking decisions. 0023
  Account email change owns any future mutation of `users.email` and
  must preserve the invariant that `email_verified_at` verifies the
  current email address only.

Before event dashboards? **Yes — recommended.** Email verification
unlocks safe OAuth account-linking (0018) and email-change flows (0023)
and lights up the long-designed Verified badge. Low implementation
risk, narrow surface, no event-mode interaction.
