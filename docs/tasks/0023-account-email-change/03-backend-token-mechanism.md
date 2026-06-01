# 03. Backend token mechanism

## Goal

Reuse 0017's verification token helper for the confirmation
token. Implement a separate HMAC cancel-token mechanism for the
old-email Cancel link.

## Dependencies

- Task 02 (schema).
- 0017 shipped (verification token helper).

## Scope

### Confirmation token

Reuse `generateEmailVerificationToken` /
`hashEmailVerificationToken` from 0017. The
`email_change_requests.token_hash` column holds the same shape as
`email_verifications.token_hash`.

### Cancel token

New env var: `EMAIL_CHANGE_CANCEL_TOKEN_SECRET` (required at
boot). Document in `apps/api/.env.example`.

`apps/api/src/modules/auth/helpers/email-change-cancel-token.ts`:

```ts
export function generateEmailChangeCancelToken(requestId: string): string {
  return base64url(hmacSha256(env.EMAIL_CHANGE_CANCEL_TOKEN_SECRET, requestId));
}

export function verifyEmailChangeCancelToken(token: string, requestId: string): boolean {
  const expected = generateEmailChangeCancelToken(requestId);
  return constantTimeEqual(token, expected);
}
```

The cancel token is deterministic (re-derivable from request id);
the secret prevents forgery. Acceptable because the effect is
bounded — cancel a pending request.

### Repository

In `apps/api/src/db/repositories/email-change-requests.ts`:

- `insert({ userId, oldEmail, newEmail, tokenHash, expiresAt, requestedIp?, requestedUserAgent? }): Promise<EmailChangeRequestRow>`.
- `supersedeForUser(userId): Promise<void>` — sets
  `superseded_at = now()` on all unconsumed-uncancelled-
  unsuperseded rows for the user.
- `findActiveForUser(userId): Promise<EmailChangeRequestRow | null>` — returns the user's currently-active row.
- `findByHash(tokenHash): Promise<EmailChangeRequestRow | null>` —
  for confirm.
- `findById(id): Promise<EmailChangeRequestRow | null>` — for
  cancel.
- `consume(id): Promise<EmailChangeRequestRow | null>` — conditional
  update.
- `cancel(id): Promise<EmailChangeRequestRow | null>` — conditional
  update.

## Non-scope

- Mutations (tasks 04–06).

## Implementation Notes

- The 0017 helper is reused so secret rotation handling is
  consistent.
- The cancel token's role is narrow: only cancel a specific
  request. Mandatory-type token semantics don't apply.

## Likely Files / Modules

- `apps/api/src/modules/auth/helpers/email-change-cancel-token.ts` (new)
- `apps/api/src/db/repositories/email-change-requests.ts` (new)
- `apps/api/src/app/config.ts` (env var)
- `apps/api/.env.example` (env var)

## Acceptance Criteria

- Cancel token round-trip works (HMAC sign + verify).
- Repo methods compile.

## Test Expectations

- Unit tests in task 08.

## Permission / Security Notes

- The cancel-token effect is bounded; secret rotation invalidates
  outstanding cancel links (acceptable — TTL is 24h).
- Timing-safe comparison prevents timing attacks on verification.

## Activity Logging Notes

- N/A.

## Handoff Notes

- Task 04 uses these helpers.
