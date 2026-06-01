# 07. Verification landing route

## Goal

Add the public `/verify-email?token=...` dashboard route and nullable
user handling for the `verifyEmail` mutation.

## Dependencies

- Task 03 (backend `verifyEmail` mutation).
- Task 05 (auth.verify i18n keys).

## Scope

### GraphQL document and hook

Under `apps/dashboard/src/graphql/`:

- `mutations/verify-email.ts`

Under `apps/dashboard/src/modules/auth/api/`:

- `use-verify-email-landing.ts`

`verifyEmail` returns `{ success, user }`; `user` is nullable.
Only a signed-in matching user receives a refreshed user. Anonymous
and signed-in different-user successes must not infer or display account
data from the token.

### Route file

Create `apps/dashboard/src/routes/_auth/verify-email.tsx`.

- Public URL is `/verify-email?token=...` because `_auth` is a pathless
  route group.
- Use `validateSearch` with optional `token`, matching the
  `/reset-password?token=...` route pattern.
- Do not add `/verify-email` to `AUTH_FORM_PATHS`; authenticated users
  must not be redirected away solely because they are signed in.
- The route must not be placed under `_app` or any dashboard/workspace
  authentication guard.
- Anonymous users can load the route.
- Signed-in users can load the route.

### Route states

- Missing token: render invalid-link state without calling the mutation.
- Loading/verifying: render existing `AuthLayout` / auth-card loading
  treatment with `auth.verify.loading`.
- Success:
  - title `auth.verify.success.title`;
  - body `auth.verify.success.body`;
  - primary CTA `auth.verify.success.continueCta`;
  - signed-in destination: existing app landing route (currently
    `/workspaces`);
  - anonymous destination: `/login`.
- If `verifyEmail` returns `user`, refresh/update the bootstrap cache
  using the repo's existing post-auth mutation pattern. If `user` is
  null, do not refresh from token-derived account data.
- Invalid link (`INVALID_INPUT`): render the same invalid-link state for
  malformed, missing, expired, consumed, superseded, email-mismatched,
  nonexistent, and replayed links.
  - Signed-in CTA: navigate to `/workspaces?account=profile` so the
    globally mounted account dialog can open on Profile.
  - Anonymous CTA: navigate to `/login`.
- Verify-submit/IP throttle (`RATE_LIMITED`): render existing
  rate-limit copy without confirming token validity.
- Transient/network error: render `auth.verify.error.*` with one retry
  action.

## Non-scope

- Profile tab resend UI (task 06).
- Registration success hint/banner.
- Email-change intent handling; 0023 owns future email-change routing.

## Implementation Notes

- Use existing `AuthLayout`, `RoutePendingState`, and route error/status
  components where they fit.
- The route is public because token verification is enforced server-side.
- Missing token is a client-route state; GraphQL `verifyEmail(token:
  String!)` is not called for it.

## Likely Files / Modules

- `apps/dashboard/src/graphql/mutations/verify-email.ts`
- `apps/dashboard/src/modules/auth/api/use-verify-email-landing.ts`
- `apps/dashboard/src/modules/auth/lib/verify-email-landing-state.ts`
- `apps/dashboard/src/routes/_auth/verify-email.tsx`
- `apps/dashboard/src/routeTree.gen.ts` (generated)

## Acceptance Criteria

- Route path is exactly `/verify-email?token=...`.
- Anonymous and signed-in users can load it.
- Signed-in users are not redirected away by `_auth` guard behavior.
- Missing token does not call `verifyEmail`.
- Success with `user` refreshes bootstrap state.
- Success with `user: null` does not expose account data.
- Invalid/replayed/expired/etc. links share one public invalid-link
  state.
- Signed-in invalid-link CTA opens `/workspaces?account=profile`.
- Network retry state is present.

## Test Expectations

- Pure helper tests cover:
  - query parsing,
  - missing-token invalid state,
  - loading state,
  - success with `user`,
  - success with `user: null`,
  - `INVALID_INPUT` invalid-link state,
  - `RATE_LIMITED` state,
  - transient/network retry state,
  - signed-in vs anonymous CTA destinations.

## Permission / Security Notes

- The token proves email control only. It never authorizes returning a
  profile to anonymous or mismatched signed-in callers.
- Do not log raw tokens, raw verification URLs, GraphQL variables, or
  token-derived account data on the client.

## Activity Logging Notes

- N/A.

## Handoff Notes

- Task 08 owns end-to-end backend/dashboard test coverage and manual QA.
