# 0018 Google OAuth / Social Sign-in Tasks

Spec: [docs/specs/0018-google-oauth-social-sign-in.md](../../specs/0018-google-oauth-social-sign-in.md) — Status: shipped.

> Audit (2026-05-21): every task in this directory has landed on
> `main` — OAuth start/callback routes, state cookie, ID-token
> verification, identity-linking helpers, avatar import,
> `disconnectGoogleIdentity` mutation, account-dialog Google tab,
> login/register/invitation Google buttons, security email
> templates, and tests/observability. Production deployment still
> requires Google Cloud Console credentials per spec rollout notes.

These tasks implement Google OAuth sign-in, sign-up, signed-in account
linking, disconnect protection, invitation acceptance via Google,
dashboard UI, i18n, tests, observability, security emails, and rollout
notes. They intentionally avoid Calendar integration, non-Google
providers, SAML/SSO, TOTP, magic links, and account email change.

## Recommended Implementation Order

| Order | Task | Purpose | Depends on |
| --- | --- | --- | --- |
| 00 | [00-decisions-and-spec-cleanup.md](00-decisions-and-spec-cleanup.md) | Lock remaining deployment decisions and align reference docs. | none |
| 01 | [01-prep-account-tab-and-auth-identities-repo.md](01-prep-account-tab-and-auth-identities-repo.md) | Small prep for account tab and identity repository reads/deletes. | 00 |
| 02 | [02-oauth-config-env-and-csp.md](02-oauth-config-env-and-csp.md) | Env validation, dependency install, CSP rollout plan. | 00 |
| 03 | [03-oauth-state-and-token-verification.md](03-oauth-state-and-token-verification.md) | One-time state table/repo/cookie helper and Google ID-token verifier. | 02 |
| 04 | [04-google-oauth-start-and-callback-routes.md](04-google-oauth-start-and-callback-routes.md) | REST start/callback route shell with state consume and token validation. | 03 |
| 05 | [05-auth-identity-linking-helpers.md](05-auth-identity-linking-helpers.md) | Sign-in, sign-up, and signed-in link flow helpers. | 04 |
| 06 | [06-graphql-user-google-identity-and-disconnect.md](06-graphql-user-google-identity-and-disconnect.md) | `User.googleIdentity` and `disconnectGoogleIdentity`. | 01, 05 |
| 07 | [07-google-avatar-import.md](07-google-avatar-import.md) | Best-effort post-transaction Google avatar import. | 05 |
| 08 | [08-dashboard-auth-buttons-and-callback-ui.md](08-dashboard-auth-buttons-and-callback-ui.md) | Login/register Google buttons and generic OAuth failure UI. | 04, 05 |
| 09 | [09-account-dialog-google-tab.md](09-account-dialog-google-tab.md) | Real account Google tab with connect/disconnect UI. | 06, 08 |
| 10 | [10-invitation-acceptance-google-flow.md](10-invitation-acceptance-google-flow.md) | Backend and dashboard invitation acceptance via Google. | 04, 05, 08 |
| 11 | [11-tests-observability-and-rollout.md](11-tests-observability-and-rollout.md) | Cross-flow negative tests, log/email assertions, rollout readiness. | 06, 07, 09, 10 |

## Parallelizable Tasks

- Tasks 01 and 02 can run in parallel after task 00.
- Task 07 can start after task 05 without waiting for dashboard tasks.
- Task 08 can start once task 04 defines URL contracts, then finish after
  task 05 defines redirect/failure codes.
- Task 09 can start after task 06 defines GraphQL shape.
- Task 10 can start after task 04 defines state intent handling and task
  05 defines shared sign-in/sign-up helpers.

Avoid parallel edits to the same files. In particular:

- `apps/api/schema/auth.schema.graphql` is owned by task 06.
- `apps/api/src/modules/auth/routes.ts` is owned by task 04.
- `apps/api/src/modules/auth/oauth/**` is split by concern: state/token
  in task 03, routes in task 04, flow helpers in task 05, avatar import
  in task 07.
- `packages/i18n/src/locales/en/auth.ts` is shared by tasks 08 and 10;
  coordinate or land task 08 first.
- `packages/i18n/src/locales/en/account.ts` is owned by task 09.

## Blocking Decisions

1. **Production enablement.** No feature flag. Configure Google Cloud OAuth
   credentials before production deploy because dashboard buttons are always
   visible once this code ships.
2. **CSP ownership.** Recommendation: keep CSP report-only/enforcement in
   a standalone security PR unless operations explicitly wants it inside
   the OAuth epic.

Both decisions are deployment choices, not product behavior. The core
security model is otherwise locked in the spec.

## Risk Areas

- OAuth state replay: a signed cookie alone is insufficient. The
  implementation must use server-side atomic state consume.
- Account merging: email match alone must never merge an unauthenticated
  Google callback into an existing password account.
- Token validation: reject wrong nonce, wrong audience, wrong issuer,
  expired token, bad signature, invalid `azp`, and unverified email where
  required.
- Cookie cleanup: callback failure must clear `rs_oauth_state`.
- Avatar import: external fetch and S3 writes must run after identity
  transaction commit and must be SSRF-aware.
- Disconnect protection: test both last identity and sole-owner/no-password
  cases.
- Logging: never log tokens, cookies, raw state, raw nonce, PKCE verifier,
  raw Google `sub`, raw invitation tokens, or email bodies.

## Definition of Done

- Spec 0018 and this task directory remain internally consistent.
- Exactly two OAuth REST routes exist: start and callback.
- No GraphQL start/sign-in/connect mutation exists.
- All backend auth writes use repository methods and transactions per the
  operating manual.
- `pnpm codegen` and `pnpm codegen:check` are run after SDL or dashboard
  GraphQL changes.
- Relevant API unit/integration tests and dashboard pure helper tests pass.
- Manual QA covers login, register, account linking, disconnect protection,
  and invitation acceptance.
- Rollout notes document env, Google Console redirect URI,
  monitoring, state cleanup, and CSP report-only sequencing.
