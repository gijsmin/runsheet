# 04. Wire `inviteWorkspaceMember` to the mailer

## Goal

Replace the dev-only no-op send in `inviteWorkspaceMember` with a real
mailer call. Define `emailSent` semantics per
[0010 §Decisions Applied — Sends are deferred](../../specs/0010-transactional-email-infrastructure.md).

## Dependencies

- Task 02 (mailer).
- Task 03 (invitation template).

## Scope

- Add `apps/api/src/modules/workspaces/invitations/send-invitation-email.ts`
  (or equivalent thin helper):
  - Accepts the invitation row, the raw token, the inviter, and the
    dashboard origin.
  - Builds the `inviteUrl` from the dashboard origin + the invitation
    accept path (existing pattern in
    `apps/api/src/modules/seed-data/...` for the seed-CLI URL).
  - Calls `buildInvitationEmail(...)` from task 03.
  - Calls `appContext.mail.send({ to, subject, text, html, templateKey, replyTo })`.
  - Returns `{ ok: boolean, transport: 'smtp' | 'capture' }`.
- Update `apps/api/src/modules/workspaces/mutations/invite-workspace-member.ts`:
  - After persisting the invitation row inside the transaction, kick
    off the mail send. Per the spec, the send is deferred via
    `setImmediate`/`queueMicrotask` so the GraphQL response can flush
    before the SMTP round-trip completes.
  - When the response flushes before the send finishes, return
    `emailSent: false` (the mutation cannot wait without affecting
    response latency).
  - When the capture transport is in use, the send completes
    synchronously and `emailSent: true` is set accordingly.
  - For SMTP transport in tests, the calling code can `await` the
    promise via an explicit test hook (`forceSyncMail = true`) so
    tests can assert delivery.
- Log redaction lives in task 05; this task makes sure no raw token or
  email body reaches the structured logger from
  `send-invitation-email.ts`.

## Non-scope

- Password reset wiring — owned by 0011 task 04.
- A persistent outbox — explicitly future.

## Implementation Notes

- Per [operating-manual.md §5](../../dev/operating-manual.md), keep
  the mutation thin. The helper carries the orchestration.
- The dashboard origin already lives on `appContext`; reuse it.
- `EXPOSE_INVITATION_LINK_IN_PAYLOAD` (dev-only) can remain as today;
  it is independent of the mailer.

## Likely Files / Modules

- `apps/api/src/modules/workspaces/invitations/send-invitation-email.ts`
  (new)
- `apps/api/src/modules/workspaces/mutations/invite-workspace-member.ts`

## Acceptance Criteria

- `inviteWorkspaceMember` calls the mailer through the helper.
- `emailSent` is `true` when the transport accepted the message
  synchronously and `false` when the response flushed before the send
  resolved.
- The raw token is not logged.
- The capture transport records the message in tests.

## Test Expectations

- Co-located unit test for the helper covering both transports.
- Integration coverage lives in task 06.

## Permission / Security Notes

- The mailer never logs the raw URL or the recipient address; only the
  hashed recipient + template key flow through the structured logger.

## Activity Logging Notes

- Activity is unchanged — `workspace.member_invited` rows are
  unaffected by the mailer.

## Handoff Notes

- 0011 task 04 follows the same pattern for the password-reset send.
