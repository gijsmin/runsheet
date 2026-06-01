# 06. Dashboard Profile tab

## Goal

Add the dashboard GraphQL document/hook surface for requesting
verification and render the account Profile tab's Verified / unverified
states in line with the account designs.

## Dependencies

- Task 03 (backend mutations and `User.emailVerifiedAt`).
- Task 05 (i18n keys).

## Scope

### GraphQL documents

Under `apps/dashboard/src/graphql/`:

- `mutations/request-email-verification.ts`
- Extend `UserFieldsFragment` in
  `apps/dashboard/src/graphql/fragments/user.ts` with `emailVerifiedAt`.

`requestEmailVerification` uses the existing `SuccessResponse!`
payload convention.

Run root `pnpm codegen` after SDL/dashboard GraphQL changes and
`pnpm codegen:check` before handoff; commit generated artifacts per repo
convention.

### Hook

Under `apps/dashboard/src/modules/account/api/`:

- `use-request-email-verification.ts`

The hook should expose loading, success, `RATE_LIMITED`, and generic
failure states without leaking GraphQL variables to logs.

### Profile tab UI

Extend `apps/dashboard/src/modules/account/components/profile-tab.tsx`
and the existing read-only email field surface:

- When the signed-in user's `emailVerifiedAt IS NOT NULL`: render a small green
  non-interactive "Verified" badge inline with the email label/field as
  shown in `docs/designs/account/account-dialog.profile.png` and
  `docs/designs/templates/account.html`.
- The badge uses `account.profile.verified.badgeLabel` and an
  `aria-label` keyed by `account.profile.verified.badgeAriaLabel`.
- On mobile, the badge may collapse to a dot/icon but must retain the
  aria label.
- When the signed-in user's `emailVerifiedAt IS NULL`: render a muted "Not verified"
  hint plus a "Send verification email" button near the read-only email
  field. On mobile, stack the hint/button under the email field.
- Clicking the button calls `requestEmailVerification`.
- Success surfaces a non-destructive toast using
  `account.profile.verified.requestSentToast`.
- Pending state disables the button and uses
  `account.profile.verified.sendingButton`.
- `RATE_LIMITED` renders an inline message using
  `account.profile.verified.rateLimitError`.
- Generic/masked failures render an inline message using
  `account.profile.verified.requestError`.

### Registration flow

Do not add a registration success hint, banner, or persistent
dashboard-wide nudge. The verification email is the primary notification
and the Profile tab resend affordance is the only persistent in-app
nudge.

## Non-scope

- `/verify-email` landing route (task 07).
- Backend mutation implementation (task 03).
- New dashboard-wide banner or registration hint.

## Implementation Notes

- Components import hooks only, not raw GraphQL documents.
- Use existing account-dialog and button primitives.
- The badge does not replace the email field and is not interactive.

## Likely Files / Modules

- `apps/dashboard/src/graphql/mutations/request-email-verification.ts`
- `apps/dashboard/src/graphql/fragments/user.ts`
- `apps/dashboard/src/modules/account/api/use-request-email-verification.ts`
- `apps/dashboard/src/modules/account/components/profile-tab.tsx`
- `apps/dashboard/src/modules/account/components/email-field.tsx`
- `apps/dashboard/src/modules/account/components/verified-badge.tsx` (new, if useful)
- `apps/dashboard/src/modules/account/components/resend-verification-button.tsx` (new, if useful)
- `apps/dashboard/src/modules/account/lib/*.ts` (pure helpers, if useful)
- `apps/dashboard/src/routeTree.gen.ts` only if route/codegen changes require it

## Acceptance Criteria

- User fragment includes `emailVerifiedAt`.
- Request mutation document and hook compile.
- Profile tab renders the verified badge when `emailVerifiedAt` is
  non-null.
- Profile tab renders unverified hint/resend button when null.
- Resend pending, success, `RATE_LIMITED`, and generic error states are
  covered.
- No dashboard-wide banner or registration hint is added.

## Test Expectations

- Pure helper tests cover:
  - badge render predicate,
  - resend button enabled/disabled state,
  - `RATE_LIMITED` vs generic error mapping.

## Permission / Security Notes

- Frontend UI is convenience only. Backend authorization and rate limits
  are mandatory.
- Do not log raw tokens, raw URLs, GraphQL variables, or account data
  derived from a verification token.

## Activity Logging Notes

- N/A.

## Handoff Notes

- Task 07 owns the public landing route and nullable user handling.
