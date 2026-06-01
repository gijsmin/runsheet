# 06. Backend tests for the mailer and invitation integration

## Goal

Cover the mailer, template, and invitation integration with unit
and integration tests.

## Dependencies

- Tasks 02, 03, 04.

## Scope

Unit tests:

- `mailer.test.ts` — capture transport records sends; smtp transport
  uses bounded retry; permanent failures exit early.
- `invitation.test.ts` — snapshot of the rendered envelope; zod
  rejects missing/empty inputs.
- `recipientHash.test.ts` — already in task 01.

Integration tests under
`apps/api/src/modules/workspaces/invitations/` (or extend the existing
file):

- `inviteWorkspaceMember` calls the mailer (capture transport in tests)
  with the documented envelope (recipient, subject, expected substring
  of body, template key).
- `emailSent` reflects synchronous transport success vs deferred send
  per the spec.
- A permanent transport failure does not roll back the invitation
  row.
- No raw token, no token hash, no recipient address, and no subject
  reaches the structured logger.

## Non-scope

- Dashboard tests — none for this spec.
- Webhook ingestion.

## Implementation Notes

- Use the existing `describeWithTestApp` helper and the structured
  logger capture helper if one exists; if not, redirect pino to a
  buffer for the duration of a test.

## Likely Files / Modules

- `apps/api/src/modules/mail/mailer.test.ts` (new)
- `apps/api/src/modules/mail/templates/invitation.test.ts` (new)
- `apps/api/src/modules/workspaces/invitations/invite-mail.integration.test.ts`
  (new or extension of existing tests)

## Acceptance Criteria

- Every documented test case passes.
- `pnpm --filter @runsheet/api test` and
  `pnpm --filter @runsheet/api test:integration` include the new
  cases.

## Test Expectations

- Mix of pure unit and DB/app-backed integration tests per
  [operating-manual.md §13](../../dev/operating-manual.md).

## Permission / Security Notes

- Tests assert the structured logger receives only the documented
  shape.

## Activity Logging Notes

- Tests assert the mailer writes no `activity_log` rows.

## Handoff Notes

- This task closes the 0010 task batch and unblocks the 0011 password
  reset implementation.
