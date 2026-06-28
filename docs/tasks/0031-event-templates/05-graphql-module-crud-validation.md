# 05. GraphQL module, CRUD, validation

> **Superseded framing (2026-06-28).** This task documents the **shipped foundation** and was written under the earlier scope. Current model: the typed block-based template editor — content is a strict **`TemplateDocument`** (Tiptap is editor-only), briefing **rendering** + conditional **evaluation** are built, **preview is reintroduced** (preview-as-attendee via the real render path), blocks have **categories + capabilities** with server-side **required-block** validation, email types have a **subject**, and `order_page`/`order_email` are partner **worksheet/workflow** surfaces (not payments). Authoritative: [spec](../../specs/0031-event-templates-foundation.md) · [plan](../template-editor-implementation-plan.md) · [README](README.md).

Status: **planned**

Layer: **backend**

## Spec Section

0031 §"API or Handler Changes" / §"Validation Rules" / §"State Transitions".

## Goal

Expose templates over GraphQL with create/update/archive/restore mutations and queries, validating persisted content/style through the shared Zod contracts by template type, and enforcing the integrity guards. No rendering or preview.

## Dependencies

- 04 (table + repo). 02/03 (validators + allow-lists).

## Scope

- **SDL** `apps/api/schema/template.schema.graphql`:
  - `type Template { id, event, type, name, description, content: JSON!, styleConfiguration: JSON, status, referencedByCount: Int!, createdAt, updatedAt }` (no `archived_at`/`deleted_at`).
  - `enum TemplateType { BRIEFING_PAGE, ORDER_PAGE, ATTENDEE_EMAIL, ORDER_EMAIL }`, `enum TemplateStatus { ACTIVE, ARCHIVED }`.
  - `input TemplatesFilter { type, status, includeArchived: Boolean = false }`; patch-style `CreateTemplateInput`/`UpdateTemplateInput`.
  - `extend type Event { templates(filter: TemplatesFilter): [Template!]! }`; `extend type Query { template(id: ID!): Template }`; mutations `createTemplate/updateTemplate/archiveTemplate/restoreTemplate` (return the entity).
- **Module** `apps/api/src/modules/templates/` (resolvers, mapper, fields, helpers, `module.ts`) mirroring `guestlists/`; `Event.templates` via DataLoader (`listByEventIds`); `referencedByCount` via a batched loader over `countReferencingGuestlists`.
- **Mutations** (one file each) follow `create-guestlist.ts`: `requireAuth` → resolve entity → ownership chain (template → event → workspace) → `requireEventPermission(...event.templates.manage)` (writes) / `event.view` (reads) → `assertEventEditable` → `parseInput` → `validateTemplateContent(content, type)` → mutate + `recordActivity` in one `ctx.db.transaction(async ({ repos }) => …)`.
- **Integrity guards** (helpers `helpers/references.ts`): on `updateTemplate`, reject a `type` change when `findReferencingGuestlists` is non-empty (`INVALID_INPUT`); on delete, reject while referenced (preflight before FK `restrict`); archive allowed while referenced.
- **Validation:** content validated by type via shared Zod; `style_configuration` validated against `TemplateStyleConfiguration`; patch semantics (omitted unchanged; explicit null clears nullable).

## Non-scope

- Permissions catalog + activity types (06) — this task *calls* `requireEventPermission`/`recordActivity` but their definitions land in 06.
- `template_media` validation (07). Guestlist write path (08). Any render/preview query.

## Implementation Notes

- `content`/`styleConfiguration` ride the existing `JSON` scalar. Mutations return the entity directly (repo convention).
- Run `pnpm codegen`; never hand-edit generated artifacts.
- Order with 06: land the permission key + activity types together with, or just before, this task so the resolver compiles; if sequencing separately, stub against the keys added in 06.

## Likely Files / Modules

- `apps/api/schema/template.schema.graphql`
- `apps/api/src/modules/templates/{module,resolvers,mapper,fields}.ts`, `helpers/{access,references}.ts`
- `apps/api/src/modules/templates/mutations/{create,update,archive,restore}-template.ts`
- `apps/api/src/core/graphql/context.ts` (register `repos.templates`)

## Acceptance Criteria

- [ ] CRUD works; `Event.templates(filter)` + `template(id)` return correctly.
- [ ] Invalid type-specific content (wrong block/variable for the type) is rejected.
- [ ] Type change blocked while referenced; delete blocked while referenced; archive allowed.
- [ ] **No render/preview query exists.** No hand-edited generated files.

## Test Expectations

- [ ] Integration: CRUD per type; `(event_id,type,name)` uniqueness; workspace/event isolation.
- [ ] Integration: out-of-type content rejected; patch semantics (null clears); type-change/delete integrity; archive-while-referenced allowed.
