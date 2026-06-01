# 06. Backend `cancelEmailChange` (in-app + REST cancel route)

## Goal

Expose `cancelEmailChange` GraphQL mutation (for signed-in
in-app cancel) and `GET /auth/email-change/cancel?token=...&request_id=...`
REST route (for old-email cancel link).

## Dependencies

- Task 04 (request flow).

## Scope

### GraphQL mutation

```graphql
type CancelEmailChangePayload {
  user: User!
}

extend type Mutation {
  cancelEmailChange: CancelEmailChangePayload!
}
```

Resolver:

1. `requireAuth(ctx)`.
2. Find the active request for `ctx.user.id` (via repo). If none,
   no-op (return user unchanged).
3. `cancel(row.id)`.
4. Best-effort enqueue `system.email_change_cancelled` (template
   defined in task 07) to the **new** email (informational).
5. Return refreshed user.

### REST route

`GET /auth/email-change/cancel?token=<cancelToken>&request_id=<id>`:

1. CSRF-exempt (no body; idempotent cancel via signed token).
   Add to 0021's exempt list if needed.
2. Read query params.
3. `findById(request_id)`. If null / consumed / cancelled /
   superseded / expired, render generic cancellation page (no
   detail leak).
4. `verifyEmailChangeCancelToken(token, request_id)`. On
   failure, render generic page.
5. `cancel(request_id)`.
6. Best-effort enqueue `system.email_change_cancelled` to the
   new email.
7. Render confirmation page: "Email change cancelled. Your
   account email is unchanged."

The route does NOT require authentication.

### Structured logs

- `auth.email_change_cancelled` — fields: `user_id`,
  `cancelled_by` (`user` if mutation, `old_email_link` if REST).

## Non-scope

- Email templates (task 07).
- Dashboard wiring (task 09).

## Implementation Notes

- The REST cancel route's signed-token mechanism doesn't require
  auth; matches 0019's unsubscribe pattern.
- Both cancel surfaces converge on the same `cancel(id)` repo
  call.
- The cancellation email to the new address is informational
  (the new email may not have been verified yet, but should
  still know the attempt was cancelled).

## Likely Files / Modules

- `apps/api/schema/auth.schema.graphql` (extend)
- `apps/api/src/modules/auth/mutations/cancel-email-change.ts` (new)
- `apps/api/src/modules/auth/routes/email-change-cancel.ts` (new REST)
- `apps/api/src/app/build-app.ts` (register route)

## Acceptance Criteria

- GraphQL mutation works for signed-in user.
- REST route works without auth using the signed token.
- Both surfaces mark the request `cancelled_at`.
- Informational email enqueued best-effort.

## Test Expectations

- Tests in task 08.

## Permission / Security Notes

- The REST cancel route is path-exact CSRF-exempt; signed-token
  validation is the intent check.
- No PII / sensitive data in the URL beyond request_id.

## Activity Logging Notes

- Structured logs only.

## Handoff Notes

- Task 09 wires both surfaces.
