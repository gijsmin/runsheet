# 09. Dashboard UI + i18n + tests + manual QA

## Goal

Add Profile tab "Change email" button + dialog + pending state
indicator. Extend the verification landing route (or add a
dedicated route) to handle `intent=email_change`. Add i18n + tests +
manual QA.

## Dependencies

- Tasks 04, 05, 06, 07.

## Scope

### GraphQL documents

Under `apps/dashboard/src/graphql/`:

- `mutations/request-email-change.ts`
- `mutations/cancel-email-change.ts`
- `mutations/confirm-email-change.ts`
- `fragments/pending-email-change.ts`
- Extend `UserFieldsFragment` with `pendingEmailChange { id, newEmail, expiresAt }`.

### Hooks

Under `apps/dashboard/src/modules/account/api/`:

- `use-request-email-change.ts`
- `use-cancel-email-change.ts`

Under `apps/dashboard/src/modules/auth/api/`:

- `use-confirm-email-change.ts`

### Profile tab integration

In `apps/dashboard/src/modules/account/components/profile-tab.tsx`:

- Beneath the read-only email field, add a "Change email" button
  (visible when no pending change).
- Click → opens confirm dialog:
  - Input: new email (required, email-format validation).
  - Primary button: "Send verification".
  - On submit: call `requestEmailChange`.
- When pending change exists:
  - Render an inline status: "Pending change to {new_email}.
    Check that inbox to confirm."
  - "Cancel change" button → calls `cancelEmailChange`.

### Landing route

Per spec Open Question #6, two options:

- **(simpler)** Reuse `/verify-email?token=...` from 0017,
  with `intent=email_change` query param. The landing route
  switches behavior: on `intent=email_change`, call
  `confirmEmailChange`; otherwise call `verifyEmail`.
- **(clearer)** Add dedicated route
  `/auth/confirm-email-change?token=...`.

Default: simpler reuse. Lock at implementation per the spec
decision.

Landing behavior:

- Success: "Email changed. Please sign in again." → CTA →
  `/login`.
- Failure: "Verification link no longer works" → CTA →
  `/workspaces?account=profile` (if signed in) or `/login`.

### Google identity divergence note

When `User.googleIdentity` exists and its `email` differs from
the user's current `users.email` (post-change scenario), the
Profile tab renders an informational hint near the email field:
"Your Google account is connected with a different email
({googleIdentityEmail})."

No action required; future calendar / Google features may need
this to be resolved.

### Old-email cancel landing page

The REST cancel route renders its own minimal HTML response
(task 06); no dashboard route needed.

### i18n keys

Under `packages/i18n/src/locales/en/account.ts` (extend):

- `account.profile.email.change.button` — "Change email"
- `account.profile.email.change.dialog.title` — "Change your email"
- `account.profile.email.change.dialog.newEmailLabel` — "New email"
- `account.profile.email.change.dialog.submit` — "Send verification"
- `account.profile.email.change.pending.label` — "Pending change to {{newEmail}}"
- `account.profile.email.change.pending.checkInbox` — "Check that inbox to confirm."
- `account.profile.email.change.pending.cancelButton` — "Cancel change"
- `account.profile.email.change.errors.takenEmail` — "Another account already uses this email."
- `account.profile.email.change.errors.sameAsCurrent` — "Enter an email different from your current one."
- `account.profile.email.change.googleDivergence` — "Your Google account is connected with a different email ({{googleEmail}})."

Under `packages/i18n/src/locales/en/auth.ts` (extend):

- `auth.emailChange.success.title` — "Email changed"
- `auth.emailChange.success.body` — "Sign in with your new email."
- `auth.emailChange.success.cta` — "Sign in"
- `auth.emailChange.invalid.title` — "Verification link no longer works"
- `auth.emailChange.invalid.body` — "This link may have expired or already been used."

### Dashboard tests

Under `apps/dashboard/src/modules/account/lib/`:

- `pending-email-change-render-predicate.test.ts`: render state
  from fragment.
- `change-email-dialog-validation.test.ts`: form validation rules.
- `google-divergence-hint-predicate.test.ts`: shows hint when
  Google email differs from account email.

Under `apps/dashboard/src/modules/auth/lib/`:

- `confirm-email-change-landing-state.test.ts`: success / failure
  branches.

### Manual QA checklist

- Change email → both inboxes receive expected emails → click
  new-email link → success page → forced re-login → sign in with
  new email succeeds.
- Cancel via in-app button → status clears, no further effect.
- Cancel via old-email link → cancellation succeeds without
  sign-in.
- Change email when Google identity is linked → identity
  preserved; Profile tab surfaces divergence hint if Google email
  differs.
- Concurrent requests: request twice rapidly → second supersedes
  first; first link returns INVALID_TOKEN.
- After change: previous email's password-reset flow no longer
  resolves to the user.

### Verification

- [ ] All i18n keys exist.
- [ ] All dashboard tests pass.
- [ ] Manual QA logged.
- [ ] Spec acceptance criteria 1–12 all green.

## Non-scope

- Backend tests (task 08).

## Implementation Notes

- The dialog uses the existing `@runsheet/ui` Dialog primitive
  (focus trap, Escape to cancel).
- The Profile tab's pending-state rendering uses
  `pendingEmailChange` from the existing bootstrap query; no
  extra fetch needed.

## Likely Files / Modules

- `apps/dashboard/src/graphql/...`
- `apps/dashboard/src/modules/account/api/...`
- `apps/dashboard/src/modules/account/components/profile-tab.tsx` (extend)
- `apps/dashboard/src/modules/account/components/change-email-dialog.tsx` (new)
- `apps/dashboard/src/modules/account/components/pending-email-change-row.tsx` (new)
- `apps/dashboard/src/modules/auth/api/use-confirm-email-change.ts` (new)
- `apps/dashboard/src/routes/_auth/verify-email.tsx` (extend with intent-based routing) OR `apps/dashboard/src/routes/_auth/confirm-email-change.tsx` (new — per spec Open Question #6)
- `packages/i18n/src/locales/en/account.ts` (extend)
- `packages/i18n/src/locales/en/auth.ts` (extend)

## Acceptance Criteria

- Profile tab shows Change-email button and pending state.
- Dialog validation works.
- Landing route handles success + failure.
- Google divergence informational hint renders when applicable.
- All listed test cases pass.
- Manual QA logged.

## Test Expectations

- This task IS the dashboard test + QA task.

## Permission / Security Notes

- Frontend gates are convenience; backend remains authoritative.

## Activity Logging Notes

- N/A.

## Handoff Notes

- Spec 0023 shippable once this task completes.
