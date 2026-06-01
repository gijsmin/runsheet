# 08. Email Footer Links

## Objective

Render manage-preferences and unsubscribe confirmation links in email
footers according to the recipient and email type context.

## Dependencies

- Task 06.
- Task 07.

## Files Likely Touched

- `packages/email/src/layout/Footer.tsx`
- `packages/email/src/layout/base-layout.tsx`
- `packages/email/src/render.ts`
- `packages/email/src/types.ts`
- `packages/email/src/schemas.ts` only if render context belongs in
  input schemas.
- `packages/email/src/build-url.ts`
- `apps/api/src/modules/email/outbox/enqueue.ts`
- `apps/api/src/modules/email/unsubscribe/**`

## Steps

1. Add render context for footer links without polluting template
   business payloads more than necessary.
2. Build manage-preferences URL as
   `${dashboardOrigin}/workspaces?account=notifications`.
3. Preserve existing shared-footer manage link behavior for all emails
   unless a template explicitly cannot support it.
4. Add unsubscribe link only when:
   - the email type is configurable,
   - `recipientUserId` exists,
   - the unsubscribe token can be generated.
5. Never render unsubscribe for mandatory emails.
6. Never render unsubscribe for workspace invitations.
7. Keep plain-text render output consistent with HTML output.
8. Do not log unsubscribe tokens.

## Tests

Run:

- `pnpm --filter @runsheet/email test`

Required cases:

- Mandatory email footer has manage-preferences link but no unsubscribe.
- Workspace invitation has no unsubscribe.
- Configurable email with user recipient has unsubscribe.
- Configurable email without user recipient has no unsubscribe.
- Manage link points to `/workspaces?account=notifications`.

Optional visual check:

- `pnpm --filter @runsheet/email visual`

## Acceptance Criteria

- Footer links reflect recipient context.
- Mandatory/pre-account emails never promise unsubscribe.
- Existing templates still render HTML and text.

## Non-Goals

- GraphQL preference UI.
- Unsubscribe route internals beyond token/link integration.
- New email templates.
