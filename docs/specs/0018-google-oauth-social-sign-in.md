# Google OAuth / Social Sign-in

## Status

shipped

The MVP Google OAuth implementation has landed on `main` (start route,
callback route, state cookie, token verification, account-dialog Google
tab, login/register/invitation Google buttons, identity linking,
security emails, avatar import, disconnect mutation). The task
directory at
[docs/tasks/0018-google-oauth-social-sign-in/](../tasks/0018-google-oauth-social-sign-in/)
is an implementation record. Use the current codebase as the source of
truth when this document conflicts with implementation.

## Audit notes (2026-05-21)

- Final status: `shipped`.
- Evidence:
  - OAuth module under
    [apps/api/src/modules/auth/oauth/](../../apps/api/src/modules/auth/oauth)
    with `state.ts`, `cookie.ts`, `google-client.ts`, `google-token.ts`,
    `redirects.ts`, `avatar-import.ts`, `flows.ts`, each with co-located
    `.test.ts` files.
  - REST routes
    `apps/api/src/modules/auth/routes/google-oauth-start.ts` and
    `google-oauth-callback.ts`, wired through `routes.ts`.
  - New `oauth_states` table (migration
    `0006_nostalgic_skreet.sql`) and schema
    `apps/api/src/db/schema/oauth-states.ts`.
  - GraphQL surface: `User.googleIdentity` and
    `disconnectGoogleIdentity` mutation with integration test
    `apps/api/src/modules/auth/mutations/disconnect-google-identity.integration.test.ts`.
  - Security email templates
    `system.google_identity_linked.v1` /
    `system.google_identity_unlinked.v1` registered in
    `packages/email/src/registry.ts`.
  - Dashboard surface: login/register Google buttons in
    `apps/dashboard/src/modules/auth/components/{login-form,register-form,google-oauth-button}.tsx`,
    account-dialog Google tab at
    `apps/dashboard/src/modules/account/components/google-tab.tsx`,
    OAuth error route at
    `apps/dashboard/src/routes/_auth/oauth-error.tsx`.
- Remaining gaps: production deployment still requires Google Cloud
  Console credentials per rollout notes; nothing code-level.

## Context

Runsheet already has the identity model needed for multiple sign-in
methods. The
[auth_identities schema](../../apps/api/src/db/schema/auth-identities.ts)
stores `provider` and `providerAccountId`; password auth uses
`provider = "password"` and `providerAccountId = normalizedEmail`, while
future OAuth providers use the provider subject as the account id. The
schema enforces global uniqueness on `(provider, providerAccountId)` and
one identity per `(userId, provider)`.

Today only password auth is wired. The account dialog has a Google tab,
but it is a `TabComingSoon` placeholder and its copy incorrectly mentions
Google Calendar. The login, register, and invitation acceptance pages do
not expose a Google option.

This spec adds Google OAuth sign-in, Google sign-up, explicit account
linking, disconnect protection, invitation acceptance via Google,
dashboard UI, i18n, tests, observability, and rollout notes. It does
not implement application code; the task set decomposes the implementation.

External standards sanity check:

- Google's web-server OAuth flow requires authorization code flow with an
  exactly registered redirect URI and recommends `state` for request
  binding.
- Google's OpenID Connect docs require local ID-token validation,
  including signature, issuer, audience, expiry, and using `sub` rather
  than email as the stable account identifier.
- RFC 9700 recommends PKCE for confidential web clients too and requires
  transaction-specific PKCE/nonce values bound to the user agent.

## Goals

- Let unauthenticated users continue with Google from login and register.
- Let users create a new Runsheet account with Google when no existing
  user has the normalized Google email and Google returns
  `email_verified = true`.
- Let signed-in users connect exactly one Google identity to their
  existing Runsheet account from the account dialog Google tab.
- Let signed-in users disconnect their Google identity when doing so does
  not remove their last sign-in method and does not create a sole-owner
  recovery problem.
- Let invited users accept a workspace invitation through Google when the
  normalized Google email exactly matches the invitation email.
- Reuse the existing session issuance helper so OAuth sessions have the
  same cookies, TTLs, refresh behavior, and revocation semantics as
  password sessions.
- Validate the OAuth callback with state, nonce, PKCE, exact redirect URI
  configuration, Google JWKS signature verification, and OIDC claim
  checks.
- Import the Google profile image as a best-effort avatar only on first
  Google sign-up or first link when the user has no avatar.
- Add mandatory security notification emails for Google identity linked
  and unlinked events, using the existing transactional email outbox.
- Localize new copy under `auth.google.*`, `auth.invitations.google.*`,
  and `account.google.*`.

## Non-Goals / Out of Scope

- Microsoft, Apple, GitHub, SAML, or enterprise SSO.
- Google Calendar integration, calendar scopes, or storing Google access
  or refresh tokens.
- TOTP, magic links, or passwordless email sign-in.
- Account email change; see
  [0023-account-email-change.md](0023-account-email-change.md).
- Multiple Google accounts linked to one Runsheet account.
- Automatically refreshing the Google avatar after the first import.
- Signing out of Google when signing out of Runsheet.
- Linking a Google account to an existing password account from an
  unauthenticated OAuth callback. The user must first sign in with their
  existing method, then connect Google from the account dialog.
- Hosted-domain restrictions. `hd` may be present in Google claims, but
  MVP does not use it for authorization.

## Product and Domain Docs Consulted

- [docs/README.md](../README.md)
- [docs/product/mvp.md](../product/mvp.md)
- [docs/product/core-flows.md](../product/core-flows.md)
- [docs/domains/users-roles-and-permissions.md](../domains/users-roles-and-permissions.md)
- [docs/domains/activity.md](../domains/activity.md)
- [docs/ai/CONVENTIONS.md](../ai/CONVENTIONS.md)
- [docs/dev/auth.md](../dev/auth.md)
- [docs/dev/operating-manual.md](../dev/operating-manual.md)
- [0004-files-and-media.md](0004-files-and-media.md)
- [0011-password-reset-and-password-change.md](0011-password-reset-and-password-change.md)
- [0012-session-management.md](0012-session-management.md)
- [0017-email-verification.md](0017-email-verification.md)
- [0021-csrf-hardening.md](0021-csrf-hardening.md)
- [0023-account-email-change.md](0023-account-email-change.md)

## Decisions Applied

- **Provider key.** Google identities use `provider = "google"`.
- **Identity lookup key.** The only sign-in lookup key is
  `(provider = "google", providerAccountId = google.sub)`. Email is never
  used as the identity key.
- **OAuth flow.** Use Authorization Code with PKCE `S256`, `state`, and
  OIDC `nonce`. Request scopes are exactly `openid email profile`.
- **OAuth library.** Add `arctic` for Google authorization URL and code
  exchange helpers. Use the already installed `jose` package for JWKS
  caching and ID-token verification so claim checks stay explicit.
- **Start mechanism.** All OAuth starts use the REST route
  `GET /auth/oauth/google/start`. Login, register, invitation accept,
  and account-linking buttons all navigate to this route. There is no
  GraphQL `startConnectGoogleIdentity`, `connectGoogleIdentity`, or
  `signInWithGoogle` mutation.
- **REST route count.** Exactly two REST routes are introduced:
  `GET /auth/oauth/google/start` and
  `GET /auth/oauth/google/callback`. There is no separate "state cookie
  route"; state is created by the start route and consumed by the callback.
- **State storage.** OAuth state is server-side and single-use. A new
  short-lived `oauth_states` table stores a hash of the raw state, nonce
  hash, intent, optional linking user id, optional invitation token hash,
  redirect destination, expiry, and consume timestamp. The browser also
  receives an encrypted, authenticated, HttpOnly `rs_oauth_state` cookie
  containing the raw state, nonce, and PKCE verifier. Callback handling
  must atomically consume the DB row before exchanging the code.
- **Replay protection.** Callback replay fails because the state row is
  consumed through a conditional update
  (`state_hash = ? AND consumed_at IS NULL AND expires_at > now`). Cookie
  clear-on-read is defense-in-depth only; it is not the single-use
  guarantee.
- **Cookie attributes.** `rs_oauth_state` is `HttpOnly`, `Secure` in
  production, `SameSite=Lax`, `Path=/auth/oauth/google`, host-only
  unless a future deployment decision adds a domain, and `Max-Age=600`.
  The callback clears the cookie on every success and failure path with
  matching attributes.
- **CSRF boundary.** OAuth start and callback are GET routes and are not
  protected by the same-origin double-submit header from 0021. Their CSRF
  protection is OIDC state + nonce + PKCE + cookie/DB binding. GraphQL
  mutations added by this spec, such as disconnect, use the hardened
  same-origin transport when 0021 lands.
- **No unauthenticated merge.** An unauthenticated Google callback never
  links Google to an existing password account just because emails match.
  If the normalized Google email already belongs to a user but no Google
  identity exists, the callback redirects to login with a generic
  "sign in first, then connect Google" message.
- **Signed-in linking rule.** A signed-in user may connect Google only
  when Google returns `email_verified = true`, the normalized Google
  email equals the signed-in user's normalized `users.email`, the Google
  `sub` is not linked to another user, and the signed-in user does not
  already have a Google identity. No current-password challenge is added
  in MVP; explicit signed-in action plus verified Google email is the
  linking proof.
- **0017 verified-email coordination.** Google `email_verified = true`
  remains mandatory for Google-side trust. Once
  [0017-email-verification.md](0017-email-verification.md) is live,
  `users.email_verified_at` can support safe auto-linking decisions for
  existing password accounts because it records verification of the
  current `users.email`. If Google-only users are implemented before
  0017 ships, the implementing task must explicitly decide whether a
  verified Google email initializes `users.email_verified_at` or remains
  a separate provider claim.
- **Invitation via Google.** The normalized Google email must match the
  invitation email. Existing Google-identity users may accept directly;
  new users may be created and accepted in one flow. Existing password
  users without a Google identity must sign in with password and connect
  Google first; they are not merged from an unauthenticated callback.
- **Disconnect protection.** `disconnectGoogleIdentity` refuses when the
  Google identity is the user's only identity. It also refuses when the
  user has no password identity and is the sole active Owner of any
  workspace.
- **Sole-owner query.** Sole-owner detection uses active workspace
  memberships whose role is the seeded workspace Owner role
  (`scope = "workspace"`, `key = "owner"`, `isSystem = true`) and counts
  active Owner memberships in each workspace. If any workspace would have
  no recoverable sole owner after disconnect, disconnect is refused.
- **Recovery path.** Last-identity refusal tells the user to add or keep a
  password sign-in method. Sole-owner refusal tells the user to set a
  password or transfer ownership before disconnecting Google.
- **Session issuance.** OAuth success calls
  `apps/api/src/modules/auth/helpers/sessions.ts:issueSession()` inside
  the same transaction that creates or validates the signing-in user when
  a session is being established, then sets the same access and refresh
  cookies used by password login.
- **Activity boundary.** Google identity changes are user-scoped and do
  not write `activity_log` rows. They use structured logs and mandatory
  security emails.
- **Security emails.** Successful Google link and unlink enqueue
  `system.google_identity_linked.v1` and
  `system.google_identity_unlinked.v1`. These are mandatory security
  notifications and must bypass future email preferences. Email enqueue
  failure is logged without secrets; it should not leave the identity
  write half-applied.
- **Avatar import.** User/identity/session writes commit first. Google
  avatar import runs afterward as best-effort work with its own DB/storage
  writes. Slow external HTTP fetches and S3 uploads must not run inside
  the identity transaction.
- **CSP rollout.** OAuth implementation must not force production CSP
  enforcement in the same PR. The rollout plan is report-only first,
  enforcement later. If a CSP implementation task is pulled into the
  OAuth work, it must be isolated from the core OAuth routes and default
  to report-only.
- **No `auth_identities.metadata`.** Provider profile metadata is deferred
  until there is a concrete product need.

## Data Model Changes

### Existing: `auth_identities`

No schema migration is required for Google identity rows. New rows use:

| Column | Value |
| --- | --- |
| `provider` | `"google"` |
| `provider_account_id` | Google `sub` claim |
| `email` | Normalized Google email at link/sign-up time |
| `password_hash` | `NULL` |

The existing unique indexes enforce one Google account globally and one
Google identity per Runsheet user.

### New: `oauth_states`

This table provides server-side, single-use state for OAuth callbacks.
Raw state values, raw nonces, raw authorization codes, and raw tokens are
never persisted.

| Column | Type | Notes |
| --- | --- | --- |
| `id` | uuid PK | Generated by the API. |
| `provider` | text | MVP value `"google"`. |
| `state_hash` | varchar(64) unique | HMAC of the raw state using a key derived from `TOKEN_SECRET`. |
| `nonce_hash` | varchar(64) | HMAC of the raw nonce. |
| `intent` | text | `sign_in`, `link`, or `invitation_accept`. |
| `user_id` | uuid nullable | Required for `link`; FK `users.id` ON DELETE CASCADE. |
| `invitation_token_hash` | varchar(24) nullable | Required for `invitation_accept`; uses existing invitation token hash. |
| `redirect_path` | text nullable | Safe same-origin dashboard path for post-callback redirects. |
| `expires_at` | timestamptz | Start time + 10 minutes. |
| `consumed_at` | timestamptz nullable | Set by atomic callback consume. |
| `created_at` | timestamptz | Default now. |
| `updated_at` | timestamptz | Updated on consume. |

Indexes:

- Unique index on `(provider, state_hash)`.
- Partial cleanup index on `(expires_at)` where `consumed_at IS NULL`.
- Optional index on `(user_id)` where `user_id IS NOT NULL` for
  account-linking cleanup and diagnostics.

Checks:

- `intent IN ('sign_in', 'link', 'invitation_accept')`.
- `intent = 'link'` implies `user_id IS NOT NULL`.
- `intent = 'invitation_accept'` implies `invitation_token_hash IS NOT NULL`.

Cleanup of expired consumed/unconsumed rows may be operational cron work;
the callback must reject expired rows even before cleanup exists.

## API and Handler Changes

After SDL changes, run `pnpm codegen`.

### REST routes

Routes live under the auth module and are registered through
`apps/api/src/modules/auth/routes.ts`.

#### `GET /auth/oauth/google/start`

Query parameters:

- `intent`: required, one of `sign_in`, `link`, `invitation_accept`.
- `invitation_token`: required only for `invitation_accept`.
- `next`: optional safe dashboard path. Unsafe values are ignored.

Behavior:

1. Validate query parameters.
2. For `intent = link`, require a valid current Runsheet session from
   the access cookie and persist `user_id` in `oauth_states`.
3. For `intent = invitation_accept`, require the raw invitation token to match
   the canonical 24-character base64url action-token format, hash it, and
   persist only the hash in `oauth_states`.
4. Generate random 32-byte base64url `state`, `nonce`, and PKCE verifier.
5. Insert the `oauth_states` row with a 10-minute expiry.
6. Set the encrypted/authenticated `rs_oauth_state` cookie containing
   the raw state, nonce, and PKCE verifier.
7. Redirect to Google's authorization endpoint with:
   - `response_type=code`
   - `client_id=GOOGLE_CLIENT_ID`
   - `redirect_uri=GOOGLE_OAUTH_REDIRECT_URI`
   - `scope=openid email profile`
   - `state=<raw state>`
   - `nonce=<raw nonce>`
   - `code_challenge=<S256 verifier>`
   - `code_challenge_method=S256`

The start route must not accept arbitrary redirect URLs. Post-callback
destinations are same-origin dashboard paths only.

#### `GET /auth/oauth/google/callback`

Query parameters:

- `code`: required.
- `state`: required.
- `error`: optional Google error; any present value renders generic
  failure and clears the OAuth cookie.

Behavior:

1. Read and validate the OAuth cookie. If missing, malformed, expired, or
   not decryptable, clear it and fail generically.
2. Compare query `state` with cookie state using timing-safe comparison.
3. Compute `state_hash` and atomically consume the matching unexpired
   `oauth_states` row. If no row is consumed, clear the cookie and fail.
4. Exchange `code` using the stored PKCE verifier and the exact configured
   redirect URI.
5. Verify the ID token with Google JWKS and validate all required claims.
6. Dispatch to the flow for the consumed state's intent.
7. Clear `rs_oauth_state` on every outcome.
8. On success, redirect to the dashboard. On failure, redirect to a
   generic dashboard auth error route or render a generic server error
   page; never expose provider/token/state details.

### OIDC validation

The ID token verifier must validate:

- JWKS signature from Google's issuer metadata.
- `iss` equals `https://accounts.google.com` or `accounts.google.com`.
- `aud` contains exactly `GOOGLE_CLIENT_ID`, or contains it with `azp`
  also equal to `GOOGLE_CLIENT_ID` when Google supplies `azp`.
- `exp` has not passed, with a small clock tolerance.
- `iat` is not unreasonably old or in the future.
- `nonce` claim exists and matches both the cookie nonce and the
  consumed row's nonce hash.
- `sub` is present and non-empty.
- `email` is present, valid enough to normalize, and used only as an
  email claim, not as the provider account id.
- `email_verified = true` is required for new sign-up, signed-in link,
  and invitation accept. Existing Google identity sign-in uses `sub`;
  if Google later returns `email_verified = false`, sign-in may proceed
  but the email is not used to create or link anything.
- `hd` is ignored in MVP. Do not treat it as proof of workspace
  authorization.

Raw ID tokens, authorization codes, access tokens, refresh tokens, raw
state, raw nonce, PKCE verifier, raw cookie payloads, raw invitation
tokens, and raw Google subjects must never be logged or written to
activity metadata.

### Flow behavior

#### Sign in or sign up (`intent = sign_in`)

1. Look up `auth_identities` by `(provider = "google", providerAccountId = sub)`.
2. If found, issue a session for that identity's user and redirect to
   the requested safe `next` path or the app default.
3. If not found and `email_verified !== true`, reject with generic auth
   failure.
4. Normalize the Google email and check `users.email`.
5. If a user already exists with that email, do not link. Redirect to
   login with generic copy instructing the user to sign in with their
   existing method and connect Google from Account settings.
6. If no user exists, create `users` and `auth_identities` rows in one
   transaction, issue a session, enqueue `system.google_identity_linked.v1`,
   then redirect to the requested safe `next` path or the app default.
7. Run avatar import after the transaction commits.

#### Link signed-in account (`intent = link`)

1. Confirm the callback request still has a valid current session and
   that the session user id equals the consumed `oauth_states.user_id`.
2. Require `email_verified = true`.
3. Require normalized Google email to equal normalized `ctx.user.email`.
4. If `(google, sub)` exists for another user, reject.
5. If the current user already has a Google identity, treat as idempotent
   success only when it is the same `sub`; otherwise reject with
   `GOOGLE_IDENTITY_ALREADY_LINKED`.
6. Insert the Google identity in a transaction and enqueue
   `system.google_identity_linked.v1`.
7. Redirect to the dashboard account dialog with `?account=google`.
8. Run avatar import after commit only if the user has no avatar.

#### Invitation accept (`intent = invitation_accept`)

1. Load the invitation by `invitation_token_hash` and reject if missing,
   expired, revoked, or already accepted.
2. Require `email_verified = true`.
3. Normalize Google email and compare it with the invitation email. If it
   differs, reject with a generic invitation mismatch message.
4. If `(google, sub)` exists, require that identity's user email still
   normalizes to the invitation email, then accept the invitation for
   that user, issue a session, and redirect to the workspace.
5. If no Google identity exists but `users.email` already exists, do not
   merge. Redirect to login/register guidance for the existing account.
6. If no user exists, create user + Google identity, accept the
   invitation, issue a session, and enqueue
   `system.google_identity_linked.v1` in one transaction.
7. Run avatar import after commit.

Invitation acceptance should reuse the same membership creation rules as
`acceptWorkspaceInvitation`: token hash lookup, expiry/revocation checks,
email match, workspace deactivation handling, owner/member constraints,
event-grant materialization, and `workspace.member_joined` activity.
Because this flow starts from a Google callback rather than a GraphQL
mutation, shared invitation-accept helper code may be extracted if needed,
but do not create a broad service/facade layer.

### GraphQL changes

```graphql
type GoogleIdentity {
  id: ID!
  email: String!
  linkedAt: DateTime!
}

extend type User {
  googleIdentity: GoogleIdentity
}

extend type Mutation {
  disconnectGoogleIdentity: User!
}
```

`User.googleIdentity` resolves only the caller's own Google identity in
normal `me`/viewer contexts. It must not expose `providerAccountId` or
password identity data.

`disconnectGoogleIdentity`:

1. Requires auth.
2. Finds the caller's Google identity.
3. If none exists, returns the current user unchanged.
4. Loads all caller identities and refuses if Google is the last one.
5. Loads whether the caller has a password identity.
6. If the caller has no password identity, checks whether they are sole
   active Owner of any workspace and refuses with
   `LAST_OWNER_NO_PASSWORD` when true.
7. Deletes only the caller's Google identity.
8. Enqueues `system.google_identity_unlinked.v1`.
9. Returns the refreshed user.

### Public error codes

Add shared error codes in `packages/validation/src/index.ts` and map
them in `apps/api/src/core/errors/http-status.ts` when they can surface
through GraphQL or JSON REST responses:

- `GOOGLE_IDENTITY_ALREADY_LINKED` (`409`) — the caller already has a
  different Google identity or the Google `sub` belongs to another user.
- `GOOGLE_EMAIL_MISMATCH` (`403`) — signed-in linking used a verified
  Google email that does not match the caller's account email.
- `GOOGLE_EMAIL_UNVERIFIED` (`403`) — a flow that creates or links an
  identity received `email_verified != true`.
- `LAST_IDENTITY_PROTECTION` (`409`) — disconnect would remove the user's
  last sign-in method.
- `LAST_OWNER_NO_PASSWORD` (`409`) — disconnect would leave a sole Owner
  account without password recovery.

OAuth callback internals may use narrower structured-log `reason_code`
values such as `state_replayed` or `nonce_mismatch`, but public callback
UI must remain generic.

## Environment and Configuration

All production source env reads stay in
`apps/api/src/app/config.ts`.

API env:

- `GOOGLE_CLIENT_ID` (required in production)
- `GOOGLE_CLIENT_SECRET` (required in production)
- `GOOGLE_OAUTH_REDIRECT_URI` (required in production; exact
  Google-registered callback URI)
- `TOKEN_SECRET` (required in production; implementation derives separate
  subkeys for OAuth state hashing and cookie encryption)

OAuth state TTL (`600` seconds) and avatar fetch timeout (`5000` ms) are code
constants.

Google OAuth is always available in the product once this spec ships; there is
no server-side or public dashboard feature flag. Local and test environments may
use dev-only placeholder credentials so the app can boot without Google Cloud
Console setup, but production must fail boot when required Google env is
missing.

## File Handling: Google Avatar Import

Avatar import uses Google's `picture` claim only after a successful
sign-up or link. It is best-effort and never blocks OAuth success.

Rules:

- Run after user/identity/session transaction commit.
- Skip when no `picture` claim is present.
- Skip when `users.avatar_file_id IS NOT NULL`.
- Fetch only `https:` URLs.
- Parse and validate the URL before fetching; reject private IPs,
  localhost, link-local addresses, non-HTTP(S) schemes, redirects to
  disallowed schemes/hosts, and excessive redirect chains.
- Apply the `GOOGLE_OAUTH_AVATAR_FETCH_TIMEOUT_MS` code constant.
- Enforce `FILE_MAX_BYTES` using both best-effort `Content-Length` and
  actual bytes read.
- Validate PNG/JPEG/WebP by magic bytes using the existing 0004 helper.
- Do not persist the raw `picture` URL.
- Do not use the browser presigned-PUT round trip. Add a narrow
  server-side storage helper, such as `putObject`, to the storage
  provider and use the same `files` row invariants and storage-key layout
  as user avatar uploads.
- Insert an uploaded `files` row with `kind = "user_avatar"` and
  `user_id = users.id`, then set `users.avatar_file_id`.
- Log only coarse failure reasons such as `fetch_timeout`,
  `url_rejected`, `mime_rejected`, `size_exceeded`, `storage_error`, or
  `unknown`.

No `activity_log` row is written for avatar import because user-avatar
activity is user-scoped and 0004 defers generic avatar activity.

## UI Notes

### Login and register

- Add a divider and "Continue with Google" button below the password
  form.
- The button navigates to
  `/auth/oauth/google/start?intent=sign_in&next=<safe next>`.
- On existing-account/no-Google-identity redirects, show generic copy:
  "Sign in with your password, then connect Google in Account settings."

### Account dialog Google tab

- Remove the Calendar promise from copy.
- When no Google identity exists, show a "Connect Google account" button
  that navigates to `/auth/oauth/google/start?intent=link`.
- When connected, show the linked email and date, plus a disconnect
  button.
- `LAST_IDENTITY_PROTECTION`: "You'd be locked out of your account. Add
  or keep another sign-in method before disconnecting Google."
- `LAST_OWNER_NO_PASSWORD`: "You're the only Owner of {workspaceNames}.
  Set a password or transfer ownership before disconnecting Google."

### Invitation acceptance

- Add "Continue with Google" alongside "Sign in" and "Create account".
- The button navigates to
  `/auth/oauth/google/start?intent=invitation_accept&invitation_token=<token>`.
- Email mismatch returns to the invitation page with generic mismatch
  copy. Do not expose the Google email if doing so would leak account
  details.

### Callback / failure UI

The callback is owned by the API, but dashboard routes may receive generic
failure codes. The UI must not display raw provider error, code, state,
token, subject, or stack details.

## Observability and Emails

Structured log event names:

- `auth.oauth_start_created`
- `auth.oauth_callback_rejected`
- `auth.oauth_sign_in_succeeded`
- `auth.oauth_sign_up_succeeded`
- `auth.identity_linked`
- `auth.identity_unlinked`
- `auth.oauth_avatar_import_failed`

Allowed fields are coarse and redacted: `user_id` when known, `provider`,
`intent`, `reason_code`, `request_id`, and
`provider_account_id_hash` using an HMAC. Never log raw Google `sub`,
email contents, tokens, cookies, state, nonce, PKCE verifier, or
invitation token.

Email templates:

- `system.google_identity_linked.v1`
- `system.google_identity_unlinked.v1`

Both are mandatory security emails and must be classified as preference
bypassing when 0019's preference catalog is implemented.

## Test Plan

Backend state and OIDC tests:

- State start creates DB row and cookie with documented attributes.
- Callback consumes a state once; replay fails.
- Missing cookie, missing DB row, expired state, state mismatch, and
  malformed cookie all fail and clear the cookie.
- Token verifier rejects wrong signature, wrong issuer, wrong audience,
  wrong nonce, expired token, unreasonable `iat`, missing `sub`, missing
  email, and invalid `azp`.
- Token verifier accepts valid Google claims and ignores `hd` for MVP.

Backend flow tests:

- Existing Google identity sign-in issues the standard cookies.
- New Google sign-up creates user + Google identity and issues session.
- Google sign-up with unverified email is rejected.
- Existing password-account email match without Google identity does not
  merge from an unauthenticated callback.
- Signed-in link creates identity when verified Google email matches the
  user email.
- Signed-in link rejects duplicate identity, different Google email,
  unverified Google email, and Google `sub` already linked to another user.
- Invitation Google flow accepts for matching existing Google identity.
- Invitation Google flow creates user + identity + membership for a new
  user.
- Invitation Google flow rejects mismatched email, expired token, revoked
  token, already accepted token, and existing unlinked password account.
- Disconnect rejects last identity.
- Disconnect rejects sole Owner with no password identity.
- Disconnect succeeds when another identity/recovery path remains.
- Link/unlink enqueue mandatory security emails.
- No Google identity action writes `activity_log` rows.

Avatar import tests:

- Valid picture imports a user-avatar file after sign-up.
- Link preserves an existing avatar.
- Missing picture skips import.
- Timeout, non-HTTPS URL, private/localhost URL, oversized response,
  disallowed MIME, malformed image, and storage failure are non-blocking
  and logged with coarse reasons.

Dashboard tests:

- Pure helper tests for OAuth start URL construction and safe `next`
  handling.
- Pure helper tests for account Google tab state and disconnect error
  mapping.
- Pure helper tests for invitation Google button URL construction.

Manual QA:

- Continue with Google from login.
- Continue with Google from register.
- New Google account lands in the app with Google identity visible.
- Existing password account is told to sign in and connect Google.
- Connect and disconnect Google from the account dialog.
- Last-identity and sole-owner disconnect protections show helpful copy.
- Accept invitation through Google for matching email.
- Invitation Google mismatch shows a generic refusal.

## Acceptance Criteria

1. Exactly two OAuth REST routes exist: start and callback.
2. All OAuth starts use the REST start route; no GraphQL start/sign-in
   mutation exists.
3. OAuth state is server-side, short-lived, and atomically single-use.
4. OAuth cookies use the documented attributes and are cleared on callback
   success and failure.
5. Google ID tokens are validated for signature, issuer, audience/azp,
   nonce, expiry, issued-at bounds, subject, email, and email verification
   where required.
6. `providerAccountId` is Google `sub`; email is never used as the
   identity lookup key.
7. Unauthenticated callbacks never silently merge Google into an existing
   password account.
8. Signed-in account linking enforces verified matching email and duplicate
   identity protection.
9. Invitation acceptance via Google enforces normalized email match.
10. Disconnect protection prevents last-identity and sole-owner/no-password
    lockout.
11. Sessions issued through OAuth use the existing session helper and
    cookie shape.
12. Google avatar import is best-effort, post-transaction, SSRF-aware, and
    uses a server-side storage helper rather than browser presigned upload.
13. Account Google tab, login/register buttons, invitation button, generic
    callback failure handling, and i18n are implemented.
14. Security emails for link/unlink are enqueued and tested.
15. CSP rollout is documented as report-only first and not forced into the
    core OAuth PR.
16. No Calendar, Microsoft/Apple/GitHub, SAML/SSO, TOTP, magic-link, or
    account-email-change behavior is introduced.

## Rollout Notes

- Google OAuth requires Google Cloud Console client configuration with the
  exact `GOOGLE_OAUTH_REDIRECT_URI`.
- Dashboard Google buttons are always visible; configure Google credentials
  before deploying this feature to production.
- Monitor `auth.oauth_callback_rejected` by coarse reason after launch.
- Keep CSP report-only first if CSP work is implemented alongside or soon
  after OAuth. Enforce only after reports are clean.
- Run a cleanup job or manual SQL process for expired `oauth_states` before
  production volume grows; callback security does not depend on cleanup.

## Remaining Open Questions

1. **CSP ownership.** Should CSP report-only implementation be pulled into
   the OAuth epic or kept in a standalone security hardening PR?
   Recommendation: standalone PR unless operations explicitly wants the
   OAuth team to own it.
