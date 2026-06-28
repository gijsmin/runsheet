# Conventions

Cross-domain conventions for data modeling, naming, files, tokens, deletion, lifecycle, permissions, activity, and templates. Domain docs are still the source of truth for domain-specific behavior. This document records the patterns that repeat across many domains.

> **API data access** is documented in [docs/dev/api-architecture.md](../dev/api-architecture.md): `ctx.repos.<domain>.<method>(args)` for reads/writes, `ctx.db.transaction(async ({ repos }) => ...)` for atomic flows, repository factory pattern, sanctioned raw-`db` exceptions.

## Source-of-Truth Precedence

1. Domain docs (`docs/domains/*`) for business rules and data model behavior.
2. Product docs (`docs/product/*`) for intent, scope, and flows.
3. Glossary (`docs/product/glossary.md`) for terminology.
4. Specs for implementation slices.

When two docs disagree, prefer the domain doc and flag the discrepancy.

## Data Model Naming

- Use snake_case for suggested field names.
- Use `*_file_id` for file references (for example `image_file_id`, `logo_file_id`, `avatar_file_id`, `download_file_id`).
- Use `*_token_hash` for hashed secrets (for example `briefing_token_hash`, portal `token_hash`).
- Use `deleted_at` for deletion markers.
- Use `display_number` for stored monotonic numbers per parent. The rendered code is derived at read time and never stored.

## Display IDs

- Attendee display ID is rendered as `${guestlist.code_prefix}-${attendee.display_number}`, for example `CRW-42`.
- Order code is rendered as `ORD-${order.display_number}`, for example `ORD-42`.
- No zero-padding, no fixed width.
- Rendered strings are not stored.
- Lookup parses on the last hyphen and resolves by `(event_id, display_number)`. The prefix is informational.

## Event Slug

- An event slug is a human-readable URL identifier for an event, mirroring the workspace-slug precedent (`apps/api/src/modules/workspaces/workspace/slug.ts`).
- Normalization: lowercase; letters, digits, and hyphens only; collapse and trim hyphens; capped at 60 characters.
- A reserved set is rejected, including `new` (keeps the create route unambiguous).
- Collisions on the generated path are resolved with a deterministic `-N` suffix (`name`, `name-2`, `name-3`, …).
- Uniqueness is per `(workspace_id, slug)` — unique per workspace, not global (unlike workspace slugs, which are globally unique).
- The slug is generated on create and changed only on an explicit request; a name change does not change the slug.
- The slug is a public identifier and is never an authorization input. The canonical UUID `id` remains the only key used for authorization, foreign keys, and lookups. See [docs/domains/events.md](../domains/events.md).

## File Conventions

- Every file has an ownership scope: workspace-scoped, event-scoped, or user-scoped.
- File kind must match the ownership scope and must match the kind expected by the linking slot.
- `storage_key` is server-side only and must never be returned to clients.
- URLs are derived at read time. Signed and time-bounded URLs may be used.
- Template media is referenced from template content by `file_id` references, never by permanent URL.
- Records never embed file URLs, MIME types, or storage keys. They store only the file id.

## Token and Code Conventions

- Raw values are generated server-side and shown or sent at most once (briefing links, portal links, invitation tokens).
- Outward user-action URL tokens and codes (workspace invitations, password reset, email verification, email change, future briefing links, future portal links) are exactly 24 base64url characters. Generate them from 18 random bytes. This limit does not apply to protocol/session transport secrets such as access JWTs, refresh tokens, CSRF tokens, OAuth state/nonce/PKCE values, provider tokens, cursors, storage keys, or the existing stateless signed unsubscribe token.
- Only the hash is persisted (`briefing_token_hash`, portal `token_hash`). Token-hash columns for outward user-action links use `varchar(24)` and store a 24-character base64url HMAC-SHA256 digest truncated with `.slice(0, 24)`.
- Rotation generates a new value and replaces the stored hash, invalidating previously issued links.
- Raw tokens, raw codes, and hashes must never appear in activity metadata, exports, or logs.

## Deletion Conventions

- Rows are marked with `deleted_at` and hidden from normal queries; hard deletes are used only where explicitly stated.
- Restore is provided where supported.
- Hard delete is administrative cleanup, not a product action in MVP. Product-level `*.delete` keys mean non-destructive delete unless a domain doc explicitly says otherwise. Expose `*.restore` only for domains that support restore. Exception: custom roles (both workspace and event scope) use the product wording "delete role" and the permission key `workspace.roles.delete`, but the action is implemented as a non-destructive delete (sets `roles.deleted_at`; never hard-deletes the row).

## Event Lifecycle Conventions

- `status` is stored on the event with values `draft`, `active`, `archived`.
- Schedule display states (upcoming, current, past) are derived from `event_dates` at read time when `status` is `active`.
- Draft and archived override date-derived display states.

## Workspace_id Denormalization

- Event-scoped records may store `workspace_id` directly for query efficiency and access checks.
- The parent relationship remains the ownership source.
- A `workspace_id` value that does not match the parent's workspace is an integrity error.

## Permission Naming

- Permission keys are lowercase and dot-separated.
- Preferred format is `domain.resource.action` (for example `attendee.update`, `workspace.members.invite`).
- Two-segment keys are allowed for top-level domain actions (for example `event.view`, `partner.create`) when they are already documented that way.
- Future permissions must be marked clearly (for example `order.files.view (future)`).
- Product-level `*.delete` permission keys represent non-destructive delete unless a domain doc explicitly marks an operation as administrative hard delete. Use `*.restore` only for domains that support restore. Exception: `workspace.roles.delete` is a product-level role-deletion permission implemented as a non-destructive delete (sets `roles.deleted_at`). See Deletion Conventions.

## Activity Conventions

- `docs/domains/activity.md` is canonical for activity type strings.
- Metadata is structured JSON in MVP.
- Metadata must not contain raw secrets, raw tokens, raw codes, hashes, password fields, or storage keys.
- Activity explains state changes; current state lives on the domain record.

## Template Conventions

- Templates are **typed**. The type is chosen at creation and is **immutable** thereafter; it fixes the template's surface, render context, required blocks, allowed variables, allowed visibility rules, per-block capabilities, and whether a subject field exists.
- The persisted content is a **strict, versioned `TemplateDocument`** (a typed tree of blocks), validated per type on every write. It is the source of truth for content. **Tiptap is the dashboard editor runtime and adapter layer only — not the stored model**; raw Tiptap JSON is never persisted.
- Blocks have a category — **system** (required, data-driven), **editable** (user-owned), or **hybrid** (locked behavior, editable presentation) — and a `BlockCapabilities` matrix (removable / movable / duplicateable / contentEditable / titleEditable / styleEditable / visibilityEditable / actionEditable). Required system/hybrid blocks and locked action URLs are validated **server-side**; UI affordances are convenience only. See [docs/domains/template-blocks.md](../domains/template-blocks.md).
- Email types (`attendee_email`, `order_email`) have a **subject**; page/portal types (`briefing_page`, `order_page`) do not.
- Rendered HTML is output only and must not be round-tripped into stored content.
- Inline media is referenced through `file_id` attributes (kind `template_media`), never by permanent URL.
- Template variables are stored as `{scope,key}` references and resolve at render/send time against the allowed context for the type. Visibility rules are stored as definitions and **evaluated at render time**. See [docs/domains/template-rendering.md](../domains/template-rendering.md).
- Order templates are operational, not commerce: `order_page` is the partner **order worksheet** (the external order portal; partner link e.g. `/o/{token}`, with the canonical route owned by the orders domain) and `order_email` is partner-order **workflow** email. Do not model them around payments, checkout, invoices, or carts (those are future / out of scope, and would be owned by the orders domain).

## Seed Data Conventions

Use a single idempotent app seed for local bootstrap. Keep `seedSystemData` system-only and keep user/workspace/billing/event/invitation demo data in `seedAppData`. App seed steps live under `apps/api/src/modules/seed-data/app/`, one file per stage (`roles`, `users`, `workspace`, `billing`, `events`, `event-memberships`, `invitations`, plus `constants` and `dates`); `data.ts` is orchestration only and threads each stage's typed result into the next. The CLI entrypoint is `apps/api/seed.ts`. Do not introduce environment-specific seed profiles unless explicitly requested.

## MVP Versus Future

- Items marked future, out of scope, or listed as open questions must not be implemented without an explicit product decision.
- A future open question being answered "yes" in another doc does not by itself promote it; an explicit product decision is required.
