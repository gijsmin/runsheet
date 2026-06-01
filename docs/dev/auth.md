# Authentication

Cookie-based session auth for the dashboard. No tokens are visible to JavaScript; the GraphQL surface does not carry token payloads.

## Cookie model

| Cookie | Purpose | HttpOnly | Secure | SameSite | Signed | Path | Lifetime |
|---|---|---|---|---|---|---|---|
| `rs_access` | Access JWT (HS256, `audience: "access"`, sid + sub claims) | yes | prod-only | lax | no | `/` | `ACCESS_TOKEN_TTL_SECONDS` minus ~10 s skew margin |
| `rs_refresh` | Opaque 32-byte refresh token | yes | prod-only | lax | yes (`TOKEN_SECRET`) | `/auth/refresh` | `REFRESH_TOKEN_TTL_SECONDS` (30 days) |
| `rs_csrf` | Double-submit CSRF token echoed as `X-CSRF-Token` | no | prod-only | lax | no | `/` | Bootstrapped on `GET /auth/csrf`; rotated on login + refresh |

The refresh cookie's path narrows it to `POST /auth/refresh`. Normal GraphQL requests receive only the access cookie. Logout currently has both a GraphQL adapter (`logout`) and a REST adapter (`POST /auth/logout`); both identify the session via the access JWT's `sid` claim (signature-verified, ignoring expiry), revoke the session when present, and emit cookie-clearing headers for both cookies.

Stored server-side:

- The refresh token is **hashed** as `hmacSha256(TOKEN_SECRET, raw)` and persisted in `auth_sessions.refresh_token_hash` (unique index — reuse is structurally impossible).
- Sessions are the source of truth for revocation. `logout` sets `revoked_at`. Auth loading rejects revoked or expired sessions.

## Approved CSRF hardening target (spec 0021)

Spec [0021-csrf-hardening.md](../specs/0021-csrf-hardening.md) is now
approved and defines the CSRF hardening plan that follows the current
cookie model:

- `GET /auth/csrf` is the bootstrap endpoint. The dashboard must await
  it before any anonymous `POST /graphql`.
- The browser will receive a non-HttpOnly `rs_csrf` cookie and echo it
  in the `X-CSRF-Token` header on unsafe requests that are not exempt.
- The initial exact unsafe-method exemption list is
  `/auth/refresh`, `/auth/logout`, and `/webhooks/stripe`.
- `/auth/refresh` remains protected by the signed refresh cookie and the
  origin allow-list even though it is CSRF-exempt.
- `/auth/logout` remains origin-checked even though it is CSRF-exempt.
- OAuth routes stay as `GET` routes and are not added to the
  unsafe-method exemption list.
- `CSRF_MODE` is a code-level constant, not an env var. The first
  implementation PR keeps it at `"report-only"` while the dashboard
  bootstrap and header attachment are monitored.

## Token lifecycle

### Login / register
1. On a fresh anonymous load, the dashboard first awaits `GET /auth/csrf` so the browser has an `rs_csrf` cookie before any anonymous `POST /graphql`.
2. Client calls the `login` / `register` GraphQL mutation.
3. Server verifies credentials, creates an `auth_sessions` row, signs an access JWT (10 min TTL), generates an opaque refresh token, and stores its HMAC hash.
4. Server sets `rs_access` (Path=/), `rs_refresh` (Path=/auth/refresh), and a fresh non-HttpOnly `rs_csrf` cookie and returns `{ success: true }`.
5. Frontend hook (`useLogin` / `useRegister`) refetches `AppBootstrapQuery` with `requestPolicy: "network-only"` to populate the urql cache with the authenticated viewer.

### Normal GraphQL request
1. Browser includes the `rs_access` cookie (`credentials: "include"`). The refresh cookie is scoped to `/auth/refresh` and is not sent to `/graphql`.
2. The dashboard reads `rs_csrf` and attaches `X-CSRF-Token` on every GraphQL operation because `/graphql` is POST-only.
3. API CSRF middleware validates the cookie/header pair for unsafe, non-exempt requests before the request reaches GraphQL.
4. GraphQL context reads `rs_access`, verifies the JWT, loads the session row, and attaches `user` + `session` to the resolver context.
5. Resolvers gate by `requireAuth(ctx)` / `requirePermission(ctx, key)` from `core/graphql/guards.ts`. `me` itself calls `requireAuth` and throws `UNAUTHENTICATED` rather than returning null.

### Expired access token
1. Server returns `extensions.code === "UNAUTHENTICATED"` for the operation that needed auth.
2. `@urql/exchange-auth` intercepts the error, calls `POST /auth/refresh` with `credentials: "include"`.
3. `POST /auth/refresh` is CSRF-exempt for availability, but it still requires the origin allow-list and the signed refresh cookie.
4. Server reads the refresh cookie, looks up the session by hash, rotates the refresh token (new hash + new expiry), signs a new access JWT, rotates `rs_csrf`, sets the cookies again, and returns `{ success: true }`.
5. urql retries the original operation, which now succeeds.

### Refresh failure
1. The refresh endpoint returns 401 and emits `Set-Cookie` headers that clear `rs_access`, `rs_refresh`, and `rs_csrf`.
2. urql surfaces the original `UNAUTHENTICATED` to the caller.
3. `AppBootstrap` resolves to `{ status: "unauthenticated" }`. The index route redirects to `/login`.

### Logout
1. Client may execute the `logout` GraphQL mutation or call `POST /auth/logout` (`credentials: "include"`). The dashboard currently uses the GraphQL mutation.
2. `POST /auth/logout` is CSRF-exempt for availability, but it remains protected by the origin allow-list.
3. Server reads `rs_access`, verifies its signature (ignoring `exp`), and revokes the identified session by setting `auth_sessions.revoked_at`. If the cookie is missing or the signature fails, the server still clears cookies and returns `{ success: true }` — logout is idempotent.
4. Server emits `Set-Cookie` headers clearing `rs_access`, `rs_refresh`, and `rs_csrf`. REST logout can clear the refresh cookie even though the browser does not send that cookie to `/auth/logout`.
5. Frontend `useLogout` refetches `AppBootstrap` (now unauthenticated) and navigates to `/login`.

### Session management
- 0012 exposes `myActiveSessions`, `revokeSession`, and `revokeAllOtherSessions` over GraphQL for the account Sessions tab. See `docs/specs/0012-session-management.md`.
- `myActiveSessions` returns only the caller's active, non-expired sessions and does not expose refresh token material or internal ownership fields.
- `revokeSession` revokes one caller-owned active session. If the current session is revoked through the API, the server clears both auth cookies.
- `revokeAllOtherSessions` revokes active sessions for the caller except the current session.

### Password reset
1. Client calls `requestPasswordReset`; the server always returns `{ success: true }` and never exposes whether an account exists.
2. For password-identity accounts, the server creates a `password_resets` row with only the HMAC token hash persisted, supersedes previous active reset rows, and enqueues a reset email through encrypted sensitive outbox content.
3. Client opens `/reset-password?token=...` and calls `resetPassword` with a new password.
4. Server atomically consumes the reset token, updates the password hash, revokes every session for the user, clears auth cookies defensively, and does not auto-login the user.

### Password change / session invalidation
- `changePassword` requires an authenticated session, verifies the current password, updates the password hash, revokes all other sessions, and keeps the current session active.
- The dashboard checkbox text is "Sign out of other devices"; current-session logout remains available through logout/session-management surfaces, not password change.

### Google OAuth / social sign-in
Google OAuth is always available once spec 0018 ships; there is no
server-side or public dashboard feature flag. Production boot requires
`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_OAUTH_REDIRECT_URI`, and
`TOKEN_SECRET`. Local/test environments may use dev-only placeholders so
unrelated development and tests can boot, but real Google sign-in requires a
Google Cloud OAuth client whose redirect URI exactly matches
`GET /auth/oauth/google/callback`.

The OAuth REST surface is exactly:

- `GET /auth/oauth/google/start`
- `GET /auth/oauth/google/callback`

All OAuth starts, including account linking, use the REST start route. GraphQL
does not expose a Google OAuth start/sign-in mutation; it only exposes
`User.googleIdentity` and `disconnectGoogleIdentity`.

OAuth state is server-side, short-lived, and atomically single-use. The browser
also receives an encrypted/authenticated HttpOnly state cookie scoped to
`/auth/oauth/google`; the callback consumes the DB state row before exchanging
the Google code and clears the cookie on every success or failure path.

Google identity lookup uses Google `sub`, never email. Unauthenticated Google
login is not silently merged into an existing password account. Users with an
existing password account must sign in first and connect Google from account
settings. Google sign-up, signed-in linking, and invitation acceptance require
`email_verified=true`; existing Google identity sign-in by `sub` does not.

Scopes are limited to `openid email profile`. Runsheet does not store Google
access tokens or refresh tokens. Google identity linked/unlinked notifications
are mandatory security emails. Google avatar import is best-effort after the
user/identity/session transaction commits, is SSRF-aware, and does not persist
the Google picture URL.

## Frontend auth flow

`AppBootstrapQuery` is the single source of client auth state:

```graphql
query AppBootstrap {
  me { ...UserFields }
  myWorkspaces { ...WorkspaceMembershipSummary }
}
```

The `useAppBootstrap()` hook returns a discriminated union:

```ts
type AppBootstrapState =
  | { status: "loading" }
  | { status: "authenticated"; me; memberships }
  | { status: "unauthenticated" };
```

- `loading` covers the initial fetch. Routes show a spinner instead of redirecting.
- `unauthenticated` is set when the bootstrap query surfaces `UNAUTHENTICATED` after `authExchange` has tried to refresh.
- `authenticated` carries the current user and the workspace memberships.

Spec 0021 adds an earlier transport bootstrap step before the GraphQL
bootstrap query for anonymous sessions: `GET /auth/csrf` must complete
before the dashboard sends anonymous `POST /graphql`.

The urql client at `apps/dashboard/src/lib/urql-client.ts`:

- Sends `credentials: "include"` on every fetch.
- Sits behind `authExchange` from `@urql/exchange-auth`. The exchange triggers `POST /auth/refresh` on `UNAUTHENTICATED` and retries the failing operation. It does not handle `FORBIDDEN` (those errors surface directly).
- Today it does not read cookies in JS. Spec 0021 narrows that rule by
  allowing JS to read only the future non-HttpOnly `rs_csrf` cookie for
  double-submit CSRF protection; auth cookies remain HttpOnly.

`useLogin`, `useRegister`, and `useLogout` each refetch `AppBootstrapQuery` network-only after their respective server-side state change. urql's document cache is invalidated for that one query; on logout the user is navigated to `/login` before any other query reruns.

## Backend auth flow

- Cookies are **set** by `apps/api/src/modules/auth/mutations/{login,register}.ts` and `apps/api/src/modules/auth/routes/refresh.ts`.
- Cookies are **cleared** by `apps/api/src/modules/auth/mutations/logout.ts`, `apps/api/src/modules/auth/routes/logout.ts`, and `apps/api/src/modules/auth/routes/refresh.ts` (refresh clears on failure paths).
- Cookies are **read** by `apps/api/src/core/graphql/context.ts` (access cookie → JWT verify → session row), `apps/api/src/modules/auth/routes/refresh.ts` (refresh cookie → hash lookup), `apps/api/src/modules/auth/mutations/logout.ts`, and `apps/api/src/modules/auth/routes/logout.ts` (access cookie → signature-only verify → revoke).
- The cookie plumbing lives in `apps/api/src/modules/auth/helpers/cookies.ts`. Setters, clearers, and readers are paired and use exactly matching attributes per cookie name.
- CORS is configured with `credentials: true` and a strict allow-list from `DASHBOARD_ORIGIN`. No wildcard origin can be combined with credentialed cookies.

## Security notes

- **No JS-readable tokens.** Both cookies are HttpOnly, so XSS cannot exfiltrate them directly.
- **No tokens in GraphQL or REST payloads.** `login` / `register` / GraphQL `logout` return `SuccessResponse`; REST `refresh` and `logout` return `{ success: true }` (or 401 on refresh failure). Logs cannot leak tokens through response bodies.
- **Log redaction.** `req.headers.authorization`, `req.headers.cookie`, and `res.headers.set-cookie` are on the Pino redaction list in `packages/observability/src/redaction.ts`. Operation logging records `operationName` / `operationType` / `durationMs` only.
- **Refresh rotation.** Every successful refresh issues a new opaque token and overwrites `refresh_token_hash`. A stolen-and-reused refresh token fails immediately after a legitimate refresh.
- **Revocation.** Session-level. `revoked_at` is set by logout, password reset, password change, and 0012 session-management mutations. Auth loading rejects revoked sessions; refresh fails for revoked sessions.
- **UNAUTHENTICATED vs FORBIDDEN.** `UNAUTHENTICATED` (no session / invalid session) triggers a refresh attempt in the frontend. `FORBIDDEN` (authenticated but missing permission) does not — refresh does nothing about the user's permissions.
- **CSRF (current + approved target).** Current code enforces origin
  validation on unsafe methods (`POST`, `PUT`, `PATCH`, `DELETE`) in
  `apps/api/src/app/build-app.ts` against `env.dashboardOrigins`, with
  the existing unsubscribe and Stripe exceptions. Spec 0021 adds the
  approved double-submit target: `GET /auth/csrf` bootstrap, the
  `rs_csrf` cookie / `x-csrf-token` header pair, exact exemptions for
  `/auth/refresh`, `/auth/logout`, and `/webhooks/stripe`, and
  `CSRF_MODE = "report-only"` for the first implementation PR.

## CSRF + offline-queue compatibility

Future offline queue systems must treat CSRF as a send-time concern, not
an action-creation concern:

- Do not persist CSRF tokens, access tokens, refresh tokens, or auth
  cookies in queued payloads.
- Persist only the user intent, payload, client-generated idempotency
  key, and local metadata.
- On reconnect, the normal API client attaches the current CSRF header
  and cookies when it actually sends the queued request.
- If auth needs renewal, refresh first. Queued actions are not
  discarded merely because auth needs renewal.
- Server-side idempotency keys remain the protection against duplicate
  side effects during replay.

IndexedDB, service-worker retry, and sync-status UI remain future
event-mode work, not part of spec 0021.

## Known limitations

- **Multi-tab refresh race.** If two tabs hit `/auth/refresh` simultaneously with the same refresh cookie, exactly one wins and the other 401s. A `previous_refresh_token_hash` grace window (~30 s) is the planned mitigation.
- **CSRF rollout still pending implementation.** Spec 0021 is approved,
  but the repo is still on the current origin-check-only behavior until
  the implementation PRs land. PR-B starts with `CSRF_MODE =
  "report-only"` and must show successful `GET /auth/csrf` bootstrap,
  matching `X-CSRF-Token` headers on `POST /graphql`, logout
  availability, webhook raw-body preservation, bad-Origin refresh
  rejection, and production monitoring before enforcement is considered.
- **Refresh-token fingerprint binding deferred.** `/auth/refresh` accepts any valid `rs_refresh` cookie regardless of source IP, User-Agent, or device fingerprint. A stolen refresh cookie can be replayed against `/auth/refresh` until its 30-day TTL expires. Rotation on every refresh means a single replay invalidates the legitimate session and signs the original user out, which is a useful detection signal but not a prevention. An IP/UA fingerprint or device-bound key should land before exposing the API to non-dashboard browser clients.
- **`register` mutation leaks email enumeration.** A `register` call with an already-registered email returns `EMAIL_ALREADY_IN_USE` on `path: ["email"]`, which lets an attacker enumerate which emails have accounts. Mitigated by the `Register` rate-limit bucket but not eliminated. This is an intentional MVP UX tradeoff — signup flows traditionally tell users "this email is already in use" rather than emailing a confirmation link to the existing account. Revisit before opening signup to untrusted traffic; the enumeration-safe alternative is to always return success and route conflict resolution through email.
- **Rate limiting is auth-bucket based.** `@fastify/rate-limit` protects refresh and GraphQL auth mutations including login, register, password reset, password change, and session revocation. It is not a replacement for captcha or account lockout.
- **No CSP.** `@fastify/helmet` is registered with `contentSecurityPolicy: false`. Tracked separately.
- **No external API clients.** The dashboard is the only consumer; cookies suffice. If a non-browser client is ever needed it must use an API-key / OAuth-style mechanism rather than reusing browser session cookies.
