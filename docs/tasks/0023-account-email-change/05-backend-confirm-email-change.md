# 05. Backend `confirmEmailChange` mutation

## Goal

Expose the `confirmEmailChange` GraphQL mutation. Atomically
updates `users.email`, `auth_identities.email`,
`auth_identities.providerAccountId`, sets
`users.email_verified_at = now()`, and revokes ALL sessions.

## Dependencies

- Task 04 (request flow).

## Scope

### SDL

```graphql
type ConfirmEmailChangePayload {
  user: User!
}

extend type Mutation {
  confirmEmailChange(token: String!): ConfirmEmailChangePayload!
}
```

### Resolver

1. Authentication is **optional**. The token proves ownership of
   the new email.
2. Hash the input token; `findByHash`.
3. If null / expired / consumed / cancelled / superseded:
   `INVALID_TOKEN`.
4. Re-check uniqueness: if any other user has claimed the same
   `new_email` since the request, return `EMAIL_TAKEN` (race
   protection).
5. In a transaction:
   - `consume(row.id)` — conditional update; returns null if
     someone won the race.
   - If consume succeeded:
     - `UPDATE users SET email = $new_email, email_verified_at = now() WHERE id = $user_id`.
     - `UPDATE auth_identities SET email = $new_email, provider_account_id = $normalizedNewEmail WHERE user_id = $user_id AND provider = 'password'`.
     - Revoke all sessions: `repos.authSessions.revokeAllForUser(userId)`.
     - Clear auth cookies on the response (`rs_access`,
       `rs_refresh`, `rs_csrf` from 0021).
6. Best-effort enqueue two confirmation emails:
   - To `new_email`: `system.email_change_confirmed.v1` — success
     copy with sign-in CTA.
   - To `old_email`: `system.email_change_confirmed.v1` — "Your
     account email was changed to {new_email}" security notice.
7. Return `{ user }` (the refreshed row — though the user is
   signed out and will need to re-login).

### Structured logs

- `auth.email_change_confirmed` — fields: `user_id`,
  `old_email_hash`, `new_email_hash`, `sessions_revoked_count`.

### Google identity divergence (default: preserve)

Per spec Decisions Applied default, do NOT force-disconnect a
Google identity if the Google email no longer matches. The
divergence is surfaced informationally in the dashboard
(task 09).

## Non-scope

- `requestEmailChange` (task 04).
- `cancelEmailChange` (task 06).
- Email templates (task 07).
- Dashboard wiring (task 09).

## Implementation Notes

- The atomic update of users + auth_identities is critical: a
  partial update would break login.
- Session revocation matches 0011's reset-password behavior; the
  user is forced to re-sign-in with the new email.
- Cookie clearing on the response prevents the current browser
  from continuing to think it's authenticated.

## Likely Files / Modules

- `apps/api/schema/auth.schema.graphql` (extend)
- `apps/api/src/modules/auth/mutations/confirm-email-change.ts` (new)

## Acceptance Criteria

- Mutation exists with documented behavior.
- Atomic update of all four columns (users.email,
  auth_identities.email, auth_identities.provider_account_id,
  users.email_verified_at).
- Sessions revoked.
- Auth cookies cleared.
- Race-condition: another user claims the email between request
  and confirm → `EMAIL_TAKEN`.

## Test Expectations

- Tests in task 08.

## Permission / Security Notes

- Token-proven; auth optional.
- Atomic update prevents inconsistent auth-identity state.
- Session revocation is comprehensive (all sessions, not just
  current).

## Activity Logging Notes

- Structured logs only.

## Handoff Notes

- Task 09 builds the landing-route UI on top.
