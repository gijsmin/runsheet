# 04. Backend schema, enums, repositories

> **Superseded framing (2026-06-28).** This task documents the **shipped foundation** and was written under the earlier scope. Current model: the typed block-based template editor — content is a strict **`TemplateDocument`** (Tiptap is editor-only), briefing **rendering** + conditional **evaluation** are built, **preview is reintroduced** (preview-as-attendee via the real render path), blocks have **categories + capabilities** with server-side **required-block** validation, email types have a **subject**, and `order_page`/`order_email` are partner **worksheet/workflow** surfaces (not payments). Authoritative: [spec](../../specs/0031-event-templates-foundation.md) · [plan](../template-editor-implementation-plan.md) · [README](README.md).

Status: **planned**

Layer: **backend**

## Spec Section

0031 §"Data Model Changes".

## Goal

Add the template enums, the `templates` table, the repository, and close the `guestlists.briefing_template_id` FK — pure data layer, no resolvers.

## Dependencies

- 03 (type constants; allow-lists inform nothing in the DB but the enum values must match).

## Scope

- **Enums** (`packages/database/src/enums/templates.ts`, re-exported from `enums/index.ts`):
  - `template_type`: `briefing_page`, `order_page`, `attendee_email`, `order_email`.
  - `template_status`: `active`, `archived`.
- **Table** `templates` (`packages/database/src/schema/templates.ts`): `id` (uuid pk), `workspace_id` (uuid, denormalized), `event_id` (uuid → `events.id`, `onDelete: cascade`, ownership source), `type` (`template_type`), `name` (text), `description` (text, nullable), `content` (jsonb), `style_configuration` (jsonb, nullable), `status` (`template_status`, default `active`), `created_by_user_id`/`updated_by_user_id` (uuid → `users.id`, `onDelete: set null`), `archived_at` (ts, nullable), `deleted_at` (ts, nullable), `created_at`, `updated_at`.
  - Unique index `(event_id, type, lower(name))` (case-folded name uniqueness per type within an event) — mirror `guestlists_event_name_ci_unique`.
  - Index `(event_id, type, status, deleted_at)` for listing/selectors.
- **Guestlist FK** (`packages/database/src/schema/guestlists.ts`): add `.references((): AnyPgColumn => templates.id, { onDelete: "restrict" })` on the existing `briefing_template_id` column (no new column). **`restrict`** so a referenced template cannot be deleted.
- **Repository** `packages/database/src/repositories/templates/` (write/read split) + `templates.repo.ts` factory: `findById`, `listByEventIds` (batch for DataLoaders), `listForEvent(filter)`, `create`, `update`, `archive`, `restore`, soft-`delete`, `findReferencingGuestlists(templateId)`, `countReferencingGuestlists(templateId)`.
- Re-export schema from `packages/database/src/schema/index.ts`.

## Non-scope

- SDL/resolvers/validation wiring (05). Permissions/activity (06). Media kind (07).

## Implementation Notes

- Mirror `packages/database/src/repositories/guestlists/` (write.ts/read.ts/types.ts + factory). Repos are data-access only; one-line JSDoc per method.
- **Migration is write-fenced.** Re-export schema/enums first, then the user runs `pnpm db:generate`; the enum `ADD VALUE` + functional unique index need `drizzle-kit generate --custom` and the SQL body is authored by the user. `db:check` is chain-only — verify the journal.
- `restrict` is a deliberate deviation from the domain doc's "handled safely"; the resolver preflight (05) gives a friendly error before the DB constraint fires.

## Likely Files / Modules

- `packages/database/src/enums/templates.ts`, `enums/index.ts`
- `packages/database/src/schema/templates.ts`, `schema/index.ts`, `schema/guestlists.ts`
- `packages/database/src/repositories/templates/{write,read,types}.ts`, `templates.repo.ts`, repository registry

## Acceptance Criteria

- [ ] Schema + enums compile and re-export; `pnpm db:check` clean after the user generates the migration.
- [ ] Repo supports list/get/create/update/archive/restore + `referencedByCount` + reference checks.
- [ ] Guestlist FK is `onDelete: restrict`.
- [ ] Unique `(event_id, type, lower(name))` and the listing index exist.

## Test Expectations

- [ ] Repo integration: create/list/get/update/archive/restore; case-folded uniqueness collisions rejected; workspace/event isolation; `referencedByCount` accurate.
