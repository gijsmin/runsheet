# Transactional Email Infrastructure

## Status

shipped (supersedes the previous v1 of this spec)

> **Updated 2026-07-04:** email secret names consolidated —
> `MAIL_RECIPIENT_HASH_SECRET` folded into `TOKEN_SECRET`;
> `MAIL_INTERNAL_HMAC_SECRET` → `HMAC_INTERNAL_SECRET`;
> `MAIL_OUTBOX_BODY_ENCRYPTION_KEY` → `ENCRYPTION_SECRET`. Old names below are historical.

## Audit notes (2026-05-21)

- Final status: `shipped`.
- Worker runtime migration note: email enqueue/config/health remain in
  `apps/api`, but the email polling runtime, tick/backoff/retention helpers,
  settle helpers, and body encryption helpers now live in `@runsheet/email`.
  `POST /internal/email/tick` has been removed; `GET /internal/email/health`
  remains.
- Evidence: `email_outbox` table at
  `packages/database/src/schema/email-outbox.ts`; mailer + transports under
  [apps/api/src/modules/email/](../../apps/api/src/modules/email)
  (`config.ts`, `outbox/{enqueue,dedupe-key,outbox.types}`, preferences,
  unsubscribe, and health routes); React Email package at
  `packages/email/` with `registry.ts`, `render.ts`, `template-key.ts`,
  `build-url.ts`, `worker/`, `outbox/`, layout/components/styles, and all
  baseline templates (`workspace-invitation`, `workspace-ready`,
  `forgot-password`, `password-changed`, `email-verification`, plus follow-up
  google/email-change/billing templates that registered alongside); outbox
  sensitive-token body encryption in `packages/email/src/outbox/`; tests
  `enqueue.test.ts`, `packages/email/src/worker/worker.test.ts`,
  `render.test.ts`,
  `template-key.test.ts`, `redaction.ts` helpers.
- Remaining gaps: none material.

## Context

Several MVP flows depend on the API sending transactional email:

- **Workspace invitations** (`inviteWorkspaceMember`) — the raw token must reach the invitee out-of-band. Today the mutation returns `emailSent: false` and non-production builds rely on the `EXPOSE_INVITATION_LINK_IN_PAYLOAD` escape hatch.
- **Password reset / password changed** (spec 0011, approved, blocked on this spec).
- **Email verification** (template ships now; integration is owned by spec 0017).
- **Workspace ready / welcome** — sent once when a user creates their first workspace.

Final visual designs exist in `docs/designs/emails/` for all five templates (Linear-style, neutral background, bordered white card, mobile friendly).

This spec replaces an earlier approved version. The earlier version proposed hand-authored TypeScript templates with `setImmediate` fire-and-forget delivery; both decisions are reversed. The new direction:

- **React Email** for system templates in a reusable `packages/email`.
- **Durable `email_outbox`** table with a polling worker.
- **`MailProvider` interface** with **Resend (production)** and **capture (dev/test)** in MVP. SMTP via `nodemailer` is a small follow-up.
- **Pluggable worker driver** — originally `setInterval` plus an HTTP tick driver. Worker runtime migration removed `POST /internal/email/tick`; delivery now runs from `apps/worker`.
- **Per-template body retention** — sensitive templates (password reset, email verification) purge body within minutes of sending; less-sensitive templates hold body for hours-to-days for debuggability.

This is **separate** from event-content templates (briefing pages, order portals, order emails — the typed `TemplateDocument`, owned by [docs/domains/templates.md](../domains/templates.md)). The infrastructure here will be reused for future event emails, but no event template, editor, or template render path ships in this spec.

## Goals

- Define a typed `MailProvider` interface with two MVP impls: `resend` (production) and `capture` (dev/test).
- Create `packages/email` with React Email components, a template registry, a render function, and a template-key parser.
- Define a durable `email_outbox` table with status, attempts, lock fields, dedupe key, error history, per-row body purge timestamp, and an explicit `criticality` annotation in the metadata.
- Define enqueue semantics (same-transaction insert; render at enqueue; deterministic retries).
- Define worker behavior (`SELECT … FOR UPDATE SKIP LOCKED` claim, exponential backoff with jitter, transient/permanent classification, stale-lock reclaim, retention sweep).
- Define two worker drivers (inprocess `setInterval`, plus the now-removed `POST /internal/email/tick`) so the original design worked on long-running and scheduled runtimes. Worker runtime migration superseded this with `apps/worker`.
- Wire `inviteWorkspaceMember` (critical) and `createWorkspace` (best-effort welcome) to enqueue email.
- Document env vars consumed only in `apps/api/src/app/config.ts`.
- Define logging redaction. No subject, body, recipient address, token URL, or provider credential ever reaches the logger.
- Reserve the `event.*` template namespace for future editable event emails without implementing them.

## Non-goals / out of scope

- **Event templates, editor, Tiptap rendering** — `event.*` namespace reserved only.
- **Marketing / bulk email.**
- **Webhook ingestion** (bounces, complaints) — provider dashboards in MVP.
- **Cross-template suppression list** — provider dashboards in MVP.
- **Multi-language template rendering** — English only.
- **A new permission key** — internal infrastructure.
- **GraphQL surface changes** beyond the `emailSent` doc string.
- **Multi-provider failover at runtime.**
- **nodemailer SMTP provider in this spec** — small follow-up (`0010a`).
- **`attachments` column** — added when event emails arrive; references-only shape documented below.
- **Magic-link sign-in template, generic account-notification template** — not in MVP.

## Decisions applied

- **Templates live in `packages/email`** — matches the no-build pattern of `@runsheet/ui`/`validation`/`observability`. React Email render is runtime; no precompile.
- **One production provider + capture in MVP.** Resend is the production target. The `MailProvider` interface keeps SMTP a small follow-up without an interface change.
- **Render at enqueue, persist rendered body.** Deterministic retries; debuggable failures. The outbox row is an immutable delivery snapshot until retention sweeps body+subject.
- **Same-transaction enqueue for critical emails.** Render runs inside `ctx.db.transaction(async ({ repos }) => …)`. Postgres MVCC ensures the worker observes only committed rows.
- **Per-template criticality enforced at call site.** Critical mutations (`inviteWorkspaceMember`, future password-reset and password-changed) let `enqueueEmail` errors propagate and roll back. Best-effort sites (`createWorkspace` welcome) catch and log. The registry annotates each template for documentation; the policy lives in the resolver because that's where the transaction scope is.
- **`emailSent: true` iff a new outbox row was inserted.** `enqueueEmail` returns `{ id, deduped }`. Mutations expose `!deduped` as `emailSent`. Honest under future dedupe.
- **Per-template body retention** — see "Retention" below.
- **Worker `tick()` is the unit of work.** The original in-process and HTTP tick drivers were superseded by `apps/worker`; `POST /internal/email/tick` is removed.
- **No activity rows from the mailer.** Surrounding mutations keep their existing `workspace.member_invited` etc.
- **Migrations.** Switch `apps/api` to `db:generate`-driven migrations; this spec ships the first generated migration.

## Architecture

```
packages/email/                          @runsheet/email — React Email + registry
  src/
    index.ts                             public exports
    types.ts                             TemplateKey, TemplateInput<K>, RenderedEmail, TemplateEntry
    template-key.ts                      parse/format template keys
    theme.ts                             colors, spacing, type scale
    layout/
      base-layout.tsx                    table-based shell
      components.tsx                     Eyebrow, Title, Subtitle, MetaRow, CtaButton, FallbackLink, Footer
    templates/
      workspace-invitation.tsx           component + inputSchema + buildSubject + version + criticality + bodyRetentionMs
      workspace-ready.tsx
      forgot-password.tsx
      password-changed.tsx
      email-verification.tsx
    registry.ts                          TemplateKey -> TemplateEntry
    render.ts                            renderEmail({ templateKey, input }) -> { subject, html, text, version, bodyRetentionMs, criticality }
    preview/
      preview-data.ts                    safe sample inputs per template

apps/api/src/modules/email/              API enqueue, preferences, unsubscribe, health
  module.ts
  config.ts                              parses API email enqueue/health env at boot
  outbox/
    outbox.types.ts                      OutboxStatus, EmailOutboxRow alias
    enqueue.ts                           enqueueEmail(repos, input) -> { id, deduped }
    dedupe-key.ts                        buildDedupeKey(...)
  routes/
    internal-email-routes.ts             GET /internal/email/health (HMAC auth)

packages/email/src/
  provider/                              MailProvider, Resend, capture, classification
  outbox/                                body encryption and settle helpers
  worker/                                createEmailWorker, tickOnce, backoff, retention
```

Worker runtime migration moved `MailProvider` construction and
`createEmailWorker` startup to `apps/worker`; API `AppContext` no longer owns a
mail provider.

### Deployment compatibility

Historical driver modes from the original spec:

- **`MAIL_WORKER_INPROCESS=true` (default)** — historical behavior where the API process started an in-process worker on boot. Worker runtime migration superseded this with `apps/worker`.
- **`MAIL_WORKER_INPROCESS=false`** — historical API disable flag. Worker runtime migration treats this only as a temporary legacy disable override, and `POST /internal/email/tick` is removed.

These are superseded by `apps/worker`: set `EMAIL_WORKER_ENABLED=false` to
disable the worker-owned loop, and use `MAIL_WORKER_INPROCESS=false` only as a
temporary legacy disable override during mixed-version rollout. The HTTP tick
endpoint is removed; `GET /internal/email/health` remains.

## Template system

Each template module exports:

```ts
export default function WorkspaceInvitationEmail(props: WorkspaceInvitationInput): JSX.Element { … }

export const templateKey = "system.workspace_invitation.v1" as const;
export const version = 1;
export const inputSchema = z.object({ … });
export const buildSubject = (input: WorkspaceInvitationInput): string => `${input.inviterName} invited you to ${input.workspaceName} on Runsheet`;
export const criticality: TemplateCriticality = "critical";
export const bodyRetentionMs = 24 * 60 * 60 * 1000; // 24h
```

`registry.ts` is a `Record<TemplateKey, TemplateEntry>` with exhaustiveness checked by the type system. New versions register under a new key (`…v2`) so in-flight rows continue to render correctly under the old version's code path until they settle.

`template-key.ts` parses and formats keys of the form `namespace.name.vN` where `namespace ∈ {"system", "event"}`, `name` is `[a-z][a-z0-9_]*`, `N` is a positive integer.

`renderEmail({ templateKey, input })`:

1. Resolves the registry entry. Throws `EmailRenderError("UNKNOWN_TEMPLATE", …)` on miss.
2. Validates `input` via `inputSchema`. Throws `EmailRenderError("INVALID_INPUT", …)` on miss.
3. Calls `buildSubject(input)`.
4. Calls `react-email` once for HTML and once for plain text. Use the API supported by the pinned version — `{ plainText: true }` for `react-email@^2`; if the team adopts a later major that removes this in favor of `toPlainText(html)`, the wrapper hides the difference.
5. Returns `{ subject, html, text, version, bodyRetentionMs, criticality }`.

**Email-safe styling rules** (codified in `base-layout.tsx`):

- Inline styles only (`style={{}}` on every visual node).
- System fonts only — `ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif`. No `@font-face`. No base64 embeds (Gmail clipping threshold ~102 KB).
- No CSS grid, no flexbox-only layouts. Table-based via `<Section>`/`<Row>`/`<Column>`.
- No JS, no shadows. Neutral background, white card, 1px borders for separation.
- One CTA button per email; a fallback plain URL line below.
- Mobile-friendly: `width: 100%` containers with `max-width: 480px` content card.

**Preview**: `pnpm --filter @runsheet/email preview` runs `react-email dev --dir ./src/templates --port 3030` with sample data from `preview-data.ts`. Designers iterate without touching the API.

## Provider abstraction

```ts
export type MailProvider = {
  readonly kind: "resend" | "capture";   // future: | "smtp"
  send(input: MailSendInput): Promise<MailSendResult>;
};

export type MailSendInput = {
  outboxId: string;                       // used as Resend idempotencyKey
  from: string;
  to: string;
  replyTo?: string;
  subject: string;
  html: string;
  text: string;
};

export type MailSendResult =
  | { ok: true; messageId: string | null }
  | { ok: false; error: MailSendError };

export type MailErrorCode =
  | "PROVIDER_AUTH"
  | "PROVIDER_RATE_LIMIT"
  | "PROVIDER_5XX"
  | "INVALID_RECIPIENT"
  | "MESSAGE_TOO_LARGE"
  | "NETWORK"
  | "UNKNOWN";

export type MailSendError = {
  code: MailErrorCode;
  transient: boolean;
  redactedMessage: string;
  providerStatus?: number;
};
```

`createMailProvider(env.email)` returns `capture` outside production by default, or whichever provider `MAIL_PROVIDER` selects. Other modules consume only the interface.

**Resend impl** — `new Resend(env.email.resendApiKey).emails.send({ from, to, replyTo, subject, html, text }, { idempotencyKey: outboxId })`. Translate SDK errors via `classify-error`. The SDK's `idempotencyKey` request option gives at-most-once semantics for retried sends — Resend deduplicates server-side.

**Capture impl** — keeps last N (e.g., 1000) sends in a ring buffer, logs a JSON line to stdout with the redacted shape only, returns `ok: true` with a synthetic id (`capture:${uuid}`). Deterministic. No network.

**Classifier** maps observable provider errors to coarse codes. Sources of truth:

| Symptom | Code | Transient |
|---|---|---|
| Resend `401`/`403` | `PROVIDER_AUTH` | no |
| Resend `429` rate-limit | `PROVIDER_RATE_LIMIT` | yes |
| Resend `5xx` | `PROVIDER_5XX` | yes |
| Resend validation error (invalid recipient, missing field) | `INVALID_RECIPIENT` | no |
| Resend `413` payload too large | `MESSAGE_TOO_LARGE` | no |
| `ECONNRESET`/`ETIMEDOUT`/`ENOTFOUND`/`AbortError` | `NETWORK` | yes |
| anything else | `UNKNOWN` | yes (counts toward `maxAttempts`) |

Only the coarse `code` and a short hand-authored `redactedMessage` are persisted/logged. The provider's raw response body is dropped after classification.

## Queue / outbox design

### Enqueue (in transaction)

`enqueueEmail(repos, input)` runs inside the originating `ctx.db.transaction(async ({ repos }) => …)`:

1. `renderEmail({ templateKey, input.payload })` → `{ subject, html, text, version, bodyRetentionMs, criticality }`.
2. Compute `bodyPurgeAt = null` (resolved at send time; see Settle below).
3. `repos.emailOutbox.insertQueued(...)` inserts a row with `status='queued'`, `attempts=0`, `nextAttemptAt=now`, the rendered body, `recipientHash`, `dedupeKey?`, `metadata`.
4. If `dedupeKey` is set and conflicts, the insert is a no-op (`ON CONFLICT DO NOTHING`) and the function returns `{ id: existingId, deduped: true }`.
5. Returns `{ id, deduped }`.

Render is CPU-only (~5-20 ms). A render failure throws inside the resolver; for critical mutations this rolls back the originating transaction by design.

**Call-site policy**

- Critical sites:
  ```ts
  const { id, deduped } = await enqueueEmail(repos, { templateKey: "system.workspace_invitation.v1", to, payload, metadata });
  // … no try/catch. Throw propagates; mutation rolls back; client sees error.
  return { invitation, emailSent: !deduped };
  ```
- Best-effort sites:
  ```ts
  try {
    await enqueueEmail(repos, { templateKey: "system.workspace_ready.v1", to, payload, metadata });
  } catch (err) {
    logger.error({ err, userId: ctx.user.id, templateKey: "system.workspace_ready.v1" }, "welcome email enqueue failed");
    // Continue. Workspace creation must not fail because of a welcome email.
  }
  ```

### Worker claim

```sql
BEGIN;
  SELECT id FROM email_outbox
    WHERE status = 'queued'
      AND next_attempt_at <= now()
      AND body_purged_at IS NULL
    ORDER BY next_attempt_at ASC
    LIMIT $batchSize
    FOR UPDATE SKIP LOCKED;

  UPDATE email_outbox
    SET status='processing', locked_at=now(), locked_by=$workerId, updated_at=now()
    WHERE id = ANY($ids)
    RETURNING *;
COMMIT;
```

Drizzle supports `.for("update", { skipLocked: true })`. The two-phase pattern is necessary because Drizzle does not synthesize a single locking UPDATE in pg.

### Settle

- **`markSent`** — `status='sent'`, `sentAt=now`, `providerMessageId`, `provider=$kind`, clear lock, set `bodyPurgeAt = now + bodyRetentionMs` resolved from the template registry. (`bodyRetentionMs` is on the registry entry but not on the row, so we resolve it via `templateKey` lookup.)
- **`scheduleRetry`** (transient and `attempts + 1 < maxAttempts`) — `status='queued'`, `attempts++`, `nextAttemptAt = now + backoff(attempts)`, `lastErrorCode`, `lastErrorMessageRedacted`, clear lock.
- **`markFailed`** — `status='failed'`, `failedAt=now`, `bodyPurgeAt = now + failedBodyRetentionMs` (7 d default), persist last error, clear lock.

### Backoff

`min(backoffBaseMs * 2^attempts, backoffMaxMs)` with ±20% jitter. Defaults: base `30000`, max `3600000`. Sequence ~30 s → 60 s → 120 s → 240 s → 480 s, capped at 60 min.

### Stale-lock reclaim

Once per tick: `UPDATE email_outbox SET status='queued', locked_at=NULL, locked_by=NULL WHERE status='processing' AND locked_at < now() - interval '$leaseSeconds seconds'`. Default lease 120 s.

### Retention sweep

Every Nth tick (default 60 — once a minute):

- Purge `subject`, `html`, `text` on rows where `body_purge_at <= now()` and `body_purged_at IS NULL`. Set `body_purged_at = now()`. Delivery metadata stays.
- Mark stale queued (status `queued` AND `created_at < now - 7d` AND `attempts = 0`) as `cancelled` with `body_purge_at = now + 1h`.
- Whole-row hard-delete: rows with `body_purged_at < now - 90d` AND status terminal. Optional; can be a separate cron/operator action.

### Defaults

| Setting | Default |
|---|---|
| `MAIL_PROVIDER` | `capture` (non-prod), required in prod |
| `MAIL_WORKER_INPROCESS` | `true` |
| Mail worker timing/retry constants | poll 5000 ms, concurrency 5, lease 120 s, max attempts 5, backoff 30000..3600000 ms |
| Mail retention constants | failed body 7 d, cancelled body 1 h, forgot-password collapse 60 s |
| `MAIL_INTERNAL_HMAC_SECRET` | required for `/internal/email/*` |

Per-template body retention (in registry, **not** env):

| Template | Body retention after sent |
|---|---|
| `system.forgot_password.v1` | 5 minutes |
| `system.email_verification.v1` | 1 hour |
| `system.password_changed.v1` | 24 hours |
| `system.workspace_invitation.v1` | 24 hours |
| `system.workspace_ready.v1` | 7 days |

## Data model changes

### Enums (in `packages/database/src/enums/`)

- `email_outbox_status`: `queued | processing | sent | failed | cancelled`
- `email_provider`: `resend | capture` (extend with `smtp` when added)

### `email_outbox`

```ts
export const emailOutbox = pgTable(
  "email_outbox",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    templateKey: varchar("template_key", { length: 120 }).notNull(),
    templateVersion: integer("template_version").notNull(),

    recipientEmail: text("recipient_email").notNull(),
    recipientHash: varchar("recipient_hash", { length: 64 }).notNull(),
    fromAddress: text("from_address").notNull(),
    replyTo: text("reply_to"),

    subject: text("subject"),
    html: text("html"),
    text: text("text"),

    provider: emailProviderEnum("provider"),
    providerMessageId: text("provider_message_id"),

    status: emailOutboxStatusEnum("status").notNull().default("queued"),
    attempts: integer("attempts").notNull().default(0),
    maxAttempts: integer("max_attempts").notNull().default(5),
    nextAttemptAt: timestamp("next_attempt_at", { withTimezone: true }).notNull().defaultNow(),

    lastErrorCode: varchar("last_error_code", { length: 40 }),
    lastErrorMessageRedacted: text("last_error_message_redacted"),

    lockedAt: timestamp("locked_at", { withTimezone: true }),
    lockedBy: varchar("locked_by", { length: 64 }),

    dedupeKey: varchar("dedupe_key", { length: 128 }),

    metadata: jsonb("metadata").$type<EmailOutboxMetadata>(),

    sentAt: timestamp("sent_at", { withTimezone: true }),
    failedAt: timestamp("failed_at", { withTimezone: true }),
    bodyPurgeAt: timestamp("body_purge_at", { withTimezone: true }),
    bodyPurgedAt: timestamp("body_purged_at", { withTimezone: true }),

    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("email_outbox_due_idx").on(t.nextAttemptAt).where(sql`${t.status} = 'queued'`),
    index("email_outbox_locked_idx").on(t.lockedAt).where(sql`${t.status} = 'processing'`),
    uniqueIndex("email_outbox_dedupe_idx").on(t.dedupeKey).where(sql`${t.dedupeKey} IS NOT NULL`),
    index("email_outbox_body_purge_idx").on(t.bodyPurgeAt).where(sql`${t.bodyPurgedAt} IS NULL`),
    index("email_outbox_recipient_hash_idx").on(t.recipientHash, t.createdAt),
    index("email_outbox_template_idx").on(t.templateKey, t.createdAt),
    index("email_outbox_status_created_idx").on(t.status, t.createdAt),
  ],
);

export type EmailOutboxMetadata = {
  workspaceId?: string;
  invitationId?: string;
  userId?: string;
  resourceId?: string;
  source?: "system" | "event";
  criticality?: "critical" | "best_effort";
};
```

No `attachments` column in MVP. When event emails arrive, the column will be `jsonb` of `Array<{ storageKey, filename, mime, size, contentId?, disposition }>`. Attachment bodies remain in object storage; the outbox row carries references only.

Migrations: this spec ships the first generated migration. Run `pnpm --filter @runsheet/api db:generate` against the new schema; check in `apps/api/drizzle/migrations/<n>_email_outbox.sql` and the `_journal.json`. Production deploys run `pnpm --filter @runsheet/api db:migrate`. Local dev may continue to use `db:push` for ad-hoc iteration.

## API / handler integration

- **No new GraphQL types or fields.**
- **`InviteWorkspaceMemberPayload.emailSent`** doc string:
  > True when a new email was enqueued for delivery in this request. False when the email was deduped (an equivalent email is already in flight) or when delivery is intentionally skipped. Does not guarantee final delivery; see provider dashboard or structured logs for terminal status.
- **`inviteWorkspaceMember`** (critical) enqueues `system.workspace_invitation.v1` inside its existing transaction. Returns `emailSent: !deduped` (today always `true` because invitations don't carry a dedupe key, but the type stays honest).
- **`createWorkspace`** (best-effort welcome) calls `repos.workspaceMemberships.existsAnyByUser({ userId: ctx.user.id })` before the new membership insert; if false, after the insert enqueues `system.workspace_ready.v1` wrapped in try/catch.
- **Password reset (spec 0011)** consumes `forgot-password` and
  `password-changed` as critical templates. 0011 checks the
  forgot-password collapse window before token rotation so a repeated request
  does not invalidate an already delivered link. The outbox dedupe key remains a
  defensive duplicate-insert guard, not the primary reset-token collapse
  mechanism.
- **Email verification** template ships unused; integration lands with
  [0017-email-verification.md](0017-email-verification.md).
- **Internal endpoints** (Fastify routes, HMAC auth via shared secret in `Authorization: Bearer <hmac>`):
  - `POST /internal/email/tick` — removed by worker runtime migration. The email worker now runs in `apps/worker`.
  - `GET /internal/email/health` — returns `{ queuedCount, processingCount, failedRecentCount, oldestQueuedAgeMs }`. For ops dashboards.

## Environment variables

All `process.env` reads in `apps/api/src/app/config.ts`. New `env.email` group.

| Env var | Type | Required (prod) | Notes |
|---|---|---|---|
| `MAIL_PROVIDER` | `"resend" \| "capture"` | yes | Defaults to `capture` outside production. |
| `MAIL_FROM_ADDRESS` | string | yes when provider ≠ `capture` | Validated as `name@domain`. |
| `MAIL_FROM_NAME` | string | optional | Defaults to `"Runsheet"`. |
| `MAIL_REPLY_TO` | string | optional | |
| `MAIL_RECIPIENT_HASH_SECRET` | string | yes when provider ≠ `capture` | HMAC key for log correlation. |
| `RESEND_API_KEY` | string | yes when `MAIL_PROVIDER=resend` | Never logged. |
| `MAIL_WORKER_INPROCESS` | boolean | optional | Default `true`. |
| `MAIL_INTERNAL_HMAC_SECRET` | string | yes | Secures `/internal/email/*`. Never logged. |
| `MAIL_OUTBOX_BODY_ENCRYPTION_KEY` | base64url 32-byte secret | yes for sensitive token-bearing templates | Encrypts rendered outbox `html`/`text` for templates that carry raw token URLs. |

## Logging and redaction

Per-attempt log: `{ outboxId, templateKey, templateVersion, recipientHash, attempt, provider, durationMs, ok, errorCode?, providerStatus? }`. Per-tick summary: `{ msg: "email_worker_tick", workerId, claimed, sent, retried, failed, durationMs, oldestQueuedAgeMs }`.

The logger **never** sees:

- Subjects, HTML, text bodies.
- Recipient addresses (plaintext).
- Token URLs (`inviteUrl`, `resetUrl`, `verifyUrl`).
- Provider credentials (`RESEND_API_KEY`, future `SMTP_PASSWORD`).
- HMAC secrets.

Add redact paths to `@runsheet/observability` (the exact module path is whichever exports redact paths today — verify and extend, do not duplicate):

```
*.recipientEmail
*.recipient_email
*.html
*.text
*.subject
*.inviteUrl
*.resetUrl
*.verifyUrl
*.providerApiKey
*.resendApiKey
*.smtpPassword
*.smtp_password
*.MAIL_INTERNAL_HMAC_SECRET
authorization
```

Provider error redaction (`classify-error.ts`) strips verbose strings; only the coarse `MailErrorCode` and a short hand-authored `redactedMessage` is persisted to `lastErrorMessageRedacted`.

## Sensitive token email bodies

Token-bearing system templates such as invitation, password reset, and
verification render raw URLs into email bodies. Those rendered bodies must not be
persisted in plaintext outbox columns.

MVP sensitive body design:

- Template registry entries can mark `containsTokenUrl: true`.
- `enqueueEmail` still renders inside the originating transaction, but for
  `containsTokenUrl` templates it encrypts rendered `html` and `text` before
  inserting the outbox row.
- Encryption uses authenticated encryption with a random nonce per field,
  `MAIL_OUTBOX_BODY_ENCRYPTION_KEY`, and an encoded envelope that includes a
  version and key id. The worker decrypts immediately before provider send.
- Rendered `subject` must not contain raw token URLs. If a future sensitive
  subject contains a token, it must be encrypted too before persisting.
- Capture transport may display decrypted output through the approved developer
  capture surface, but structured logs and database plaintext columns must not
  contain the raw URL.
- Purge behavior still clears encrypted `html`/`text` at `bodyPurgeAt`.

This design is required before 0011 can enqueue password-reset email. A future
alternative durable design is acceptable only if it also avoids persisted
plaintext raw token URLs.

## Token handling

The mailer **never**:

- Generates tokens.
- Hashes tokens.
- Persists tokens or plaintext token URLs. Token-bearing templates store
  encrypted rendered `html`/`text` as described above and purge those encrypted
  bodies at `bodyPurgeAt`.
- Logs raw tokens.
- Logs raw URLs.

The originating mutation builds the full URL (e.g.,
`${env.dashboardOrigins[0]}/invite/${rawToken}`) and passes it in the template
payload. For token-bearing templates, the URL exists only in memory during
render/encrypt and worker decrypt/send; the persisted outbox body is encrypted.
Password reset links use `${env.dashboardOrigins[0]}/reset-password/${rawToken}`.

## Future event-email extension points

The same `email_outbox`, `MailProvider`, `EmailWorker`, retry, and retention stack will host event emails. Differences arrive incrementally:

- `templateKey LIKE 'event.%'` — the future event-template renderer registers next to the system one. `renderEmail` dispatches by `namespace`.
- Event renderers fetch template + variables from the database (Tiptap or React Email subset, TBD by a future spec). Same return shape: `{ subject, html, text, version, bodyRetentionMs, criticality }`.
- `attachments JSONB` column added then; references only (no bodies in JSONB).
- Event templates may use different dedupe rules and retention; the per-template registry handles this.
- A future suppression list may live alongside the outbox; system templates can opt out of suppression for password reset etc.

No code from this spec ships event-template paths.

## Testing strategy

### `packages/email` (unit + snapshot)

- For each template, `renderEmail({ templateKey, input: previewData })` returns a stable `{ subject, html, text, version, bodyRetentionMs, criticality }`. Snapshot the subject and a normalized HTML; explicit assertions for plain-text content.
- `inputSchema.parse` rejects missing/empty fields per template with a clear error.
- `registry` exhaustiveness: every entry has component, schema, subject builder, version, criticality, bodyRetentionMs. A type-level test ensures the union of declared keys equals the registry's keys.
- `template-key.ts` parses valid keys and rejects malformed ones.

### `apps/api/src/modules/email` (unit)

- `classify-error.ts` produces expected `MailErrorCode` and transient flag for representative Resend error shapes (auth, rate limit, 5xx, validation, payload too large, network).
- `dedupe-key.ts` collapses inside the window and admits after.
- `redaction.ts` `buildRecipientHash` is stable for the same input + secret.
- `backoff.ts` returns values inside the expected envelope (base..max with jitter).
- `capture.provider.ts` records sends in memory without I/O.

### `packages/email/src/worker` (integration, real Postgres)

- Two simulated workers claim a batch and never overlap: insert 20 rows, run two workers in parallel, assert exactly 20 sent and no double-claim. Real DB, real `SKIP LOCKED`.
- Flaky-provider mock (fails twice then succeeds) ends `sent` after the expected backoff sequence.
- Permanent-error mock transitions to `failed` after one attempt; body purged at `failedAt + MAIL_FAILED_BODY_RETENTION_MS` code constant.
- Stale lock reclaim: manually back-date `lockedAt` past the lease; next tick reclaims.
- Retention sweep clears body+subject and sets `bodyPurgedAt` on rows past `bodyPurgeAt`. Sensitive templates (forgot-password) purge within minutes.
- The former HTTP `POST /internal/email/tick` endpoint was removed by worker runtime migration; `apps/worker` claims and processes batches.

### Integration with mutations

- `inviteWorkspaceMember` inserts an `email_outbox` row with `templateKey='system.workspace_invitation.v1'`, expected `recipientHash`, expected `metadata`. `emailSent` is `true`. If render throws (e.g., a schema bug introduced by a faulty refactor), the invitation row is rolled back.
- `createWorkspace` enqueues `system.workspace_ready.v1` only for the user's first workspace. If enqueue throws (simulated), workspace creation still succeeds and the failure is logged.
- The `capture` provider receives the right envelope in the test process.

### Manual checks

- `pnpm dev:api` with `MAIL_PROVIDER=capture` (default): trigger an invitation. Capture provider prints the rendered email JSON to stdout. Logs contain `recipientHash` only; no subject, body, recipient address, URL, or secret.
- `pnpm dev:api` with `MAIL_PROVIDER=resend` and a sandbox `RESEND_API_KEY`: real delivery to a test inbox.
- `pnpm --filter @runsheet/email preview` on `http://localhost:3030`: browse every template with sample data.
- Manual tick via `POST /internal/email/tick` was removed by worker runtime migration. Run `apps/worker` for delivery.
- Manual health: `curl -H "Authorization: Bearer $HMAC" http://localhost:3000/internal/email/health` returns counts.

## Rollout / migration notes

1. Land `packages/email` first (no consumers yet). Snapshot tests gate the templates.
2. Land `email_outbox` migration. Confirm `db:generate` flow works in dev; commit migration + journal.
3. Land `apps/api/src/modules/email` and the worker (provider defaults to `capture`). Internal routes registered. No production behavior changes yet.
4. Land `inviteWorkspaceMember` integration. In production, set `MAIL_PROVIDER=resend` + `RESEND_API_KEY` + `MAIL_FROM_ADDRESS` + `MAIL_RECIPIENT_HASH_SECRET` + `MAIL_INTERNAL_HMAC_SECRET`. Retire `EXPOSE_INVITATION_LINK_IN_PAYLOAD` in a separate cleanup task once verified.
5. Land `createWorkspace` welcome integration.
6. Land sensitive token-body encryption before any token-bearing email template
   is enabled in production, including 0011 password reset.
7. When spec 0011 ships, it adds `forgot-password` and `password-changed` enqueues at its mutations.
8. Email verification template ships unused; integration belongs to
   [0017-email-verification.md](0017-email-verification.md).

Worker runtime migration removed scheduler-driven `POST /internal/email/tick`. Run `apps/worker`; use `MAIL_WORKER_INPROCESS=false` only as a temporary legacy disable override during mixed-version rollout.

## Acceptance criteria

1. `packages/email` exists at `@runsheet/email`, exports the documented surface (`registry`, `render`, `template-key`, types), and has snapshot tests for all five templates.
2. `pnpm --filter @runsheet/email preview` renders all five templates at `http://localhost:3030` with sample data.
3. `apps/api/src/modules/email/` exists with `provider/` (2 impls + factory + classifier), `outbox/` (enqueue, settle, dedupe), `worker/` (worker, tick, claim, backoff, retention), `routes/` (internal tick + health, HMAC-auth), `redaction.ts`, `helpers/`.
4. `email_outbox` table exists with documented columns, enums, indexes; first migration committed and applies cleanly.
5. `AppContext` exposes `mail: MailProvider`; provider selected at boot from `MAIL_PROVIDER`. `createAppContext({ overrides: { mail } })` works.
6. Production startup fails fast when `MAIL_PROVIDER=resend` and `RESEND_API_KEY` / `MAIL_FROM_ADDRESS` / `MAIL_RECIPIENT_HASH_SECRET` / `MAIL_INTERNAL_HMAC_SECRET` is missing.
7. `MAIL_PROVIDER=capture` (default outside production) never opens a network socket. Rendered messages print to stdout. Logs contain `recipientHash` only.
8. `enqueueEmail` runs inside the originating transaction; renders via `react-email`; inserts a row with rendered `subject` and body fields. Non-sensitive templates store rendered `html`/`text`; sensitive token-bearing templates store encrypted `html`/`text`. Render, schema, or encryption failures throw and roll back the originating mutation.
9. `inviteWorkspaceMember` enqueues `system.workspace_invitation.v1` and returns `emailSent: !deduped` (today always `true`).
10. `createWorkspace` enqueues `system.workspace_ready.v1` only when the acting user has no prior active workspace memberships. Enqueue failure is caught and logged; workspace creation succeeds.
11. The worker (either driver) claims due rows via `SELECT … FOR UPDATE SKIP LOCKED`, marks them `processing`, sends via the configured provider, settles, and never double-claims under concurrent workers.
12. Transient provider errors retry with exponential backoff + jitter up to the `MAIL_MAX_ATTEMPTS` code constant. Permanent errors mark the row `failed` immediately. Every attempt produces a redacted structured log entry.
13. Stale locks (`status='processing' AND locked_at < now - lease`) are reclaimed by the next tick.
14. Sent rows have `bodyPurgeAt = sentAt + bodyRetentionMs` resolved from the template registry. The retention sweep clears `subject`/`html`/`text` when `bodyPurgeAt <= now` and sets `bodyPurgedAt`. Failed rows purge after the `MAIL_FAILED_BODY_RETENTION_MS` code constant. Stale queued rows (>7 d, never attempted) are cancelled.
15. The structured logger never receives subject, body, recipient address, token URLs, or provider credentials. New redact paths exist for `*.recipientEmail`, `*.html`, `*.text`, `*.subject`, `*.inviteUrl`, `*.resetUrl`, `*.verifyUrl`, `*.providerApiKey`, `*.resendApiKey`, `*.smtpPassword`, `authorization`.
16. Templates marked `containsTokenUrl` encrypt rendered `html`/`text` before
    insert, decrypt only for provider send/capture output, and never persist raw
    token URLs in plaintext outbox body columns.
17. The mailer writes no activity rows; the workspace activity feed is unchanged.
18. Worker runtime migration removed `POST /internal/email/tick`. `GET /internal/email/health` remains behind HMAC auth.
19. `templateKey` namespace `system.*` and `event.*` are documented; no event-namespace code exists; no `attachments` column exists.
20. No GraphQL surface changes beyond the `InviteWorkspaceMemberPayload.emailSent` doc-string update.
21. nodemailer SMTP provider is **not** in this spec. A follow-up spec (`0010a-smtp-provider.md`) covers it.

## Open questions

- **Deployment runtime.** The backend runs on a self-hosted VM — Docker images deployed with Kamal, long-running, with the worker as a separate always-on process. The design's worker driver split still applies.
- **Whole-row deletion.** The spec keeps rows for 90 days after `bodyPurgedAt`. Should this be enforced by the retention sweep or by a separate operator-triggered cleanup? Defer.
- **Plaintext `recipientEmail` after `bodyPurgedAt`.** Keep until row deletion in MVP. A future spec may purge or encrypt; flag in compliance review.
- **Resend webhooks.** Bounces/complaints via webhook are a follow-up; until then, the Resend dashboard is authoritative.
- **`MAIL_INTERNAL_HMAC_SECRET` rotation.** Procedure deferred; document expectations in the operating manual.
- **Locale-aware templates.** English only; the registry can extend to `(templateKey, locale) → entry` later.
- **`react-email` API drift.** v2 supports `{ plainText: true }`; v3 may move to `toPlainText(html)`. The wrapper in `packages/email/src/render.ts` hides the difference. Pin a version range in `package.json`; revisit on upgrade.
- **Idempotency for SMTP follow-up.** Resend has `idempotencyKey`. nodemailer SMTP does not. The follow-up spec addresses this by relying on outbox + locking + `Message-ID` headers we generate.
