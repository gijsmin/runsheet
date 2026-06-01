# 06. Unsubscribe Token And Route

## Objective

Add signed unsubscribe tokens and public confirmation/submit routes for
configurable email types.

## Dependencies

- Task 02.
- Task 03.

## Files Likely Touched

- `apps/api/src/modules/email/unsubscribe/token.ts` (new)
- `apps/api/src/modules/email/unsubscribe/token.test.ts` (new)
- `apps/api/src/modules/email/routes/unsubscribe-route.ts` (new)
- `apps/api/src/modules/email/routes.ts` (new, if composing email routes)
- `apps/api/src/core/http/routes.ts`
- `apps/api/src/modules/email/config.ts`
- `apps/api/.env.example`

## Steps

1. Use `TOKEN_SECRET` from API config for unsubscribe token signing.
2. Add `MAIL_PUBLIC_API_ORIGIN` to email config for absolute public API
   unsubscribe links.
3. Require both values in production, with dev-only fallbacks where local
   conventions permit.
4. Implement token creation:
   - `payloadPart = base64url(JSON.stringify(payload))`
   - `signaturePart = base64url(HMAC_SHA256(secret, payloadPart))`
   - `token = payloadPart + "." + signaturePart`
5. Payload shape is `{ "v": 1, "uid": "<user-id>", "type":
   "<stable-email-type>" }`.
6. Verify against the exact received payload part, not a reserialized
   payload.
7. Use timing-safe comparison for signature verification.
8. Reject malformed tokens generically.
9. Reject unknown and mandatory email types generically.
10. Reject missing users generically.
11. Never log raw tokens.
12. Add public routes:
    - `GET /email/unsubscribe?token=...` renders generic confirmation
      without changing preferences.
    - `POST /email/unsubscribe?token=...` applies the unsubscribe.
13. On valid configurable POST token, idempotently upsert
    `enabled = false`.
14. Return generic success/failure copy without disclosing which
    validation condition failed.
15. Apply route-level rate limiting where current Fastify helpers make
    that practical.
16. Do not create an opaque-token table for MVP.

## Tests

Run targeted tests added in this task, for example:

- `pnpm --filter @runsheet/api test -- unsubscribe`

Required cases:

- Valid configurable token disables exactly that type.
- GET confirmation does not disable preferences.
- Reusing a valid token is idempotent.
- Malformed token is rejected generically.
- Unknown type is rejected generically.
- Mandatory type is rejected generically.
- Missing user is rejected generically.
- Verification signs the exact payload part.
- Signature compare uses timing-safe verification.

## Acceptance Criteria

- `TOKEN_SECRET` is the only unsubscribe token signing secret.
- Tokens are signed payloads, not raw HMAC digests.
- Mandatory types cannot be unsubscribed.
- No raw token appears in logs.
- No activity log row is written.

## Non-Goals

- Token expiry.
- Persisted opaque unsubscribe-token table.
- Authenticated preference UI.
- Email footer rendering.
