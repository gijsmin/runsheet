# 08. Dashboard routes and forms

## Goal

Replace the unavailable password-reset panels and fill the existing account
dialog Password tab with a real change-password form.

## Dependencies

- Task 07 dashboard GraphQL/hooks.
- 0009 account dialog.

## Scope

- Update existing public auth route components:
  - `apps/dashboard/src/routes/_auth/forgot-password.tsx`
  - `apps/dashboard/src/routes/_auth/reset-password.tsx`
  - their current module form components.
- Do not delete a `useStubbedPasswordReset` hook unless it exists in the codebase;
  current code may only have unavailable status panels.
- Add account Password tab components under `apps/dashboard/src/modules/account/`.
- Reuse existing form, validation, toast, and error-mapping conventions.
- Use public URLs:
  - `/forgot-password`
  - `/reset-password/<token>`
  - `/login`
- Use the existing account dialog search state:
  - `?account=password`

## Form behavior

- Forgot password:
  - Email input.
  - Generic success panel for known and unknown emails.
  - Same-page resubmission cooldown of about 60s.
  - Inline `RATE_LIMITED`; destructive toast for unexpected errors.
- Reset password:
  - Missing-token state links to `/forgot-password`.
  - Token comes from the route path parameter, not from query/search params.
  - New password and confirm password.
  - Success redirects to `/login` with a success toast.
  - Invalid/expired/used/superseded errors use the same generic copy.
- Account Password tab:
  - Current password, new password, confirm password.
  - Checkbox "Sign out of other devices", checked by default.
  - Checked/default success keeps current session and reports other devices were
    signed out.
  - Unchecked success keeps other sessions active.

## Non-scope

- `/account/security` and any `/account/*` routes.
- Active sessions panel; owned by 0012.

## Acceptance Criteria

- The app does not add or link to `/account/security`.
- All forms have loading, validation, success, and error states.
- Password-manager attributes are appropriate:
  - email: `autocomplete="email"`
  - current password: `current-password`
  - new/confirm password: `new-password`
- Mobile layout stacks cleanly.
- Keyboard submit and focus movement work as documented.

## Test Expectations

- Pure helper tests are owned by task 10.
- Manual preview checklist is owned by task 11.
