# 0011 Password Reset & Password Change Tasks

## Spec

[docs/specs/0011-password-reset-and-password-change.md](../../specs/0011-password-reset-and-password-change.md)
— Status: shipped.

> Audit (2026-05-21): `password_resets` table, request/reset/change
> mutations, rate limits, sensitive outbox bodies, dashboard pages and
> Password tab, plus integration and helper tests are all landed.
> Status column below has been bulk-updated from `todo` to `shipped`.

## Overview

Spec 0011 replaces the unavailable `/forgot-password` and
`/reset-password/<token>` pages with real password-reset flows, fills the
existing account dialog Password tab opened by `?account=password`, introduces
the `password_resets` table, and coordinates with:

- 0009 for the account dialog surface.
- 0010 for transactional email, including a required sensitive-outbox amendment
  before reset links can be sent.
- 0012 for `revokeAllForUserExceptSession` session semantics.

This task batch is a plan for implementation. It does not authorize adding an
`/account/security` route, persisting raw reset URLs in plaintext outbox rows,
or treating lowercase UI keys as API error codes.

## Task Order

| # | Task file | Purpose | Dependencies | Status |
| --- | --- | --- | --- | --- |
| 01 | [01-data-model-and-migration.md](01-data-model-and-migration.md) | Add `password_resets` schema, migration, and repository | 0001 | shipped |
| 02 | [02-token-helpers-and-config.md](02-token-helpers-and-config.md) | Add reset token config/helpers, redaction, and new-password validation | 01 | shipped |
| 03 | [03-auth-session-repository-work.md](03-auth-session-repository-work.md) | Add password hash update and non-current session revocation helpers | 01, 02, 0012 | shipped |
| 04 | [04-graphql-sdl-and-resolvers.md](04-graphql-sdl-and-resolvers.md) | Add `requestPasswordReset`, `resetPassword`, and `changePassword` API behavior | 01, 02, 03, 05 | shipped |
| 05 | [05-email-outbox-integration.md](05-email-outbox-integration.md) | Align with 0010 email templates and sensitive outbox requirements | 0010 | shipped |
| 06 | [06-rate-limiting.md](06-rate-limiting.md) | Harden existing auth rate limiting and anonymous GraphQL detection | 04 | shipped |
| 07 | [07-dashboard-graphql-and-hooks.md](07-dashboard-graphql-and-hooks.md) | Add typed dashboard mutation documents and hooks | 04 | shipped |
| 08 | [08-dashboard-routes-and-forms.md](08-dashboard-routes-and-forms.md) | Replace reset panels and fill account dialog Password tab | 07, 0009 | shipped |
| 09 | [09-i18n.md](09-i18n.md) | Update existing auth/account/email i18n namespaces | 08 | shipped |
| 10 | [10-tests.md](10-tests.md) | Add backend, helper, frontend, redaction, and rate-limit tests | 01-09 | shipped |
| 11 | [11-docs-rollout-manual-qa.md](11-docs-rollout-manual-qa.md) | Update docs, rollout notes, and manual QA checklist | 01-10 | shipped |

## Dependency Graph

```text
0010 sensitive outbox ──> 05 email integration ──┐
                                                  ├── 04 GraphQL resolvers ──> 06 rate limiting
01 data model ──> 02 token/config ──> 03 repos ──┘             │
                                                               ├── 07 dashboard GraphQL/hooks
0009 account dialog ───────────────────────────────────────────┘
07 dashboard hooks ──> 08 routes/forms ──> 09 i18n
01-09 ──> 10 tests ──> 11 docs/rollout/manual QA
0012 session repo helper ──> 03 repos ──> 04 changePassword
```

## Suggested Reviewable Commit Sequence

1. `docs: revise 0011 spec and tasks`
2. `feat(email): support sensitive token-bearing outbox content` (0010
   dependency)
3. `feat(api): add password reset schema and repository`
4. `feat(api): add reset token config validation and redaction helpers`
5. `feat(api): add password identity and session repo helpers`
6. `feat(api): implement password reset and change mutations`
7. `feat(api): harden auth mutation rate limiting`
8. `feat(dashboard): wire password reset and change forms`
9. `test/docs: complete edge coverage rollout docs and manual QA`

Run `pnpm db:generate` after schema changes and `pnpm codegen` after GraphQL SDL
or dashboard operation changes. Before implementation is considered complete,
run the relevant package tests plus `pnpm codegen:check`, `pnpm db:check`,
`pnpm typecheck`, and `pnpm lint`.

## Cross-Spec Dependencies

- **0010 transactional email infrastructure:** password reset email cannot ship
  until 0010 task 07 or an equivalent accepted design keeps token-bearing outbox
  content out of plaintext database columns.
- **0012 session management:** `revokeAllForUserExceptSession({ userId,
  sessionId, now })` is required. If 0012 has not shipped, add the helper here
  with 0012-compatible semantics.
- **0009 user account & profile:** password change lives in the existing global
  account dialog Password tab. No `/account/security` route is allowed.

## Completion Checklist

- [ ] Spec status and task docs reflect the revised decisions.
- [ ] `password_resets` stores only token hashes, not raw tokens or raw IPs.
- [ ] Reset tokens are short-lived, single-use, replay-safe, and superseded on
  newer requests.
- [ ] Reset email sending depends on the 0010 sensitive-outbox solution.
- [ ] `requestPasswordReset` never reveals account existence and is rate-limited.
- [ ] `resetPassword` atomically consumes the token, updates the password, clears
  cookies defensively, and revokes every session.
- [ ] `changePassword` keeps the current session and revokes non-current sessions
  only when `signOutOtherSessions !== false`.
- [ ] API errors use shared uppercase `ErrorCode` values.
- [ ] The dashboard uses `/forgot-password`, `/reset-password/<token>`, and
  `?account=password`; it does not add `/account/security`.
- [ ] Logs and persisted reset/email body content contain no raw token, reset
  URL, token hash, password, email body plaintext, or GraphQL variables.
  Plaintext `recipient_email` remains governed by 0010 until that spec changes
  it.
- [ ] Backend, dashboard, redaction, rate-limit, and manual QA checks cover the
  documented matrix.
