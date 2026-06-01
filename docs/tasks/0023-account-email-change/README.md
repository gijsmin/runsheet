# 0023 Account Email Change Tasks

## Spec

[docs/specs/0023-account-email-change.md](../../specs/0023-account-email-change.md)
— Status: **shipped**.

> Audit (2026-05-21): every task in this directory has landed on
> `main` — `email_change_requests` table, confirmation + cancel
> token helpers, request/confirm/cancel mutations, REST cancel
> route, two email templates, Profile tab dialog and pending state,
> `/verify-email?intent=email_change` branching, and
> `/cancel-email-change` landing route. Status column below has been
> bulk-updated from `todo` to `shipped`. The blocker preconditions
> below (0017 + 0018 shipped) are satisfied.

Task files assume the spec's recommended defaults:

- **New-email uniqueness check**: reject any other user owning
  the email regardless of verification state
- **Google identity force-disconnect**: preserve (do NOT force-
  disconnect on email change)
- **Token TTL**: 24h (matches 0017)
- **Session revocation scope**: all sessions
- **Cancel link in old-email notification**: include
- **Landing route**: reuse `/verify-email?token=...` with
  `intent=email_change` param

## Overview

Spec 0023 introduces:

- One new table (`email_change_requests`).
- Three new GraphQL mutations (`requestEmailChange`,
  `cancelEmailChange`, `confirmEmailChange`).
- One new REST route (`GET /auth/email-change/cancel?token=...`)
  for the old-email cancel link.
- Two new email templates
  (`system.email_change_requested.v1`,
  `system.email_change_confirmed.v1`).
- "Change email" button + dialog on the account dialog Profile
  tab; pending-state display.
- New env var: `EMAIL_CHANGE_CANCEL_TOKEN_SECRET`.
- Reuses 0017's verification token mechanism and
  `users.email_verified_at`.
- No new permission keys; no new `activity_log` rows.

## Task Order

| # | Task file | Purpose | Dependencies | Status |
|---|-----------|---------|--------------|--------|
| 01 | [01-docs-amendments.md](01-docs-amendments.md) | Amend `docs/specs/0009-user-account-and-profile.md` Open Questions with forward reference; update users domain doc with email-change flow note | spec decisions locked + 0017 shipped | shipped |
| 02 | [02-backend-schema-migration.md](02-backend-schema-migration.md) | `email_change_requests` table | 01 | shipped |
| 03 | [03-backend-token-mechanism.md](03-backend-token-mechanism.md) | Confirmation token reuses 0017 helper; cancel token HMAC mechanism + env var | 02 | shipped |
| 04 | [04-backend-request-email-change.md](04-backend-request-email-change.md) | `requestEmailChange` mutation + dual email enqueue (verification to new, security notification to old) + rate limit | 03 | shipped |
| 05 | [05-backend-confirm-email-change.md](05-backend-confirm-email-change.md) | `confirmEmailChange` mutation + atomic update of users + auth_identities + email_verified_at + session revocation | 04 | shipped |
| 06 | [06-backend-cancel-email-change.md](06-backend-cancel-email-change.md) | `cancelEmailChange` GraphQL mutation + `GET /auth/email-change/cancel?token=...` REST route | 04 | shipped |
| 07 | [07-backend-email-templates.md](07-backend-email-templates.md) | Register `system.email_change_requested.v1` + `system.email_change_confirmed.v1` templates | 04, 05 | shipped |
| 08 | [08-backend-tests.md](08-backend-tests.md) | Integration tests for request / confirm / cancel + token edges + race conditions | 04–07 | shipped |
| 09 | [09-dashboard-ui-i18n-tests-and-qa.md](09-dashboard-ui-i18n-tests-and-qa.md) | Profile tab "Change email" button + dialog + pending state + landing-route extension + i18n + tests + manual QA | 04–07 | shipped |

## Dependency Graph

```
01 docs amendments
   └── 02 schema migration
         └── 03 token mechanism
               └── 04 requestEmailChange
                     ├── 05 confirmEmailChange
                     ├── 06 cancelEmailChange (mutation + REST)
                     ├── 07 email templates
                     └── 08 backend tests
                           └── 09 dashboard UI + i18n + tests + manual QA
```

## Suggested Implementation Sequence

1. Land **01** standalone (docs).
2. Land **02 + 03** as one schema + token PR.
3. Land **04 + 05 + 06 + 07 + 08** as one backend PR.
4. Land **09** as one dashboard PR.

Total: 9 tasks. PR cadence: 4 PRs.

## Cross-Spec Dependencies

- **Hard prereq: 0017** (verification token helper + `email_verified_at`).
- **Soft coordination: 0018** (Google identity divergence — task 09
  surfaces the divergence informationally without force-
  disconnect).
- **Touches 0019** (the two new templates are mandatory; no
  preference gating).

## Out of Scope

- Multiple email addresses per user.
- Email aliases.
- Workspace-scoped email change.
- 2FA gating on email change.
- Email-history audit table.
- Force-disconnect Google identity on email mismatch (per
  Decisions Applied default).

## Completion Checklist

- [ ] `email_change_requests` table exists with documented
  schema and indexes.
- [ ] `EMAIL_CHANGE_CANCEL_TOKEN_SECRET` env var documented.
- [ ] `requestEmailChange`, `confirmEmailChange`, `cancelEmailChange`
  mutations exist with documented authorization, validation,
  rate-limit behavior.
- [ ] Two new emails enqueued on request (verification to new,
  security notification to old).
- [ ] Confirmation atomically updates `users.email`,
  `auth_identities.email`, `auth_identities.providerAccountId`,
  `users.email_verified_at`, and revokes all sessions.
- [ ] Cancel works from both in-app button and old-email link.
- [ ] New-email uniqueness race handled at confirm time.
- [ ] Profile tab shows pending state and Change-email button.
- [ ] Landing route handles `intent=email_change` (or dedicated
  route per spec Open Question).
- [ ] Two new mandatory email templates registered.
- [ ] No new `activity_log` rows; structured logs only.
- [ ] No new permission keys.
- [ ] Google identity preserved by default; divergence surfaced
  informationally.
- [ ] i18n keys under `account.profile.email.change.*` +
  `auth.emailChange.*` present.
- [ ] Backend + dashboard tests pass; manual QA logged.
