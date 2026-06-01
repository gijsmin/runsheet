# Transactional Email Preferences

## Status

shipped

The transactional-email preferences MVP has landed on `main`
(`email_preferences` table, server catalog, GraphQL read/write,
enforcement at enqueue, unsubscribe token + route, Notifications tab,
email footer links). The task directory at
[docs/tasks/0019-transactional-email-preferences/](../tasks/0019-transactional-email-preferences/)
is an implementation record. This spec did **not** create an in-app
notification center; that remains out of scope.

## Audit notes (2026-05-21)

- Final status: `shipped`.
- Evidence:
  - `email_preferences` table from migration
    `0007_classy_goblin_queen.sql`; schema at
    `apps/api/src/db/schema/email-preferences.ts`.
  - Server catalog + helpers in
    [apps/api/src/modules/email/preferences/](../../apps/api/src/modules/email/preferences)
    with `catalog.ts`, `email-type.ts`, `mapper.ts`, and
    `resolvers.integration.test.ts`.
  - Mutation `updateEmailPreferences` at
    `apps/api/src/modules/email/mutations/update-email-preferences.ts`
    and query `myEmailPreferences` at
    `apps/api/src/modules/email/queries/my-email-preferences.ts`.
  - Enforcement at enqueue: dedupe + preference filter in
    `apps/api/src/modules/email/outbox/enqueue.ts` with tests.
  - Unsubscribe: signed token in
    `apps/api/src/modules/email/unsubscribe/{apply,token}.ts` and
    public REST route at
    `apps/api/src/modules/email/routes/unsubscribe.ts` with
    `unsubscribe.test.ts`.
  - Dashboard Notifications tab at
    [apps/dashboard/src/modules/account/components/notifications-tab.tsx](../../apps/dashboard/src/modules/account/components/notifications-tab.tsx)
    with state helper + tests at
    `apps/dashboard/src/modules/account/lib/email-preferences-state.ts`.
- Remaining gaps: none material.

## Context

Transactional emails are sent through the
[0010 transactional email outbox](0010-transactional-email-infrastructure.md).
The current email registry contains these template keys:

- `system.workspace_invitation.v1`
- `system.workspace_ready.v1`
- `system.workspace_deactivated.v1`
- `system.forgot_password.v1`
- `system.password_changed.v1`
- `system.email_verification.v1`

Users currently have no product surface for opting out of any
transactional email. The dashboard account dialog has a Notifications
tab placeholder, and the topbar has an inert notification bell button.
This spec turns the account Notifications tab into an email-preferences
surface and removes or hides the misleading bell until a future in-app
notification-center spec exists.

Important implementation findings from the current repo:

- The account dialog is mounted by the authenticated `_app` route, and
  the global account tab is controlled by the `account` search param.
- There is no `/account` dashboard route.
- `/workspaces` is an authenticated route, so email manage-preferences
  links use `${dashboardOrigin}/workspaces?account=notifications`.
- Email configuration uses `MAIL_*` names, so unsubscribe config also
  uses `MAIL_*`.
- `system.workspace_ready.v1` is registered in the email package, but no
  current send path was found; this spec must not invent one.

Affected personas: every authenticated user with an email address.

## Goals

- Replace the account dialog Notifications placeholder with real
  transactional email preference controls.
- Store per-user, per-email-type preferences in a dedicated
  `email_preferences` table.
- Keep preferences user-scoped, not workspace-scoped.
- Classify active registered transactional email families as mandatory
  or configurable.
- Enforce configurable preferences centrally in email enqueue
  orchestration.
- Keep mandatory emails always enabled and always sendable.
- Add unsubscribe links for configurable email types when the
  recipient has a user account.
- Keep email footer manage-preferences links pointed at the verified
  account-dialog deep link.
- Hide or remove the inert topbar bell until a future notification-center
  spec exists.
- Provide a clean task plan with implementation dependencies, tests, and
  manual QA.

## Non-Goals

- In-app notification inbox, center, dropdown, or drawer.
- `notifications` table.
- Topbar bell notification-center wiring.
- Read/unread state, unread counts, badges, polling, retention pruning,
  WebSocket, SSE, push, or SMS.
- Marketing/product-update subscription model.
- Workspace-scoped preferences.
- New permission keys.
- Activity log rows or activity metadata changes.
- New transactional send paths. Later specs may add send paths and
  catalog rows for newly registered template families.

## Docs Consulted

- [docs/README.md](../README.md)
- [docs/product/mvp.md](../product/mvp.md)
- [docs/domains/users-roles-and-permissions.md](../domains/users-roles-and-permissions.md)
- [docs/ai/CONVENTIONS.md](../ai/CONVENTIONS.md)
- [docs/dev/operating-manual.md](../dev/operating-manual.md)
- [0010 Transactional Email Infrastructure](0010-transactional-email-infrastructure.md)
- [0011 Password Reset and Password Change](0011-password-reset-and-password-change.md)
- [0015 Workspace Deactivation and Deletion](0015-workspace-deactivation-and-deletion.md)
- [0017 Email Verification](0017-email-verification.md)
- [0018 Google OAuth / Social Sign-in](0018-google-oauth-social-sign-in.md)
- [0020 Billing and Subscription MVP](0020-billing-and-subscription-mvp.md)
- [0023 Account Email Address Change](0023-account-email-change.md)

## Product Decisions

### Preference Granularity

Preferences are per stable email type, not per category. The stored
`email_type` is a family key without a template version suffix:

| Template key | Stored email type |
| --- | --- |
| `system.workspace_deactivated.v1` | `system.workspace_deactivated` |
| `system.workspace_ready.v1` | `system.workspace_ready` |
| `system.billing.payment_failed.v1` | `system.billing.payment_failed` |

Derivation strips only the final `.v<number>` suffix and preserves every
preceding segment. Do not split template keys naively on dots.

### Defaults

Absence of an `email_preferences` row means enabled. New users do not
need default rows. Existing users require no backfill.

### Mandatory Emails

Mandatory email types always send and are always returned as
`enabled: true`, `mandatory: true` from GraphQL. Mutation attempts for a
mandatory email type are rejected with `INVALID_INPUT`. If a stray row
exists with `enabled = false` for a mandatory type, the row is ignored.

### Configurable Emails

Configurable email types check user preferences before enqueue. If the
recipient disabled the type, the enqueue operation returns a skipped
result, creates no outbox row, and is not treated as a retryable error.

Configurable emails require `recipientUserId` at enqueue time. Mandatory
emails may omit it, which is required for pre-account recipients such as
workspace invitations.

### Account Deep Link

Outbound manage-preferences links use:

```text
${dashboardOrigin}/workspaces?account=notifications
```

The route is intentionally `/workspaces`, not `/account` and not root.
The authenticated `_app` route owns the `account` search param and mounts
`AccountDialog`, while no `/account` route exists.

### Topbar Bell

The topbar bell is hidden or removed for this MVP. Reusable primitives
must remain if they are shared elsewhere, and unused imports/i18n keys
should only be deleted after references are gone. This spec does not wire
any notification-center behavior.

## Email Catalog

The active catalog contains only email template families that exist in
the email registry today.

| Email type | Template family exists now | Classification | Rationale |
| --- | --- | --- | --- |
| `system.workspace_invitation` | yes | mandatory | Recipient may not have an account; invitation delivery is core to the workflow. |
| `system.workspace_ready` | yes | configurable | Informational workspace setup email. No new send path is introduced by this spec. |
| `system.workspace_deactivated` | yes | configurable | Informational operational notice to active members other than the actor. |
| `system.forgot_password` | yes | mandatory | User-requested account recovery. |
| `system.password_changed` | yes | mandatory | Security-critical account change notice. |
| `system.email_verification` | yes | mandatory | Required for email-verification flow completion. |
| `system.google_identity_linked` | yes | mandatory | Security-critical Google sign-in connection notice. |
| `system.google_identity_unlinked` | yes | mandatory | Security-critical Google sign-in disconnection notice. |
| `system.billing.subscription_started` | yes (0020) | configurable | Billing lifecycle notice for workspace Owners. |
| `system.billing.payment_succeeded` | yes (0020) | configurable | Informational payment receipt for workspace Owners. |
| `system.billing.payment_failed` | yes (0020) | mandatory | Payment failure requires delivery even if billing lifecycle emails are disabled. |
| `system.billing.subscription_canceled` | yes (0020) | configurable | Billing lifecycle notice for scheduled/final cancellation. |
| `system.billing.subscription_reactivated` | yes (0020) | configurable | Billing lifecycle notice after a pending cancellation is reversed. |
| `system.billing.trial_ending` | yes (0020 placeholder) | configurable | Reserved for a future trials/coupons send path; registered but not emitted by current 0020 flows. |

Future planned classifications are documented for coordination only and
must not appear in `myEmailPreferences` until the corresponding template
family exists and is registered:

| Future email type | Source | Planned classification |
| --- | --- | --- |
| `system.email_change_requested` | 0023 | mandatory |
| `system.email_change_confirmed` | 0023 | mandatory |

The catalog must include a test that fails when a registered `system.*`
template family lacks a classification. 0020 uses
`system.billing.*.v1` template keys, so the preference-family parser must
support dotted family names by stripping only the final version suffix.
Any separate email registry template-key parser expansion belongs with
the template work that needs it.

## Data Model

Create a dedicated `email_preferences` table.

| Column | Type | Notes |
| --- | --- | --- |
| `user_id` | uuid | FK to `users.id`, `ON DELETE CASCADE` |
| `email_type` | text | Stable family key without `.vN` |
| `enabled` | boolean | `not null default true` |
| `updated_at` | timestamptz | `not null default now()` |

Primary key: `(user_id, email_type)`.

Repository upserts must update both `enabled` and `updated_at`. No
backfill is performed.

## Server-Side Catalog And Parsing

Add a focused server-side catalog near email orchestration, for example
under `apps/api/src/modules/email/preferences/`.

Catalog entries include:

- `emailType`
- display/i18n key identifiers
- category
- `mandatory`
- source template families

Use `String` in GraphQL for email types rather than a GraphQL enum so
future catalog entries do not require enum churn.

Stable type derivation:

1. Accept a registered template key string.
2. Strip only a final suffix matching `.v<number>`.
3. Preserve all preceding segments.
4. Reject malformed keys that do not contain a valid final version
   suffix.

Examples:

- `system.workspace_deactivated.v1` -> `system.workspace_deactivated`
- `system.billing.payment_failed.v1` -> `system.billing.payment_failed`
- `system.foo.bar.v12` -> `system.foo.bar`

## GraphQL API

Add schema definitions:

```graphql
type EmailPreference {
  emailType: String!
  enabled: Boolean!
  mandatory: Boolean!
  category: EmailPreferenceCategory!
}

enum EmailPreferenceCategory {
  SECURITY
  WORKSPACE
  BILLING
  PRODUCT
}

input EmailPreferenceInput {
  emailType: String!
  enabled: Boolean!
}

input UpdateEmailPreferencesInput {
  preferences: [EmailPreferenceInput!]!
}

extend type Query {
  myEmailPreferences: [EmailPreference!]!
}

extend type Mutation {
  updateEmailPreferences(input: UpdateEmailPreferencesInput!): [EmailPreference!]!
}
```

Resolver behavior:

- Require an authenticated user.
- `myEmailPreferences` returns the full active catalog.
- Missing rows return `enabled: true`.
- Mandatory entries always return `enabled: true` even if a stray row
  says otherwise.
- `updateEmailPreferences` accepts at most 50 entries.
- Duplicate `emailType` values in one request are rejected with
  `INVALID_INPUT`.
- Unknown email types are rejected with `INVALID_INPUT`.
- Mandatory email types are rejected with `INVALID_INPUT`.
- Valid configurable rows are upserted.
- The mutation returns the refreshed full catalog after writes.
- No workspace permission is required; preferences are user-scoped.

## Enqueue Enforcement

Preference enforcement lives centrally in `enqueueEmail`, close to the
outbox enqueue/render orchestration. Callers should not need to remember
to call a separate helper for configurable types.

Update the enqueue input with optional `recipientUserId` and the result
shape with an explicit union:

```ts
type QueuedEmailResult = {
  status: "queued";
  id: string;
  deduped: boolean;
};

type SkippedEmailResult = {
  status: "skipped";
  reason: "preference_disabled";
};

type EnqueueEmailResult = QueuedEmailResult | SkippedEmailResult;
```

Behavior:

- Derive stable `emailType` from `input.templateKey`.
- Load the catalog entry.
- Mandatory entries bypass preferences and enqueue as before.
- Configurable entries require `recipientUserId`; missing user id throws
  a programmer error before rendering or inserting an outbox row.
- Configurable entries check the user's preference before rendering.
- Disabled configurable entries return `{ status: "skipped", reason:
  "preference_disabled" }`.
- Skipped sends create no outbox row, are not logged as delivery
  failures, and must not trigger retry behavior.
- Existing callers must be updated intentionally to handle `status`.
  For example, email-sent booleans should use `status === "queued" &&
  !deduped`.

Task 05 must audit current send paths and update only existing callers.
It must not introduce a new `system.workspace_ready` send path.

## Unsubscribe Tokens And Route

Unsubscribe links are included for configurable email types only. The public
link opens a generic confirmation page; the preference is disabled only after
the confirmation form submits with `POST`.

Use a signed payload token:

```text
payloadPart = base64url(JSON.stringify(payload))
signaturePart = base64url(HMAC_SHA256(secret, payloadPart))
token = payloadPart + "." + signaturePart
```

Payload:

```json
{ "v": 1, "uid": "<user-id>", "type": "<stable-email-type>" }
```

Security requirements:

- Sign the exact base64url payload part, not a reserialized object.
- Verify with timing-safe comparison.
- Reject malformed tokens generically.
- Reject unknown email types generically.
- Reject mandatory email types generically.
- Reject missing users generically.
- Never log raw tokens.
- No token expiry is required for MVP because the effect is limited to
  unsubscribing from one configurable type after confirmation.
- The user id is visible in the signed payload. This is accepted for MVP;
  if project privacy standards reject visible user ids in URLs, replace
  this design with a persisted opaque unsubscribe-token table in a future
  revision.

Configuration:

- `TOKEN_SECRET`: signs unsubscribe tokens and is required in production.
- `MAIL_PUBLIC_API_ORIGIN`: public API origin used to build absolute
  unsubscribe URLs.

Route behavior:

- Public API route, no auth required.
- `GET /email/unsubscribe?token=...` renders a generic confirmation page
  and does not modify preferences.
- `POST /email/unsubscribe?token=...` idempotently applies the unsubscribe.
- Idempotently disables the single configurable email type for the
  payload user.
- Uses generic success/failure copy and does not disclose whether the
  token, user, or type was valid.
- Applies rate limiting where existing Fastify helpers make that
  practical.
- Does not write activity log rows.

## Email Footer Links

The current shared email footer renders a notification-settings link for
all emails. This MVP keeps that general manage-preferences affordance,
but updates the URL and copy.

Rules:

- Manage-preferences URL: `${dashboardOrigin}/workspaces?account=notifications`.
- Mandatory emails may keep the manage-preferences link because the
  shared footer already has that pattern.
- Workspace invitations must not render unsubscribe because
  recipients may not have an account.
- Configurable emails render both manage-preferences and
  unsubscribe links when `recipientUserId` exists.
- Mandatory emails never render unsubscribe.

## Dashboard UI

The account dialog Notifications tab becomes an email-preferences tab.

Behavior:

- Loading state uses the existing account dialog visual language and
  skeleton/loading conventions.
- Mandatory rows are disabled, pinned on, and excluded from mutation
  payloads.
- Configurable rows use optimistic autosave.
- While a row's mutation is pending, only that row is disabled.
- Concurrent toggles for the same row are prevented.
- Unrelated rows remain usable unless the existing data layer forces a
  broader pending state.
- On mutation error, rollback the row and show a toast.
- On success, reconcile/refetch from the returned full catalog.
- Empty/error states use localized copy.
- Keyboard and screen-reader accessibility must be preserved for toggles,
  disabled state, loading state, and error feedback.

The account tab navigation refactor should preserve existing Profile,
Password, Sessions, and Google tab behavior while replacing only the
Notifications placeholder.

## I18n

Add or update English keys under:

- `account.emailPreferences.*` for the Notifications tab UI.
- `email.common.*` for manage-preferences and unsubscribe footer copy.
- `shell.topbar.*` only if the topbar bell key remains referenced.

Do not hardcode user-facing dashboard or email copy.

## Tests And Acceptance Criteria

Backend tests must cover:

- Stable email type parser with dotted names.
- Registered `system.*` templates must be cataloged.
- Missing preference row defaults to enabled.
- Mutation rejects duplicate email types.
- Mutation rejects unknown and mandatory types.
- Upsert updates `updated_at`.
- Configurable email without `recipientUserId` throws before render or
  insert.
- Disabled configurable email returns skipped and creates no outbox row.
- Skipped sends are not treated as delivery errors.
- Mandatory email ignores preferences and still enqueues even with a
  stray disabled row.
- Unsubscribe token signs/verifies the exact payload part using
  timing-safe comparison.
- Unsubscribe rejects malformed, unknown, mandatory, and missing-user
  cases generically.

Email package/API email-render tests must cover:

- Footer does not render unsubscribe for mandatory emails.
- Configurable email with user recipient renders unsubscribe.
- Manage-preferences link points to `/workspaces?account=notifications`.

Dashboard tests must cover:

- `account=notifications` resolves as a valid account dialog tab.
- Preference row state helpers reconcile returned full catalog.
- Error rollback/toast helper behavior if extracted.
- Dashboard GraphQL documents pass gql.tada checks.

Manual QA must cover:

- Deep link opens the account dialog Notifications tab.
- Configurable toggle persists and survives refresh.
- Disabled configurable email does not create an outbox row.
- Mandatory email still enqueues when a stray disabled preference row
  exists.
- Confirmed unsubscribe disables only the target configurable type.
- Topbar bell is absent or hidden.

Required commands across the task set:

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
- `pnpm verify` when the full implementation is complete and the
  environment supports it.

## Rollout Notes

- Ship migration before enabling UI writes.
- Production requires `TOKEN_SECRET`.
- Production unsubscribe links require `MAIL_PUBLIC_API_ORIGIN`.
- The absence of default rows makes rollout safe for existing users.
- If unsubscribe links need to be disabled operationally, the dashboard
  preference UI can still ship because GraphQL preferences do not depend
  on email footer links.

## Remaining Risks

- Future billing templates in 0020 may need an email template-key parser
  expansion if their registered template keys include additional dotted
  segments. The stable preference parser in this spec is deliberately
  compatible with those names.
- Signed unsubscribe payloads expose user ids. This is accepted for MVP,
  but an opaque persisted token table remains the fallback if project
  standards require non-readable tokens.
- `system.workspace_ready.v1` is registered but currently has no observed
  send path. This spec catalogs it but does not add a sender.
