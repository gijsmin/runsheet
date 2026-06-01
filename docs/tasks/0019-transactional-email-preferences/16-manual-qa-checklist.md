# 16. Manual QA Checklist

## Objective

Provide an end-to-end manual QA checklist for the implemented
transactional email preferences feature.

## Dependencies

- Task 13.
- Task 14.
- Task 15.

## Files Likely Touched

- `docs/tasks/0019-transactional-email-preferences/16-manual-qa-checklist.md`
- `docs/tasks/0019-transactional-email-preferences/README.md` only if
  final verification notes need an update.

## Steps

1. Start API and dashboard with the required env values:
   - `TOKEN_SECRET`
   - `MAIL_PUBLIC_API_ORIGIN`
   - dashboard/API origins matching local dev.
2. Sign in as a user.
3. Open `/workspaces?account=notifications`.
4. Confirm the account dialog opens directly to Notifications.
5. Confirm mandatory rows are pinned on and disabled.
6. Toggle `system.workspace_deactivated` off.
7. Refresh and confirm the toggle remains off.
8. Trigger an existing workspace deactivation email path for that user.
9. Confirm no outbox row is created for the disabled configurable type.
10. Add or simulate a stray disabled row for a mandatory type.
11. Trigger a mandatory email path and confirm it still enqueues.
12. Render or receive a configurable email with an unsubscribe link.
13. Open the unsubscribe link and confirm only that configurable type is
    disabled.
14. Render or receive a mandatory email and confirm no unsubscribe link
    appears.
15. Confirm the footer manage-preferences link points to
    `/workspaces?account=notifications`.
16. Confirm the topbar bell is absent or hidden.
17. Confirm no notification inbox, notification table, read/unread state,
    polling, badges, activity rows, or new permission keys were added.
18. Run final verification commands as environment allows.

## Tests

Run after implementation:

- `pnpm codegen:check`
- `pnpm db:check`
- `pnpm typecheck`
- `pnpm lint`
- `pnpm --filter @runsheet/api test`
- `pnpm --filter @runsheet/api test:integration`
- `pnpm --filter @runsheet/email test`
- `pnpm --filter @runsheet/dashboard test`
- `pnpm --filter @runsheet/dashboard check:gql`
- `pnpm --filter @runsheet/dashboard typecheck`
- `pnpm verify` when the full environment supports it.

## Acceptance Criteria

- Manual QA covers account deep link, UI persistence, enqueue skip,
  mandatory bypass, unsubscribe, footer links, and topbar cleanup.
- Any environment limitations are recorded in the implementation closeout.
- The checklist can be executed by another engineer without re-planning.

## Non-Goals

- Adding automated tests.
- Implementing feature code.
- Updating unrelated specs.
