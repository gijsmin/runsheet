# 08. Dashboard Auth Buttons And Callback UI

## Objective

Add "Continue with Google" entry points to login and register, plus
generic OAuth failure handling, without adding account-tab or invitation
acceptance UI yet.

## Dependencies

- Task 04 for route contracts.
- Task 05 for sign-in/sign-up redirect outcomes.

## Files Likely Touched

- `apps/dashboard/src/modules/auth/components/continue-with-google-button.tsx` (new)
- `apps/dashboard/src/modules/auth/components/login-form.tsx`
- `apps/dashboard/src/modules/auth/components/register-form.tsx`
- `apps/dashboard/src/modules/auth/lib/google-oauth-url.ts` (new)
- `apps/dashboard/src/modules/auth/lib/google-oauth-url.test.ts`
- `apps/dashboard/src/routes/_auth/oauth-error.tsx` or equivalent route
  if the backend redirects failures into the SPA.
- `apps/dashboard/src/lib/routes.ts`
- `packages/i18n/src/locales/en/auth.ts`
- `apps/dashboard/src/routeTree.gen.ts` (generated)

## Steps

1. Add a small URL helper:
   - `googleOAuthStartUrl({ intent: "sign_in", next })`,
   - accepts only safe same-origin `next` paths,
   - returns the API route path expected by deployment config.
2. Add a shared Google button component:
   - uses a normal anchor/navigation, not GraphQL,
   - supports loading-disabled styling only when the surrounding form is
     submitting,
   - includes accessible label text.
3. Add button and divider to login form.
4. Add button and divider to register form.
5. Preserve existing password form behavior, `next` handling, invitation
   email prefill behavior, and app bootstrap refetch behavior.
6. Add generic OAuth error route or error-state handling if the callback
   redirects to the dashboard:
   - display generic "Google sign-in failed" copy,
   - provide retry and back-to-login actions,
   - never display raw provider error details.
7. Add i18n under `auth.google.*`.
8. Run route generation if a new route file is added.

## Tests

- `pnpm --filter @runsheet/dashboard test -- google-oauth-url.test.ts`
- `pnpm --filter @runsheet/dashboard routes:generate` if a route is added.
- `pnpm --filter @runsheet/dashboard check:gql`
- `pnpm --filter @runsheet/dashboard typecheck`

Required helper cases:

- Login/register next path is preserved when safe.
- Unsafe external/protocol-relative/javascript-like next paths are dropped.
- Invitation next path stays encoded once.
- OAuth error route maps unknown errors to generic copy.

## Acceptance Criteria

- Login and register both show "Continue with Google".
- Buttons navigate to REST start route, not GraphQL.
- Existing password login/register flows are unchanged.
- New copy is localized.
- No account Google tab or invitation-specific Google button is added here.

## Non-Goals

- Account dialog Google tab.
- Invitation acceptance Google button.
- Backend OAuth behavior.
