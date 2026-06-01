# 04. Backend `requestEmailChange` mutation

## Goal

Expose the `requestEmailChange` GraphQL mutation. Inserts a
pending request row, supersedes any prior active row, enqueues two
emails (verification to new, security notification to old).

## Dependencies

- Task 03 (token helpers + repo).

## Scope

### SDL

```graphql
type EmailChangeRequest {
  id: ID!
  newEmail: String!
  expiresAt: DateTime!
  createdAt: DateTime!
}

extend type User {
  pendingEmailChange: EmailChangeRequest
}

type RequestEmailChangePayload {
  request: EmailChangeRequest!
}

extend type Mutation {
  requestEmailChange(newEmail: String!): RequestEmailChangePayload!
}
```

Run `pnpm codegen`.

### Resolver

1. `requireAuth(ctx)`.
2. Rate-limit per `(user_id, IP)` via new bucket
   `email_change_request` (default 3 per user per day, 10 per IP
   per day).
3. Normalize `newEmail`; validate format (max 254 chars).
4. Reject if `newEmail` matches current `users.email` with
   `INVALID_INPUT`.
5. Reject if another user's `users.email` matches the normalized
   new email (regardless of `email_verified_at`) — recommended
   uniqueness rule per spec Open Question #1. `EMAIL_TAKEN`.
6. In a transaction:
   - `supersedeForUser(ctx.user.id)`.
   - Generate confirmation token (reusing 0017 helper).
   - Insert new `email_change_requests` row with `old_email =
     ctx.user.email`, `new_email = normalizedEmail`, `token_hash`,
     `expires_at = now() + 24h`.
7. Best-effort enqueue two emails:
   - To `new_email`:
     `system.email_verification.v1` (reused from 0017) with
     confirmation URL
     `${dashboardOrigin}/verify-email?intent=email_change&token=<raw>`.
   - To `old_email`:
     `system.email_change_requested` with cancel URL
     `${apiOrigin}/auth/email-change/cancel?token=<cancelToken>&request_id=<id>`.
8. Enqueue failure logs structured warning; does NOT roll back.
9. Return `{ request }`.

`User.pendingEmailChange` field resolver: returns the user's
currently active row (or null).

### Structured logs

- `auth.email_change_requested` — fields: `user_id`,
  `old_email_hash`, `new_email_hash`, `request_ip`.

## Non-scope

- `confirmEmailChange` (task 05).
- `cancelEmailChange` (task 06).
- Email templates (task 07).
- Dashboard wiring (task 09).

## Implementation Notes

- The two emails are best-effort; the request can succeed even if
  email delivery fails. The user can retry via the
  in-app cancel + new request flow.
- The pending-state is exposed via `User.pendingEmailChange` so
  the dashboard's bootstrap query carries it forward.

## Likely Files / Modules

- `apps/api/schema/auth.schema.graphql` (extend)
- `apps/api/src/modules/auth/mutations/request-email-change.ts` (new)
- `apps/api/src/modules/users/resolvers.ts` (extend with
  `pendingEmailChange` field resolver)

## Acceptance Criteria

- Mutation exists with documented authorization, validation,
  rate-limit behavior.
- Prior active rows superseded.
- Two emails enqueued best-effort.
- Pending state exposed via `User.pendingEmailChange`.

## Test Expectations

- Tests in task 08.

## Permission / Security Notes

- No new permission keys.
- New email's uniqueness check at request time prevents
  enumeration via duplicate requests.

## Activity Logging Notes

- Structured logs only.

## Handoff Notes

- Task 05 confirms; task 06 cancels; task 09 wires UI.
