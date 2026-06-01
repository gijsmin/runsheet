# 03. Invitation email template

## Goal

Implement the invitation email template at
`apps/api/src/modules/mail/templates/invitation.ts` plus its zod input
schema, per
[0010 §Decisions Applied — Templates are hand-authored TypeScript modules](../../specs/0010-transactional-email-infrastructure.md).

## Dependencies

- Task 02 (mailer types).

## Scope

- Add `apps/api/src/modules/mail/templates/invitation.ts`:
  - Export `invitationEmailInputSchema` (zod) with required fields:
    `workspaceName` (non-empty), `inviterName` (non-empty),
    `inviteUrl` (non-empty; constructed by the caller), `expiresAt`
    (Date).
  - Export `buildInvitationEmail(input)` returning
    `{ subject, text, html }`:
    - Subject: `"You're invited to {workspaceName} on Runsheet"`.
    - Text body: a plain-text rendering listing the inviter, the
      workspace, the link, and the expiry (rendered locale-aware via
      `Intl.DateTimeFormat('en')`).
    - HTML body: a minimal table-layout HTML rendering with the same
      content. No external CSS, no remote images.
  - Export `INVITATION_TEMPLATE_KEY = "workspace.invitation.invite_v1"`.
- Snapshot test the rendered subject/text/html for one canonical input.
- Reject input that fails the zod schema with a clear error.

## Non-scope

- Password-reset template — owned by 0011 task 02.
- Localization — English only in MVP.
- Image attachments / inline CID — future.

## Implementation Notes

- Keep helpers private to the template file.
- Keep the HTML body simple and email-client-safe (table layout,
  inline styles, no external resources).
- Do not include the workspace logo binary in the email; templates may
  reference URLs but workspace logos are workspace-scoped private
  files and require auth to fetch. Use text-only branding for MVP.

## Likely Files / Modules

- `apps/api/src/modules/mail/templates/invitation.ts` (new)
- `apps/api/src/modules/mail/templates/invitation.test.ts` (new)

## Acceptance Criteria

- `buildInvitationEmail` rejects missing or empty inputs.
- The snapshot test pins the rendered envelope.
- The template key is stable and matches the spec.

## Test Expectations

- Snapshot test for the rendered envelope.
- Schema validation tests for each required field.

## Permission / Security Notes

- The template never embeds tokens beyond the `inviteUrl` constructed
  by the caller. The mailer never logs the URL.

## Activity Logging Notes

- N/A.

## Handoff Notes

- Task 04 wires the invitation mutation to call this template.
