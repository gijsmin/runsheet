# 04. Google OAuth Start And Callback Routes

## Objective

Add the two REST routes that own the browser redirect flow:
`GET /auth/oauth/google/start` and
`GET /auth/oauth/google/callback`. This task wires validation and
dispatch boundaries; task 05 fills the sign-in/sign-up/link outcomes.

## Dependencies

- Task 03.

## Files Likely Touched

- `apps/api/src/modules/auth/routes.ts`
- `apps/api/src/modules/auth/routes/google-oauth-start.ts` (new)
- `apps/api/src/modules/auth/routes/google-oauth-callback.ts` (new)
- `apps/api/src/modules/auth/oauth/google-client.ts` (new)
- `apps/api/src/modules/auth/oauth/redirects.ts` (new)
- `apps/api/src/modules/auth/routes/*.integration.test.ts`
- `apps/api/src/core/http/routes.integration.test.ts`

## Steps

1. Register two route plugins through `apps/api/src/modules/auth/routes.ts`.
2. Start route:
   - Return a generic disabled response or redirect when OAuth is disabled.
   - Validate `intent`, optional `invitation_token`, and optional `next`.
   - Require a valid current session for `intent=link`.
   - Hash invitation token for `intent=invitation_accept`.
   - Create OAuth state row and state cookie.
   - Redirect to Google's authorization endpoint using `arctic`, scopes
     `openid email profile`, PKCE `S256`, state, and nonce.
3. Callback route:
   - Handle Google `error` query generically.
   - Require `code` and `state`.
   - Read/decrypt the OAuth cookie and clear it on every exit path.
   - Timing-safe compare query state to cookie state.
   - Consume the server-side state row before code exchange.
   - Exchange the code using the PKCE verifier and exact redirect URI.
   - Verify the ID token with task 03's verifier.
   - Call a narrow dispatcher function whose implementation is completed in
     task 05 and task 10.
4. Error handling:
   - Public response is generic.
   - Structured log records only coarse `reason_code`, provider, and
     intent when known.
5. Ensure no CSRF double-submit header is required for these GET routes.

## Tests

- `pnpm --filter @runsheet/api test:integration -- google-oauth`

Required route cases:

- Start with `intent=sign_in` creates state and redirects.
- Start with `intent=link` rejects without session.
- Start with `intent=link` persists the session user id.
- Start with invalid intent rejects.
- Callback missing cookie clears cookie and fails.
- Callback missing DB state clears cookie and fails.
- Callback replay fails after first consume.
- Callback with Google `error` clears cookie and fails generically.
- Callback does not require `X-CSRF-Token`.

## Acceptance Criteria

- Exactly two OAuth REST routes are registered.
- No separate state route exists.
- No GraphQL OAuth start/sign-in mutation exists.
- State is consumed before token exchange.
- Callback failure clears `rs_oauth_state`.
- Routes are behind the configured OAuth enablement behavior.

## Non-Goals

- Implementing all sign-in/sign-up/link/invitation outcomes.
- Dashboard buttons.
- Avatar import.
