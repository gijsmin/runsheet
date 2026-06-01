# 02. OAuth Config, Env, And CSP

## Objective

Add Google OAuth configuration, dependency setup, and CSP rollout
documentation.

## Dependencies

- Task 00.

## Files Likely Touched

- `apps/api/package.json`
- `pnpm-lock.yaml`
- `apps/api/.env.example`
- `apps/api/src/app/config.ts`
- `apps/api/src/app/config.integration.test.ts`
- `docs/dev/auth.md`
- Optional, if CSP ownership is pulled in: `apps/api/src/app/build-app.ts`
  and `apps/api/src/app/build-app.integration.test.ts`

## Steps

1. Install `arctic` in `@runsheet/api` with `pnpm --filter @runsheet/api add arctic`.
2. Add env parsing in `apps/api/src/app/config.ts`:
   - `GOOGLE_CLIENT_ID`.
   - `GOOGLE_CLIENT_SECRET`.
   - `GOOGLE_OAUTH_REDIRECT_URI`.
   - `TOKEN_SECRET` for OAuth state and cookie subkey derivation.
   - OAuth state TTL default `600` as a code constant.
   - Avatar fetch timeout default `5000` as a code constant.
3. Production validation:
   - Require non-empty client id, client secret, redirect URI, and
     `TOKEN_SECRET` in production.
   - Validate redirect URI as `https:` except localhost development URLs.
4. Local/test behavior:
   - OAuth routes are always registered; local/test may use dev-only
     placeholder credentials so unrelated development and tests can boot.
   - Tests may provide deterministic env values through existing config test
     setup.
5. Document Google Cloud Console requirements in `docs/dev/auth.md`:
   - exact callback URI match,
   - scopes `openid email profile`,
   - no Calendar scopes.
6. CSP decision:
   - If CSP is not owned here, document report-only-first rollout notes and
     leave Helmet `contentSecurityPolicy: false` unchanged.
   - If CSP is owned here, add report-only CSP first and keep enforcement for
     a later PR. Include Google auth endpoints only where browser CSP truly
     needs them.

## Tests

- `pnpm --filter @runsheet/api test -- config.integration.test.ts`
- If CSP code changes: `pnpm --filter @runsheet/api test:integration -- build-app.integration.test.ts`
- `pnpm --filter @runsheet/api typecheck`

## Acceptance Criteria

- OAuth env is parsed only in `apps/api/src/app/config.ts`.
- Production cannot boot with missing required Google OAuth secrets.
- Local development can boot without real Google credentials, but real Google
  sign-in requires configuring them.
- `arctic` is available to API code.
- CSP is either explicitly deferred to standalone report-only work or
  implemented as report-only, not enforced.
- No DB schema, GraphQL SDL, or dashboard buttons are added here.

## Non-Goals

- Implementing OAuth state or token verification.
- Adding dashboard OAuth buttons.
- Adding Calendar or Google API scopes beyond OpenID profile data.
