# 0017 Email Verification Tasks

## Spec

[docs/specs/0017-email-verification.md](../../specs/0017-email-verification.md)
— Status: **shipped**.

> Audit (2026-05-21): all 9 tasks remain `implemented` in this README;
> spec promoted from `approved` to `shipped` to match reality.

This task directory is the implementation record for spec 0017. The
MVP decisions remain as recorded in the spec.

Locked MVP decisions:

- **Login gate**: no gate, badge/Profile-tab only.
- **Invitation-accept gate**: no.
- **Destructive-action gate**: no.
- **Token TTL**: 24h.
- **Auto-send at registration**: yes.
- **Existing users**: remain unverified; no backfill.
- **Persistent in-app nudge**: Profile tab only, no dashboard-wide
  banner and no registration success hint.
- **Email template**: reuse `system.email_verification.v1`; no new
  template.
- **Activity**: structured logs only; no `activity_log` rows.

Do not implement login gating, invitation gating, destructive-action
gating, dashboard-wide banners, activity rows, phone verification,
multiple emails, workspace verified-email settings, or cleanup jobs in
this task set.

## Overview

Spec 0017 introduces:

- One nullable column on `users` (`email_verified_at`).
- One new table (`email_verifications`) with a single-use token
  mechanism.
- Two new GraphQL mutations (`requestEmailVerification`,
  `verifyEmail`).
- One new public dashboard route (`/verify-email?token=...`).
- "Verified" badge + "Send verification email" button in the account
  dialog Profile tab.
- Auto-send hook in the existing `register` mutation.
- Env/config for token secret, TTL, resend limits, verify-submit
  throttle, and public app origin.
- Token/outbox invariant: no active verification token exists unless the
  matching outbox row was successfully enqueued.
- i18n keys under `account.profile.verified.*` and `auth.verify.*`.
- No new permission keys; no new `activity_log` rows.

## Task Order

| Order | Task file | Purpose | Dependencies | Status |
| --- | --- | --- | --- | --- |
| 00 | [00-spec-design-alignment.md](00-spec-design-alignment.md) | Keep spec/tasks/design references approval-ready and document cross-doc alignment work. | none | implemented |
| 01 | [01-backend-schema-migration.md](01-backend-schema-migration.md) | Add `users.email_verified_at`, `email_verifications`, indexes, constraints, and generated migration artifacts. | 00 | implemented |
| 02 | [02-backend-token-mechanism-and-repo.md](02-backend-token-mechanism-and-repo.md) | Token/config helpers, HMAC hash, collision retry, resend counters, serialization, repository, URL helper, env validation, redaction. | 01 | implemented |
| 03 | [03-backend-request-and-verify-mutations.md](03-backend-request-and-verify-mutations.md) | `requestEmailVerification` + privacy-safe `verifyEmail` GraphQL mutations, rate limits, and token/outbox invariant. | 02 | implemented |
| 04 | [04-backend-register-auto-send-hook.md](04-backend-register-auto-send-hook.md) | Extend `register` with post-commit best-effort verification token+outbox transaction. | 03 | implemented |
| 05 | [05-email-template-url-builder-i18n.md](05-email-template-url-builder-i18n.md) | Exact template variables, `/verify-email?token=...` URL builder, preview data, and i18n keys. | 02, 03 | implemented |
| 06 | [06-dashboard-profile-tab.md](06-dashboard-profile-tab.md) | gql.tada request document + hook + Profile tab Verified badge and send-verification CTA. | 03, 05 | implemented |
| 07 | [07-verification-landing-route.md](07-verification-landing-route.md) | gql.tada verify document + public `/verify-email` route + anonymous/signed-in states. | 03, 05 | implemented |
| 08 | [08-tests-and-manual-qa.md](08-tests-and-manual-qa.md) | Backend, helper, dashboard, log-safety, rate-limit, concurrency, and manual QA coverage. | 01-07 | implemented |

## Dependency Graph

```text
00 spec/design alignment
  └── 01 schema migration
        └── 02 token/config/repository helpers
              ├── 03 request + verify mutations
              │     └── 04 register auto-send hook
              ├── 05 email URL/template/i18n
              │     ├── 06 dashboard Profile tab
              │     └── 07 verification landing route
              └── 08 tests and manual QA
```

## Suggested Implementation Sequence

1. Land **00** as a docs-only approval/readiness check if needed.
2. Land **01 + 02** as the schema, config, token, repository, URL-helper
   PR.
3. Land **03 + 04** as the backend mutation and registration-hook PR.
4. Land **05 + 06 + 07** as the email/i18n/dashboard PR.
5. Land **08** with tests and manual QA evidence, or include its checks
   with the implementation PRs when the repo convention prefers that.

Total: 9 tasks including the repo-conventional `00` alignment task.
Suggested PR cadence: 4-5 PRs.

## Parallelizable Tasks

- After task 02, tasks 03 and 05 can proceed in parallel if they avoid
  conflicting helper edits.
- Tasks 06 and 07 can proceed in parallel after tasks 03 and 05, with
  task 06 owning Profile-tab files and task 07 owning the route files.
- Task 08 starts after implementation slices exist.

Avoid parallel edits to the same files:

- `apps/api/schema/auth.schema.graphql` is owned by task 03.
- `apps/api/src/core/http/rate-limit.ts` is owned by task 03.
- `apps/api/src/modules/auth/helpers/*email-verification*` is introduced
  by task 02 and consumed by tasks 03-04.
- `packages/email/src/build-url.ts` is owned by task 05.
- `packages/i18n/src/locales/en/account.ts` and
  `packages/i18n/src/locales/en/auth.ts` are owned by task 05.
- Profile-tab component files are owned by task 06.
- `_auth/verify-email.tsx` and route state helpers are owned by task 07.

## Cross-Spec Dependencies

- **Depends on 0010** for the transactional email outbox; the existing
  `system.email_verification.v1` template is reused.
- **Follows 0011** for token hashing/index conventions and auth
  rate-limit patterns.
- **Coordinates with 0018** because `users.email_verified_at` can support
  safe OAuth auto-linking decisions after 0017 is live. If 0018 creates
  Google-only users first, it must explicitly decide whether Google
  `email_verified=true` initializes `users.email_verified_at` or remains
  separate.
- **Coordinates with 0023** because email change owns future mutation of
  `users.email`; `email_verified_at` verifies only the current
  `users.email` value. Future email-change routes must align with the
  public `/verify-email?token=...` route shape or explicitly choose a
  separate route.

## Commands

Use actual repo scripts when the corresponding implementation task
touches code:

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

For docs-only cleanup, run lightweight markdown/stale-reference checks.

## Risk Areas

- Route path must be `/verify-email?token=...`, not an auth-prefixed
  route or a path-segment token route.
- `_auth` is pathless, but `/verify-email` must not be treated as an
  auth form that redirects signed-in users.
- `VerifyEmailPayload.user` must stay nullable and privacy-safe.
- Invalid/replayed/expired/etc. token failures must all be generic
  `INVALID_INPUT`.
- Explicit requests must not leave active tokens without enqueued outbox
  rows.
- Registration auto-send is post-commit best effort; registration stays
  successful on enqueue failure.
- Resend supersedes prior active tokens; only the newest link works.
- Concurrent resend requests must leave exactly one active row.
- Verify-token submit throttling is separate from resend buckets.
- Logs must not contain raw email, raw token, token hash, full verify
  URL, rendered body, GraphQL variables, or plaintext recipient address.

## Completion Checklist

- [x] `users.email_verified_at` column exists.
- [x] `email_verifications` table exists with documented columns,
  indexes, and constraints.
- [x] `TOKEN_SECRET`, TTL constants, resend limits,
  verify-submit throttle, and public app origin are documented and
  validated.
- [x] `requestEmailVerification` and `verifyEmail` mutations exist with
  documented authorization, privacy-safe response, generic invalid-link
  behavior, and rate limits.
- [x] No active verification token exists unless its matching outbox row
  was successfully enqueued.
- [x] `register` commits user/session creation first, then runs
  verification token+outbox enqueue in a separate best-effort
  transaction; enqueue failure does not roll back registration.
- [x] `/verify-email?token=...` landing route is public and works for
  anonymous and signed-in users.
- [x] Profile tab renders "Verified" badge when
  `emailVerifiedAt IS NOT NULL`; renders "Send verification email"
  button when null.
- [x] No new `activity_log` rows.
- [x] No new permission keys.
- [x] i18n keys under `account.profile.verified.*` and
  `auth.verify.*` exist.
- [x] Backend, helper, dashboard, rate-limit, log-safety, concurrency,
  and manual QA checks cover the documented matrix.
