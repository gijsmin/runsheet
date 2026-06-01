# 03. Backend `requestEmailVerification` + `verifyEmail` mutations

## Goal

Expose the two GraphQL mutations, privacy-safe verify response, rate
limits, and token/outbox invariant for email verification.

## Dependencies

- Task 02 (token helper + repo).

## Scope

### SDL

`SuccessResponse` already exists in `apps/api/schema/auth.schema.graphql`
and is reused for `requestEmailVerification`. Do not add a new
acknowledgement type and do not duplicate `SuccessResponse`; only add
the new mutation field and `VerifyEmailPayload`.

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

Run root `pnpm codegen` and `pnpm codegen:check` after SDL edit; commit
generated artifacts per repo convention.

### `requestEmailVerification` resolver

1. `requireAuth(ctx)`.
2. Add `RequestEmailVerification` / `requestEmailVerification` to the
   existing auth GraphQL rate-limit detector by both operation name and
   mutation field name, matching the current anonymous-document
   detection pattern.
3. Enforce verification-specific resend limits in resolver/helper logic:
   default 5 per user per hour and 20 per IP per hour, configurable via
   env. Return `RATE_LIMITED`.
4. If `users.email_verified_at IS NOT NULL`, return `{ success: true }`
   no-op.
5. In one transaction:
   - `supersedeForUser(ctx.user.id)`.
   - Generate raw token; compute 24-char HMAC hash.
   - Insert row; on global `token_hash` unique collision, retry token
     generation a bounded number of times.
   - Enqueue `system.email_verification.v1` through 0010 with
     `firstName`, absolute `verifyUrl`, and `expiresAt`.
   - Use only the transaction-scoped `repos` from
     `ctx.db.transaction(async ({ repos }) => ...)`.
   - Do not pass a `dedupeKey`; each raw verification token must render
     into its own outbox row.
6. If render/encrypt/outbox insert fails, roll back token creation and
   superseding changes. Log only safe metadata and let existing error
   masking handle the client response. No active token without a matching
   successfully enqueued outbox row may remain.
7. Return `{ success: true }`.

### `verifyEmail(token)` resolver

1. Auth is **optional**.
2. Validate token format: exactly 24 base64url characters. Missing or
   malformed tokens return generic `INVALID_INPUT`.
3. Apply a separate token-submit/IP throttle using
   `EMAIL_VERIFICATION_VERIFY_ATTEMPTS_PER_IP_PER_HOUR` code constant or the existing
   auth mutation detector. Do not reuse the resend bucket. Rate-limit
   responses return `RATE_LIMITED` without confirming token validity.
4. Hash the input token; `findByHash`.
5. If null / expired / consumed / superseded: generic `INVALID_INPUT`.
6. If the user's current email no longer matches
   `email_at_request_time`: generic `INVALID_INPUT`.
7. In a transaction:
   - `consumeIfActive(row.id)` — conditional update; returns null if
     someone won the race.
   - If consume succeeded: update `users.email_verified_at = consumed_at`
     only when the existing value is null. Already-verified rows keep
     their existing timestamp.
8. Return `{ success: true, user }`, where `user` is the refreshed user
   only if `ctx.user?.id` matches the token's `user_id`; otherwise
   return `user: null`.

### Errors

- `INVALID_INPUT` for any token-related failure (generic; no
  enumeration leak), including malformed, missing, expired, consumed,
  superseded, email-mismatched, nonexistent, and replayed links.
- `RATE_LIMITED` for rate-limit hits.

### Structured logs

- `auth.email_verification_requested` — user_id, hashed email /
  recipient hash, template key, request_ip if allowed by existing
  redaction, and coarse enqueue status/reason.
- `auth.email_verified` — user_id, verified_at, time_to_verify_seconds.

Never log raw email, raw token, token hash, raw verification URL,
GraphQL variables, rendered body, or plaintext recipient address.
Do not log raw `err` objects from render/encrypt/outbox failures unless
tests prove nested body, recipient, token, and URL redaction is safe.

## Non-scope

- Register hook (task 04).
- Dashboard wiring (tasks 06 and 07).

## Implementation Notes

- The `user.emailVerifiedAt` field is added to the `User` type and
  fragment; downstream UpdateMeMutation responses include it
  automatically.
- The outbox enqueue uses the existing `enqueueEmail` helper from
  0010; no new template needed (`system.email_verification.v1`
  already exists).
- The URL in the email is the public dashboard/app origin +
  `/verify-email?token=...`.
- Use `buildEmailVerifyUrl` for URL construction.
- First-name fallback for the email template: profile `firstName`,
  then first token of the best display name, then generic `"there"`
  copy.
- Do not add recipient email, raw token, or alternate URL fields to the
  email template payload. Ensure `firstName` is non-empty.

## Likely Files / Modules

- `apps/api/schema/auth.schema.graphql` (extend Mutation)
- `apps/api/src/modules/auth/mutations/request-email-verification.ts` (new)
- `apps/api/src/modules/auth/mutations/verify-email.ts` (new)
- `apps/api/src/core/http/rate-limit.ts` (add operation detection)
- `apps/api/src/modules/auth/helpers/security-email.ts` or a focused
  verification-email helper (reuse `enqueueEmail`)
- `apps/api/generated/` (regenerated)

## Acceptance Criteria

- Both mutations exist with documented authorization, validation,
  and behavior.
- `requestEmailVerification` uses `SuccessResponse`.
- `verifyEmail` returns `{ success, user }` and never leaks profile
  data to anonymous or mismatched signed-in callers.
- Generic `INVALID_INPUT` for all token-related failures.
- `RATE_LIMITED` for rate-limit hits.
- Per-user and per-IP resend buckets are separate from the
  verify-token-submit throttle.
- No active token exists without a successfully enqueued email.

## Test Expectations

- Backend tests in task 08.

## Permission / Security Notes

- No new permission keys.
- Token mechanism prevents enumeration: invalid / expired / used
  tokens return the same error code and public copy.

## Activity Logging Notes

- Structured logs only; no activity_log rows.

## Handoff Notes

- Task 04 wires the auto-send at registration.
- Tasks 06 and 07 wire the dashboard.
