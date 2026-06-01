# 0019 Transactional Email Preferences Tasks

Spec:
[docs/specs/0019-transactional-email-preferences.md](../../specs/0019-transactional-email-preferences.md)
— Status: shipped.

> Audit (2026-05-21): every task in this directory has landed on
> `main` — `email_preferences` table, server catalog, GraphQL
> read/write, enqueue enforcement, signed unsubscribe token + route,
> Notifications tab UI, email footer links, dashboard hooks, and
> tests.

These tasks implement user-scoped transactional email preferences,
central enqueue enforcement, confirmed unsubscribe for configurable
email types, account-dialog Notifications tab UI, and topbar bell
cleanup. They intentionally avoid an in-app notification inbox,
notifications table, read/unread state, polling, badges, SMS, push,
WebSocket/SSE, retention pruning, activity rows, and new permission
keys.

## Recommended Implementation Order

| Order | Task | Purpose | Depends on |
| --- | --- | --- | --- |
| 00 | [00-spec-cleanup-and-decision-locking.md](00-spec-cleanup-and-decision-locking.md) | Verify the approved-ready spec and task plan remain internally consistent. | none |
| 01 | [01-data-model-and-migration.md](01-data-model-and-migration.md) | Add `email_preferences` schema and migration. | 00 |
| 02 | [02-server-catalog-and-stable-type-parser.md](02-server-catalog-and-stable-type-parser.md) | Add server catalog and robust stable email type derivation. | 00 |
| 03 | [03-repository-and-model-functions.md](03-repository-and-model-functions.md) | Add repository/model helpers for reads and upserts. | 01, 02 |
| 04 | [04-graphql-schema-resolvers-codegen.md](04-graphql-schema-resolvers-codegen.md) | Expose `myEmailPreferences` and `updateEmailPreferences`. | 02, 03 |
| 05 | [05-enqueue-preference-enforcement.md](05-enqueue-preference-enforcement.md) | Enforce configurable preferences centrally in `enqueueEmail`. | 02, 03 |
| 06 | [06-unsubscribe-token-and-route.md](06-unsubscribe-token-and-route.md) | Add signed unsubscribe tokens and public route. | 02, 03 |
| 07 | [07-i18n.md](07-i18n.md) | Add account, email footer, and shell copy before UI work. | 00 |
| 08 | [08-email-footer-links.md](08-email-footer-links.md) | Render manage-preferences and unsubscribe links correctly. | 06, 07 |
| 09 | [09-dashboard-graphql-documents-and-hooks.md](09-dashboard-graphql-documents-and-hooks.md) | Add dashboard GraphQL documents and hooks. | 04, 07 |
| 10 | [10-account-tab-nav-refactor.md](10-account-tab-nav-refactor.md) | Remove placeholder-tab coupling so Notifications can be real UI. | 07 |
| 11 | [11-notifications-tab-ui.md](11-notifications-tab-ui.md) | Implement the account Notifications tab preference UI. | 09, 10 |
| 12 | [12-topbar-bell-hide-or-remove.md](12-topbar-bell-hide-or-remove.md) | Remove the inert topbar notification entry point. | 07 |
| 13 | [13-backend-tests.md](13-backend-tests.md) | Add backend unit/integration coverage. | 03, 04, 05, 06 |
| 14 | [14-email-package-tests.md](14-email-package-tests.md) | Add parser/catalog and email footer render coverage. | 02, 08 |
| 15 | [15-dashboard-tests.md](15-dashboard-tests.md) | Add dashboard pure helper, gql, and typecheck coverage. | 09, 10, 11, 12 |
| 16 | [16-manual-qa-checklist.md](16-manual-qa-checklist.md) | Document end-to-end manual QA and final verification. | 13, 14, 15 |

## Parallelizable Tasks

- Tasks 01 and 02 can run in parallel after task 00.
- Task 07 can run after task 00 and should land before dashboard UI tasks.
- Tasks 04, 05, and 06 can start after tasks 02 and 03, but coordinate
  edits under `apps/api/src/modules/email/**`.
- Tasks 09 and 10 can run in parallel after their dependencies because
  task 09 owns GraphQL hooks and task 10 owns account tab structure.
- Tasks 13, 14, and 15 are verification tasks and should run after the
  implementation slices they cover.

Avoid parallel edits to the same files. In particular:

- `apps/api/src/modules/email/outbox/enqueue.ts` is owned by task 05.
- `apps/api/src/modules/email/preferences/**` is introduced by task 02
  and expanded by tasks 04-06.
- `packages/i18n/src/locales/en/account.ts` is owned by task 07 before
  dashboard UI tasks consume the keys.
- `packages/email/src/layout/**` is owned by task 08.
- Account tab navigation files are owned by task 10; Notifications tab
  content is owned by task 11.

## Locked Decisions

- Use a dedicated `email_preferences` table.
- Store stable email type family keys without `.vN`.
- Use per-type preferences, not per-category preferences.
- Missing preference row means enabled.
- Mandatory types always send and are ignored by mutation writes.
- Configurable types check preferences centrally in `enqueueEmail`.
- Configurable enqueue requires `recipientUserId`.
- Use signed payload unsubscribe tokens, not raw HMAC digests.
- Use `TOKEN_SECRET` and `MAIL_PUBLIC_API_ORIGIN`.
- Manage-preferences link is `/workspaces?account=notifications`.
- Hide or remove the topbar bell; do not wire a notification center.
- No activity log rows and no new permission keys.

## Commands

Use actual repo scripts:

- `pnpm db:generate`
- `pnpm db:check`
- `pnpm codegen`
- `pnpm codegen:check`
- `pnpm --filter @runsheet/api test`
- `pnpm --filter @runsheet/api test:integration`
- `pnpm --filter @runsheet/email test`
- `pnpm --filter @runsheet/dashboard test`
- `pnpm --filter @runsheet/dashboard check:gql`
- `pnpm --filter @runsheet/dashboard typecheck`
- `pnpm typecheck`
- `pnpm lint`
- `pnpm verify` after the full implementation is complete and the
  environment supports it.

## Risk Areas

- A raw HMAC digest is not decodable; unsubscribe tokens must use the
  signed payload format from the spec.
- Preference parsing must strip only the final `.v<number>` suffix.
- `system.workspace_ready.v1` is registered but currently has no send
  path; do not add one in this spec.
- Skipped preference sends must not be treated as failures, retries, or
  delivery errors.
- Mandatory/pre-account emails must never get unsubscribe links.
- Future billing entries must not appear in GraphQL/UI before templates
  are registered. 0020's documented future keys use
  `system.billing.*.v1`; keep them as future coordination only for 0019.
- Existing unrelated work in 0020/0022 must be preserved.

## Definition of Done

- Spec 0019 and this task directory are internally consistent.
- No stale `/account` manage-link references remain in 0019 docs/tasks.
- No raw-HMAC unsubscribe-token design remains.
- Data model, catalog, GraphQL, enqueue, unsubscribe, footer, dashboard,
  i18n, tests, and manual QA are split into independently reviewable
  tasks.
- No task introduces in-app notification-center scope.
- Final implementation runs the relevant commands listed above.
