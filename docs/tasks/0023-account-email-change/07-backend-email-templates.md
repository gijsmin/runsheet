# 07. Backend email templates

## Goal

Register two new transactional email templates in the 0010 outbox
registry. Both classified mandatory (security-critical) per 0019
catalog.

## Dependencies

- Tasks 04, 05, 06 (the send paths).
- 0010 (template registry).
- 0019 (catalog — both types are mandatory).

## Scope

### New templates

Register in `packages/email/src/registry.ts`:

| Template key | Trigger | Criticality (per 0019) | Retention |
|---|---|---|---|
| `system.email_change_requested.v1` | `requestEmailChange` (sent to old email; includes Cancel link) | **mandatory** | 24h (matches verification window) |
| `system.email_change_confirmed.v1` | `confirmEmailChange` (sent to both old + new email) | **mandatory** | 24h |

Both templates classified **mandatory** in the 0019 email-type
catalog (task 02 of 0019 already lists them); the send paths in
0023 do NOT consult `shouldSendEmail`.

### React Email components

Create one component per template under
`packages/email/src/templates/email-change/`:

- **`email-change-requested`**: "Email change requested" + new-
  email preview + Cancel button → REST cancel URL.
- **`email-change-confirmed`**: "Your account email has been
  changed" + new-email confirmation + sign-in CTA.

Both follow the existing template structure (Shell header, Main
card, footer). Footer does NOT include unsubscribe (mandatory).

### i18n keys

Add under `packages/i18n/src/locales/en/email.ts`:

- `email.emailChange.requested.subject` — "Confirm your new
  Runsheet email"
- `email.emailChange.requested.body.*`
- `email.emailChange.confirmed.subject` — "Your Runsheet email
  has changed"
- `email.emailChange.confirmed.body.*`

### Send-path wiring

- Task 04 enqueues `system.email_change_requested` to old email
  and reuses `system.email_verification.v1` for the new-email
  confirmation URL (with `intent=email_change` query param).
- Task 05 enqueues `system.email_change_confirmed` to both old +
  new email.
- Task 06 enqueues `system.email_change_cancelled` if a separate
  template is registered (optional — implementation may reuse
  `system.email_change_confirmed` with a different variant; lock
  in implementation).

## Non-scope

- Dashboard rendering (task 09).
- Tests (task 08).

## Implementation Notes

- Mandatory templates skip the preference check at enqueue time
  AND skip unsubscribe-link generation at render time.
- The Cancel link URL is generated server-side at send time using
  the cancel-token helper from task 03.

## Likely Files / Modules

- `packages/email/src/templates/email-change/email-change-requested/index.tsx` (new)
- `packages/email/src/templates/email-change/email-change-confirmed/index.tsx` (new)
- `packages/email/src/registry.ts` (register)
- `packages/email/src/definitions.ts` (add definitions)
- `packages/email/src/types.ts` (extend TemplateKey union)
- `packages/i18n/src/locales/en/email.ts` (extend)

## Acceptance Criteria

- Both templates registered.
- Mandatory classification in 0019 catalog.
- Footer does NOT include unsubscribe link for these templates.
- Cancel link in `email_change_requested` resolves correctly.

## Test Expectations

- Email template snapshot tests in task 08.
- Manual preview verification in the email preview app.

## Permission / Security Notes

- Mandatory; users cannot opt out.
- Cancel link uses signed HMAC token; only valid for a specific
  request id.

## Activity Logging Notes

- N/A in this task (rows written by tasks 04/05/06).

## Handoff Notes

- Task 09 owns the dashboard rendering.
