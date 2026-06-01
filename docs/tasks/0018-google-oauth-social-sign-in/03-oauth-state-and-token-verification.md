# 03. OAuth State And Token Verification

## Objective

Implement the security primitives for OAuth before any user flow uses
them: server-side one-time state, encrypted state cookie, Google ID-token
verification, and focused tests for replay and claim rejection.

## Dependencies

- Task 02.

## Files Likely Touched

- `apps/api/src/db/schema/oauth-states.ts` (new)
- `apps/api/src/db/schema/index.ts`
- `apps/api/src/db/repositories/oauth-states.repo.ts` (new)
- `apps/api/src/db/repositories/index.ts`
- `apps/api/src/db/migrations/**` (generated)
- `apps/api/src/modules/auth/oauth/state.ts` (new)
- `apps/api/src/modules/auth/oauth/cookie.ts` (new)
- `apps/api/src/modules/auth/oauth/google-token.ts` (new)
- `apps/api/src/modules/auth/oauth/types.ts` (new)
- `apps/api/src/modules/auth/oauth/*.test.ts`

## Steps

1. Add the `oauth_states` table described in spec 0018:
   - provider,
   - state hash,
   - nonce hash,
   - intent,
   - optional user id,
   - optional invitation token hash,
   - optional safe redirect path,
   - expiry,
   - consumed timestamp.
2. Generate a migration with `pnpm db:generate`.
3. Add repository methods:
   - `create(input)`.
   - `consumeByStateHash({ provider, stateHash, consumedAt })` with
     `consumed_at IS NULL AND expires_at > consumedAt`.
   - optional `deleteExpired({ now })` for operational cleanup.
4. Add helpers:
   - random state/nonce/PKCE verifier generation using 32 bytes base64url.
   - subkey derivation from `TOKEN_SECRET` so state/nonce HMAC and
     cookie encryption do not reuse the same raw key material.
   - HMAC hash helper for state and nonce.
   - PKCE `S256` code challenge helper.
   - safe redirect path parser matching dashboard `safeNextPath` behavior.
5. Add encrypted/authenticated `rs_oauth_state` cookie helpers:
   - set cookie with documented attributes,
   - read/decrypt/validate shape,
   - clear cookie with matching path/domain behavior.
6. Add Google ID-token verifier using `jose`:
   - remote JWKS cache,
   - issuer validation,
   - audience and `azp` validation,
   - expiry and issued-at tolerance,
   - nonce validation,
   - required `sub` and email claim parsing,
   - `email_verified` surfaced as a boolean.
7. Keep raw tokens, state, nonce, PKCE verifier, and Google subject out of
   logs and test snapshots.

## Tests

- `pnpm --filter @runsheet/api test -- oauth`
- `pnpm --filter @runsheet/api test:integration -- oauth-states`
- `pnpm db:check`

Required cases:

- State cookie round-trips and clears with the documented path.
- Expired/malformed cookie is rejected.
- State row consumes once; replay returns null.
- Missing state row returns null.
- Wrong nonce, wrong audience, wrong issuer, expired token, old/future
  `iat`, invalid `azp`, missing `sub`, missing email, and bad signature
  are rejected.
- Valid Google claims are normalized into a typed result.

## Acceptance Criteria

- State single-use is enforced by DB consume, not by cookie clearing alone.
- The verifier does not call Google's `tokeninfo` endpoint in production
  code.
- The helpers are reusable by task 04 without importing route code.
- Migration is generated, not handwritten.

## Non-Goals

- OAuth start/callback routes.
- User creation/linking decisions.
- Dashboard UI.
