# Account Email Address Change

## Status

shipped

> **Updated 2026-07-04:** `EMAIL_CHANGE_CANCEL_TOKEN_SECRET` was removed — the
> cancel token now hashes with `TOKEN_SECRET`. Cancel and confirm tokens stay
> separated by distinct storage + lookup, not by a distinct key. References to
> the old env var below are historical.

The account email-change flow has landed on `main`
(`email_change_requests` table, `requestEmailChange`,
`confirmEmailChange`, `cancelEmailChange` GraphQL mutations, REST
cancel-token route at `/auth/email-change/cancel`, two email templates,
profile-tab dialog, pending-state UI, `/verify-email?intent=email_change`
branch, `/cancel-email-change` landing route). Hard dependency on
[0017-email-verification.md](0017-email-verification.md) is satisfied;
coordinates with
[0018-google-oauth-social-sign-in.md](0018-google-oauth-social-sign-in.md).

## Audit notes (2026-05-21)

- Final status: `shipped`.
- Evidence:
  - Schema/migration `0010_email_change_requests.sql` and
    `apps/api/src/db/schema/email-change-requests.ts`.
  - Mutations
    [apps/api/src/modules/auth/mutations/request-email-change.ts](../../apps/api/src/modules/auth/mutations/request-email-change.ts),
    `confirm-email-change.ts`, `cancel-email-change.ts`, and
    `cancel-email-change-by-token.ts`.
  - Token helpers + tests:
    `apps/api/src/modules/auth/helpers/email-change-token.test.ts` and
    `…/email-change-cancel-token.test.ts`.
  - Integration test
    `apps/api/src/modules/auth/email-change.integration.test.ts`.
  - Templates `system.email_change_requested.v1` and
    `system.email_change_confirmed.v1` registered in
    `packages/email/src/registry.ts`.
  - Dashboard: `apps/dashboard/src/routes/_auth/cancel-email-change.tsx`,
    branching in `apps/dashboard/src/routes/_auth/verify-email.tsx` on
    `intent=email_change`, dialog at
    `apps/dashboard/src/modules/account/components/request-email-change-dialog.tsx`,
    helper + tests at
    `apps/dashboard/src/modules/account/lib/email-change-pending.test.ts`
    and `…/email-change-request-form.test.ts`.
- Remaining gaps: none material.

## Context

The `users.email` column is set at registration and is currently
immutable from the product surface. Spec 0009 §Open Questions and
§Non-Goals explicitly defer email change:

> Email change is intentionally out of scope here because it touches
> auth identity and may require email verification + session
> invalidation. Tracked as an open question and slated for a future
> spec.

The flow has several constraints baked in:

- The password identity (`auth_identities` with `provider="password"`)
  uses `providerAccountId = normalizedEmail`. Changing the email
  requires updating this row's `email` and `providerAccountId`
  atomically.
- If a Google identity exists (from
  [0018-google-oauth-social-sign-in.md](0018-google-oauth-social-sign-in.md)),
  the OAuth identity's email claim may now diverge from the password
  identity's email. The spec must answer whether to leave the Google
  identity in place or force-disconnect it.
- Sessions are user-scoped and persist across the change; the spec
  must answer whether to revoke them.
- 0017's email-verification token mechanism is reused; the new email
  must be verified before the change takes effect.

This spec gives signed-in users a verified-handover flow with both-
side confirmations (old + new email) so attacker-driven email
takeovers are immediately surfaced and recoverable.

Affected personas: every authenticated user with a password identity.

## Goals

- Let a signed-in user request an email-address change.
- Send a verification email to the new address, plus a security-
  notification email to the old address.
- Allow the user to cancel the pending change before confirmation.
- On confirmation, atomically update `users.email`,
  `auth_identities.email`, `auth_identities.providerAccountId`, and
  flip `users.email_verified_at` to the new confirmation timestamp.
- Revoke all sessions after a successful change (forcing re-login).
- Surface "Change email" button in the account dialog Profile tab
  email field.
- Reuse the 0017 verification token mechanism (no new token type).
- Localize new copy under `account.profile.email.change.*` and
  `auth.emailChange.*`.

## Non-Goals / Out of Scope

- **Multiple email addresses per user.**
- **Email aliases.**
- **Domain transfer** (e.g. moving from a personal Gmail to a work
  Google Workspace email while keeping the same Google OAuth
  identity).
- **Workspace-scoped email change** (this is account-level only).
- **2FA / TOTP gating on email change** — owned by a future 2FA
  spec; for now, the change confirmation token + old-email
  notification provide the security surface.
- **Email-history audit table.** The previous email is not retained
  in a separate audit; activity-log structured-log events capture
  the transition.
- **Force-disconnecting Google identity on email-mismatch** by
  default. Default behavior preserves the Google identity even if
  its email diverges from the new account email — see §Open
  Questions.

## Product Docs Consulted

- [docs/README.md](../README.md)
- [docs/product/mvp.md](../product/mvp.md) §Authentication
- [docs/designs/account/account-dialog.profile.png](../designs/account/) — Profile tab email field

## Domain Docs Consulted

- [docs/domains/users-roles-and-permissions.md](../domains/users-roles-and-permissions.md)
- [docs/ai/CONVENTIONS.md](../ai/CONVENTIONS.md) §Token Conventions
- [docs/dev/operating-manual.md](../dev/operating-manual.md)
- [docs/dev/auth.md](../dev/auth.md)
- [docs/specs/0009-user-account-and-profile.md](0009-user-account-and-profile.md)
  §Open Questions
- [docs/specs/0011-password-reset-and-password-change.md](0011-password-reset-and-password-change.md)
- [docs/specs/0017-email-verification.md](0017-email-verification.md)
- [docs/specs/0018-google-oauth-social-sign-in.md](0018-google-oauth-social-sign-in.md)

## Dependencies

- **Hard:** [0017-email-verification.md](0017-email-verification.md).
  Reuses the verification token mechanism and the `users.email_verified_at`
  column.
- **Soft (coordination):**
  [0018-google-oauth-social-sign-in.md](0018-google-oauth-social-sign-in.md).
  Defines what happens when the user's email changes and the Google
  identity's email no longer matches.

## Decisions Applied

- **New table: `email_change_requests`.** Tracks pending changes with
  one active per user.
- **Two emails on request**: one to the **new email** with the
  verification link (reuses `system.email_verification.v1` template
  but with an `intent="email_change"` query parameter on the URL so
  the landing route routes appropriately); one to the **old email**
  with a "Change requested" security notification including a Cancel
  link bound to the pending row.
- **Confirmation atomicity**: a single transaction updates
  `users.email`, `auth_identities.email`,
  `auth_identities.providerAccountId`, sets `users.email_verified_at
  = now()`, marks the request row consumed, and revokes all sessions.
- **Session revocation scope**: all sessions revoked (matches 0011's
  reset-password behavior). User must re-log-in. Default is **all
  sessions** rather than other-than-current because email change is
  a security-significant event.
- **Cancel via either side**: the old-email Cancel link AND a
  Cancel button in the account dialog both cancel the pending
  request without changing state.
- **One active request per user**: the DB enforces one unconsumed
  unsuperseded row per user. Requesting a new change supersedes
  prior rows.
- **New email uniqueness check**: reject if any other user already
  owns the normalized new email, regardless of verification state
  (`EMAIL_ALREADY_IN_USE`). The check runs at request time AND again
  inside the confirm transaction (race protection).
- **Google identity divergence**: by default, the Google identity is
  preserved even if Google's email no longer matches the new account
  email. The Profile tab surfaces this divergence as informational.
  Reviewer may flip the default in §Open Questions.
- **Activity is structured-log only**, matching 0017's pattern.
  Events: `auth.email_change_requested`,
  `auth.email_change_confirmed`, `auth.email_change_cancelled`.
- **No new permission keys.** All mutations are caller-scoped.

## Data Model Changes

One new table: `email_change_requests`.

| Column | Type | Notes |
| --- | --- | --- |
| `id` | uuid PK | |
| `user_id` | uuid FK `users.id` ON DELETE CASCADE | |
| `old_email` | text NOT NULL | normalized snapshot |
| `new_email` | text NOT NULL | normalized requested email |
| `token_hash` | varchar(24) NOT NULL | HMAC-SHA256 keyed by `TOKEN_SECRET`, truncated to 24 base64url chars |
| `cancel_token_hash` | varchar(24) NOT NULL | HMAC-SHA256 keyed by `EMAIL_CHANGE_CANCEL_TOKEN_SECRET`, truncated to 24 base64url chars |
| `expires_at` | timestamptz NOT NULL | request creation + `EMAIL_CHANGE_TTL_HOURS` (default 24h) |
| `requested_ip` | text NULL | best-effort |
| `requested_user_agent` | text NULL | best-effort |
| `consumed_at` | timestamptz NULL | set on successful confirm |
| `cancelled_at` | timestamptz NULL | set on cancel |
| `superseded_at` | timestamptz NULL | set when a new request supersedes |
| `created_at` | timestamptz NOT NULL DEFAULT now() | |

Indexes:

- UNIQUE on `token_hash` (consume by hash).
- UNIQUE on `cancel_token_hash` (cancel-link lookup).
- UNIQUE partial on `(user_id) WHERE consumed_at IS NULL AND cancelled_at IS NULL AND superseded_at IS NULL` — one active request per user.
- Index on `(user_id)` and `(new_email)`.

CHECK constraint: at most one of `consumed_at`, `cancelled_at`,
`superseded_at` is set.

**Token shapes.** Raw tokens are 18 random bytes encoded as base64url,
which yields exactly 24 URL-safe characters (144 bits of entropy).
This matches the outward user-action link convention and is still well
above brute-force feasibility. Stored hashes remain
24 base64url chars (HMAC-SHA256 sliced).

`users` and `auth_identities` schemas are unchanged; only their rows
are updated by the confirmation transaction.

## API or Handler Changes

After editing SDL, run `pnpm codegen`.

### Schema additions

```graphql
type EmailChangeRequest {
  id: ID!
  newEmail: String!
  expiresAt: DateTime!
  createdAt: DateTime!
}

extend type User {
  pendingEmailChange: EmailChangeRequest
}

type RequestEmailChangePayload {
  request: EmailChangeRequest!
}

type CancelEmailChangePayload {
  user: User!
}

type ConfirmEmailChangePayload {
  user: User!
}

extend type Mutation {
  requestEmailChange(newEmail: String!): RequestEmailChangePayload!
  cancelEmailChange: CancelEmailChangePayload!
  confirmEmailChange(token: String!): ConfirmEmailChangePayload!
}
```

### Resolver behavior

`requestEmailChange(newEmail)`:

1. `requireAuth(ctx)`.
2. Normalize and validate `newEmail`.
3. Reject if `newEmail` matches the current `users.email`
   (`INVALID_INPUT`).
4. Reject if another user's `users.email` matches the normalized new
   email (`EMAIL_ALREADY_IN_USE`).
5. Inside a transaction: supersede prior unconsumed/uncancelled
   request rows for the user; insert a new row.
6. Best-effort enqueue:
   - `system.email_verification.v1` (with `intent="email_change"`
     URL param) to the new email.
   - `system.email_change_requested.v1` (new template) to the old
     email with a Cancel link.
7. Return `{ request }`.

`cancelEmailChange`:

1. `requireAuth(ctx)`.
2. Find the active request for `ctx.user.id`. If none, no-op.
3. Mark `cancelled_at = now()`.
4. Best-effort enqueue `system.email_change_cancelled.v1` to the
   new email (informational; the new address may not yet have been
   verified but should know the attempt was cancelled).
5. Return the refreshed user.

`confirmEmailChange(token)`:

1. Authentication is **optional**. The token proves ownership of
   the new email.
2. Look up by `token_hash`. If none / expired / consumed /
   cancelled / superseded, return `INVALID_INPUT`.
3. Inside the transaction, after locking the user row, re-check
   `repos.users.findByEmail(newEmail)`. If another user owns it,
   reject with `EMAIL_ALREADY_IN_USE` and do NOT mark the token
   consumed.
4. Inside a transaction:
   - Update `users.email = new_email`, `users.email_verified_at = now()`.
   - Update the password `auth_identities` row's `email` and
     `providerAccountId = normalizedEmail`.
   - Mark the request row consumed.
   - Revoke all sessions for the user via
     `repos.authSessions.revokeAllForUser`.
   - Clear auth cookies on the response.
5. Best-effort enqueue `system.email_change_confirmed.v1` to the
   new email and a second copy to the old email (security
   notification "Your account email has changed").
6. Return the refreshed user (the dashboard will redirect the user
   to login).

### Cancel via email

Cancel from the old-email link is processed by a dashboard landing
route `/cancel-email-change?token=<rawCancelToken>` that auto-submits
a new public GraphQL mutation:

```graphql
extend type Mutation {
  cancelEmailChangeByToken(token: String!): SuccessResponse!
}
```

The mutation does not require authentication. It validates the token
format, hashes it with `EMAIL_CHANGE_CANCEL_TOKEN_SECRET`, looks up
the active request by `cancel_token_hash`, and atomically marks it
cancelled via `cancelIfActive`. The cancel-token lookup enforces the
active-and-unexpired predicate (`consumed_at IS NULL AND cancelled_at
IS NULL AND superseded_at IS NULL AND expires_at > now()`) so the
link stops working as soon as the request is consumed, cancelled,
superseded, or expires. No session cookies are touched. A structured
log event `auth.email_change_cancelled` is emitted with
`cancelledBy: "old_email_link"`.

A second active-cancel path remains: the in-app `cancelEmailChange`
mutation (authenticated; same effect; `cancelledBy: "user"`).

### Dashboard GraphQL documents

Under `apps/dashboard/src/graphql/`:

- `mutations/request-email-change.ts`
- `mutations/cancel-email-change.ts`
- `mutations/confirm-email-change.ts`
- `fragments/pending-email-change.ts`
- `UserFieldsFragment` extended with `pendingEmailChange`

Hooks live under `apps/dashboard/src/modules/account/api/` and a
small `apps/dashboard/src/modules/auth/api/` set for the confirm
landing route.

## Permissions

No new permission catalog entries.

## Activity Log

No `activity_log` rows. Structured-log events only:

- `auth.email_change_requested` — fields: `user_id`,
  `old_email_hash`, `new_email_hash`, `request_ip` (per existing
  log redaction).
- `auth.email_change_cancelled` — fields: `user_id`, `cancelled_by`
  (`user` | `old_email_link`).
- `auth.email_change_confirmed` — fields: `user_id`,
  `old_email_hash`, `new_email_hash`, `sessions_revoked_count`.

Per CONVENTIONS, never log raw tokens, raw URLs, or raw email
addresses in plaintext — only hashed forms for diff/audit.

## File Handling, If Relevant

Not applicable.

## Token/Code Handling

Per [docs/ai/CONVENTIONS.md §Token Conventions](../ai/CONVENTIONS.md):

- **Email-change confirmation token**: 18 random bytes encoded as
  base64url (exactly 24 URL-safe chars; 144 bits entropy). Stored as
  HMAC-SHA256 keyed by `TOKEN_SECRET`, truncated to 24 base64url
  chars. Single-use; conditional consume. Shorter than 0011/0017's
  raw tokens for tidier email URLs.
- **Email-change cancel token**: same 24-char shape but HMAC keyed
  by a separate secret (`EMAIL_CHANGE_CANCEL_TOKEN_SECRET`) so a
  leak of one secret cannot forge the other. Single-use; expires
  when the request expires.
- New env var: `EMAIL_CHANGE_CANCEL_TOKEN_SECRET` (required at
  boot in production, ≥32 chars).
- Existing `TOKEN_SECRET` (from 0017) is reused
  for the confirmation token.

## Validation Rules

- `requestEmailChange.newEmail`: required; normalized; valid email
  format; max 254 chars; must differ from current email; must not
  be taken by another user (verified or not).
- `confirmEmailChange.token`: required; base64url; exactly 24 chars.
  Malformed tokens are rejected with `INVALID_INPUT` before any
  database lookup.
- `cancelEmailChangeByToken.token`: required; base64url; exactly 24
  chars; rejected before lookup on format failure.
- Rate limit: max 3 email change requests per user per day, max 10
  per IP per day. Counts include superseded and cancelled rows so
  every attempt costs a slot. Code constants in
  `apps/api/src/modules/auth/constants.ts`
  (`EMAIL_CHANGE_TTL_HOURS`, `EMAIL_CHANGE_REQUESTS_PER_USER_PER_DAY`,
  `EMAIL_CHANGE_REQUESTS_PER_IP_PER_DAY`).
- Email change attempts on a deactivated user account are rejected
  (`UNAUTHENTICATED`).

## State Transitions

| Trigger | From | To | Notes |
| --- | --- | --- | --- |
| `requestEmailChange` | no active request | active request | structured log `auth.email_change_requested`; two emails enqueued |
| `requestEmailChange` again | active request | new active request (prior superseded) | new emails enqueued; prior token invalidated |
| `cancelEmailChange` (in-app) | active request | cancelled | structured log; informational email to new address |
| Cancel via old-email link | active request | cancelled | same as above |
| `confirmEmailChange` (valid token) | active request | consumed; `users.email` updated; sessions revoked | structured log; final emails sent |
| `confirmEmailChange` (invalid) | (any) | unchanged | `INVALID_INPUT` |

## UI Notes

### Account dialog — Profile tab

- Beneath the read-only email field, add a small "Change email"
  button (when no pending change).
- Click opens a confirm dialog: input new email, primary action
  "Send verification". Submit calls `requestEmailChange`.
- When a pending change exists, render an inline status line:
  "Pending change to {new_email}. Check that inbox to confirm." With
  a "Cancel change" button.

### Email-change verification landing route

- The confirmation link delivered to the new email points to
  `/verify-email?token=...&intent=email_change`. The existing
  `_auth/verify-email.tsx` route branches on `intent`:
  - `intent === "email_change"` → call `confirmEmailChange(token)`,
    render copy from `auth.emailChange.landing.*`, primary CTA goes
    to `/login` regardless of prior auth state.
  - default → existing `verifyEmail(token)` behavior unchanged.
- The cancel link delivered to the old email points to
  `/cancel-email-change?token=...`. New route
  `_auth/cancel-email-change.tsx` auto-submits
  `cancelEmailChangeByToken(token)`. Copy from
  `auth.emailChange.cancelLanding.*`.
- On success: render "Email changed. Please sign in again." with a
  CTA to login. The user is signed out by the server (sessions
  revoked).
- On `INVALID_INPUT`: friendly error with a CTA to return to
  account settings (when still signed in) or login.

### Cancel landing route

- `/auth/email-change/cancel?token=...` — non-signed-in landing
  page accessible from the old-email security notification. On
  success: "Email change cancelled. Your account email is
  unchanged." Returns to login or marketing site.

### Loading / error / empty

- Pending state rendered via the `pendingEmailChange` field on the
  bootstrap query; no extra fetch needed.

### Mobile

- Confirm dialog stacks to mobile sheet variant.

### Keyboard / accessibility

- Input focus enters on the new-email field; Esc cancels the
  dialog.
- Landing routes' primary CTAs are default focus.

### i18n

- New namespaces / keys: `account.profile.email.change.*` and
  `auth.emailChange.*` (or reuse `auth.verify.*` if the landing
  route is shared).

## Test Plan

Backend integration (`apps/api/src/modules/auth/`):

- `requestEmailChange` happy path: row inserted, two emails
  enqueued, response includes pending request.
- `requestEmailChange` again supersedes prior row; old token no
  longer resolves.
- `requestEmailChange` with current email → `INVALID_INPUT`.
- `requestEmailChange` with taken email → `EMAIL_ALREADY_IN_USE`.
- `requestEmailChange` rate-limit → `RATE_LIMITED`.
- `cancelEmailChange` via mutation → request cancelled,
  informational email enqueued.
- Cancel via old-email link → request cancelled (anonymous flow).
- `confirmEmailChange` happy path: `users.email` updated,
  `auth_identities.email` and `providerAccountId` updated,
  `email_verified_at = now()`, all sessions revoked, structured log
  emitted.
- `confirmEmailChange` race: another user claims the email between
  request and confirm → `EMAIL_ALREADY_IN_USE`.
- `confirmEmailChange` with expired token → `INVALID_INPUT`.
- `confirmEmailChange` with consumed token → `INVALID_INPUT`.
- `confirmEmailChange` with cancelled token → `INVALID_INPUT`.
- Concurrent confirms on the same token: only one wins.
- After change: previous email's password-reset flow no longer
  resolves to the user (their `auth_identities.providerAccountId`
  has changed).

Backend unit:

- Email normalization helper edge cases.
- Cancel token HMAC round-trip.

Dashboard helper tests:

- Pending-state render predicate from `pendingEmailChange`.
- Confirm dialog input validation.
- Landing route mutation routing (`intent=email_change` vs
  verify-email default).

Manual preview checklist:

- Change email → both inboxes receive expected emails → click new-
  email link → success page → forced re-login → can sign in with
  new email.
- Change email → cancel via in-app button → status clears, no
  further effect.
- Change email → cancel via old-email link → cancellation succeeds
  without sign-in.
- Change email while a Google identity is linked → Google
  identity preserved by default (Profile tab surfaces email
  divergence if any).

## Acceptance Criteria

1. `email_change_requests` table exists with the documented schema
   and indexes.
2. `requestEmailChange`, `cancelEmailChange`, and
   `confirmEmailChange` mutations exist with the documented
   authorization and validation.
3. Two emails sent on request (verification to new, security
   notification to old).
4. Confirmation atomically updates `users.email`,
   `auth_identities.email`, `auth_identities.providerAccountId`,
   `users.email_verified_at`, and revokes all sessions.
5. Cancel works from both in-app and the old-email security link.
6. Pending state surfaces in the account dialog Profile tab; no
   ambiguity about whether a change is in flight.
7. New-email uniqueness race is handled (re-check at confirm time).
8. Rate limits prevent abuse.
9. No new `activity_log` rows; structured logs only.
10. No new permission keys.
11. Google identity preserved by default (per Decisions Applied);
    Profile tab surfaces divergence informationally.
12. Confirmation token reuses the HMAC mechanism from 0011/0017
    keyed by `TOKEN_SECRET`; cancel token uses an independent HMAC
    keyed by `EMAIL_CHANGE_CANCEL_TOKEN_SECRET`. Both raw tokens are
    24 base64url chars (18 random bytes; shorter URLs than 0017).
13. The dashboard landing routes
    `/verify-email?token=...&intent=email_change` and
    `/cancel-email-change?token=...` deliver the expected success
    and error UI states.

## Decisions Finalized

All prior open questions are resolved. The canonical decisions are
above in §Decisions Applied. For the historical record:

1. **New-email uniqueness check stringency**: reject regardless of
   verification state (`EMAIL_ALREADY_IN_USE`).
2. **Google identity divergence**: preserve by default; show a
   passive informational note in the account-dialog Google tab.
3. **Token TTL**: 24h (`EMAIL_CHANGE_TTL_HOURS`).
4. **Session revocation scope**: all sessions; cookies cleared on the
   response so the user must sign in again with the new email.
5. **Cancel-link in old-email notification**: yes, included.
6. **Landing route**: reuse `/verify-email?token=...&intent=email_change`
   for the confirm leg; new `/cancel-email-change?token=...` for the
   old-email cancel leg.

## Rollout/Migration Notes

- **One migration**: adds `email_change_requests` table with the
  documented columns and indexes.
- **No backfill.** No existing accounts have pending email changes.
- **Two new email templates**: `system.email_change_requested.v1`
  (to old email; includes Cancel link) and
  `system.email_change_confirmed.v1` (to both addresses); register
  in the 0010 template registry.
- **One new env var**: `EMAIL_CHANGE_CANCEL_TOKEN_SECRET` (required
  in production, ≥32 chars). Document in `apps/api/.env.example`.
  TTL and rate limits are code constants in
  `apps/api/src/modules/auth/constants.ts`
  (`EMAIL_CHANGE_TTL_HOURS = 24`,
  `EMAIL_CHANGE_REQUESTS_PER_USER_PER_DAY = 3`,
  `EMAIL_CHANGE_REQUESTS_PER_IP_PER_DAY = 10`).
- **Deploy order.** `packages/email` (new templates + URL builders)
  → `apps/api` (schema + migration + resolvers + catalog entries) →
  `apps/dashboard` (after `pnpm codegen` regenerates the gql.tada
  types + route tree). The outbox worker is bundled with the API,
  so no separate deploy step.
- **Rollback.**
  - *Pre-use* (no successful email-change has happened in prod): revert
    all four package commits and drop the `email_change_requests`
    table in a follow-up migration. No data loss.
  - *Post-use* (one or more users have changed their email): do NOT
    auto-reverse `users.email`. Disable the dashboard UI (comment
    out the "Change email" button in `email-field.tsx`), short-circuit
    the four mutations server-side to `INVALID_INPUT`, and keep the
    `email_change_requests` table for audit. Remediate individual
    cases manually.
- **Monitoring.** Track the three structured-log events
  (`auth.email_change_requested`, `auth.email_change_cancelled`,
  `auth.email_change_confirmed`). Alert on elevated rates of
  `INVALID_INPUT` and `RATE_LIMITED` scoped to the new mutations and
  on outbox-delivery failures for `system.email_change_requested.v1`
  and `system.email_change_confirmed.v1`.
- **i18n**: add `account.profile.email.change.*` and
  `auth.emailChange.*`.
- **Cross-spec coordination.**
  - 0017 — depends on `users.email_verified_at` and the token
    helper.
  - 0018 — Google identity divergence handling (per Open Questions).
  - 0019 — `system.email_change_requested.v1` and
    `system.email_change_confirmed.v1` are classified as **mandatory**
    in 0019's email-type catalog and bypass preferences.

Before event dashboards? **No — this spec is for after 0017 ships
and ideally after 0018 has shipped** (so the Google identity
divergence interaction is real). Event-dashboard work is unblocked
by this spec.
