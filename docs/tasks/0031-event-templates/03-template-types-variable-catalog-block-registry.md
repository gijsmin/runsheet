# 03. Template types, variable catalog, block registry

> **Superseded framing (2026-06-28).** This task documents the **shipped foundation** and was written under the earlier scope. Current model: the typed block-based template editor — content is a strict **`TemplateDocument`** (Tiptap is editor-only), briefing **rendering** + conditional **evaluation** are built, **preview is reintroduced** (preview-as-attendee via the real render path), blocks have **categories + capabilities** with server-side **required-block** validation, email types have a **subject**, and `order_page`/`order_email` are partner **worksheet/workflow** surfaces (not payments). Authoritative: [spec](../../specs/0031-event-templates-foundation.md) · [plan](../template-editor-implementation-plan.md) · [README](README.md).

Status: **planned**

Layer: **shared + frontend**

## Spec Section

0031 §"Type-scoped variable catalog" / §"Type-scoped block registry".

## Goal

Define the four template types' **allowed variables** and **allowed blocks**, with capabilities (`static | dynamic_placeholder | future`), per-block config schemas, and required future render context. Put the allow-list **data/schemas the backend validator needs** in `@runsheet/validation`; put the **presentation registries** (labels/icons/descriptions/config UI) in the dashboard editor. One source of truth for *what is allowed*; the dashboard owns *how it looks*.

## Dependencies

- 02 (contracts + `validateTemplateContent` hook for allow-list membership).

## Scope

- **Shared allow-list data** (`@runsheet/validation`):
  - Variable catalog entries: `{ scope, key, allowedTemplateTypes, availability:"real"|"forward_seam" }` for each type per the master plan §3.5 (briefing/attendee_email: event/guestlist/attendee/attendee.customField/credential/assignedItems; order_page/order_email: event/partner/order[forward_seam]).
  - Block registry entries: `{ kind, allowedTemplateTypes, capability, configSchema, requiresContext }` per master plan §3.6, including `order_summary`, `order_items_table`, `order_deadline`, `partner_instructions`, `order_button`, `deadline_notice`, `email_button`, and the future/disabled set (`qr_code`, `payment_summary`, `calendar_invite`, `conditional_content`).
  - Per-block config Zod schemas (e.g. `attendee_table` columns/filters/sort/emptyBehavior).
  - **Email-safe constraint**: `attendee_email`/`order_email` allow only the curated email-safe block set (no layout-heavy/app-only blocks).
  - Helpers: `listVariablesForType(type)`, `listBlocksForType(type)`, membership predicates consumed by `validateTemplateContent`.
- **Dashboard presentation registries** (`apps/dashboard/src/modules/templates/editor/registries/`):
  - `template-variable-catalog.ts`, `template-block-registry.ts` — import the shared allow-lists and add `labelKey`/`descriptionKey`/icon/config-UI metadata. Attendee custom-field tokens are sourced per-event dynamically (read existing custom-field definitions; token stores field id).

## Non-scope

- Rendering / resolution / data fetching.
- The Tiptap nodes and editor UI that *consume* these registries (task 10).

## Implementation Notes

- The shared allow-lists are the authority; the dashboard registry must not introduce a block/variable the shared list doesn't allow (typecheck this by deriving dashboard entries from the shared `kind`/`key` unions).
- `future` blocks are present only as explicitly disabled entries.
- i18n keys only for labels/descriptions; no literal copy in the registry.

## Likely Files / Modules

- `packages/validation/src/templates/{variable-catalog,block-registry,block-configs}.ts`
- `apps/dashboard/src/modules/templates/editor/registries/{template-variable-catalog,template-block-registry}.ts`
- `packages/i18n/src/locales/en/templates.ts` (label/description keys)

## Acceptance Criteria

- [ ] Each type exposes a different allowed variable set and block set.
- [ ] Out-of-type variables/blocks are rejected by `validateTemplateContent`.
- [ ] Email types only allow email-safe blocks.
- [ ] `future` blocks appear only as disabled entries.
- [ ] No `purpose`/subtype anywhere; dashboard registry cannot reference a non-allowed kind/key (type-enforced).

## Test Expectations

- [ ] Unit: per-type variable filtering; per-type block filtering; email-safe set; future-disabled.
- [ ] Unit: `validateTemplateContent` rejects an `order_summary` block in a `briefing_page` doc and an order-only variable in a briefing doc.
