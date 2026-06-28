# Validation: 0031 — Typed Block-Based Template Editor (Event Templates)

Source spec: [`../0031-event-templates-foundation.md`](../0031-event-templates-foundation.md) (status: **active draft**, rewritten 2026-06-28)
Task dir: [`../../tasks/0031-event-templates/`](../../tasks/0031-event-templates/README.md) · Plan: [`../../tasks/template-editor-implementation-plan.md`](../../tasks/template-editor-implementation-plan.md)

> **Record reset 2026-06-28.** The previous record ("Missing — entire feature unbuilt; 25/27 criteria Missing") is **obsolete**. It validated an earlier draft against an empty codebase; since then the **foundation shipped** and the spec was rewritten to the typed block-based model. This record reflects current reality: the foundation is **implemented**; the **formalization layer** is the outstanding work.

## Status

- Foundation (data model, CRUD, editor, briefing render, assignment): **Implemented**.
- Formalization (definitions, categories, capabilities, required/default blocks, required-block validation, email subject, hybrid locked-action, preview reintroduction): **Not yet built** — the current required work.
- Confidence: **High** (verified by repository discovery 2026-06-28).
- Risk level: **Medium** — the gap is missing *guardrails* (required-block + capability + subject validation, locked-action enforcement), so today a document can be saved without its required blocks or with an unconstrained action; correctness of shipped briefing rendering is unaffected.

## Implemented (foundation) — verified

| Item | Status | Evidence |
|---|---|---|
| `templates` table (`type`/`name`/`description`/`content`/`style_configuration`/`status`/soft-delete + `created_by`/`updated_by`) | Implemented | `packages/database/src/schema/templates.ts` |
| `template_type` (`briefing_page`/`order_page`/`attendee_email`/`order_email`) + `template_status` enums | Implemented | `packages/database/src/enums/templates.ts` |
| `templates.repo.ts` + `template_assignments` repo/resolver | Implemented | repositories; [0038](../0038-template-assignment-and-guestlist-segment-matching.md) |
| `template_media` file kind + `file_id` references + validation | Implemented | files enum + `validateTemplateContent` media checks |
| Briefing assignment write path (via `template_assignments`, not the legacy FK) | Implemented | [0038](../0038-template-assignment-and-guestlist-segment-matching.md) |
| `event.templates.manage` permission + `template.*` activity | Implemented | permissions/activity registries |
| `template.schema.graphql` + `apps/api/src/modules/templates/` CRUD (create/update/archive/restore), `Event.templates`, `template(id)` | Implemented | API module + SDL |
| Strict `TemplateDocument` + typed `TemplateStyleConfiguration`; Zod validation on save | Implemented | `packages/validation/src/templates/*` |
| Per-type allow-lists (`variable-catalog`, `condition-catalog`, `block-registry`, `block-configs`, `template-type-sets`) | Implemented | `packages/validation/src/templates/*` |
| Dashboard Tiptap-backed editor + adapters (config-driven core) | Implemented | `apps/dashboard/src/modules/templates/editor/*` |
| Briefing render pipeline: resolve → validate → variables → **conditional evaluation** → media/style → typed model; external typed renderer | Implemented | `apps/api/src/modules/briefing/render/*`; `apps/external/.../template-renderer/*`; [0037](../0037-external-briefing-page.md) |

## Missing (formalization — required by the rewritten spec)

| Item | Status | Notes |
|---|---|---|
| Unified `TemplateDefinition` registry (surface/context/required/default/allowed blocks, allowed variables/visibility, capabilities, hasSubject, supportsSectionTitles) | Missing | unify the existing catalogs |
| Block-category taxonomy (system/editable/hybrid) per kind/type | Missing | distinct from render-classification `capability` |
| `BlockCapabilities` struct + per-type matrix | Missing | removable/movable/duplicateable/contentEditable/titleEditable/styleEditable/visibilityEditable/actionEditable |
| Required + default blocks per type | Missing | e.g. briefing event header + general information; attendee-email action block |
| **Required-block + capability validation** in `validateTemplateContent` | Missing | currently structural/allow-list/safe-href/size only — no required-block or capability checks |
| Email **`subject`** column + SDL + validation | Missing | no `subject` column on `templates` |
| Hybrid **locked-action** semantics + server-managed action-URL injection | Missing | buttons exist; locked-action + required-presence not modeled |
| **Type-locked-at-creation** (vs current immutable-when-referenced) | Missing (tighten) | enforce on update |
| **Preview-as-attendee** through the production render path | Missing (reintroduce) | render pipeline exists; preview seam not wired for attendee email |

## Future-seam (not required by 0031; depends on Orders / email send)

- `order_page` worksheet rendering + its system blocks; `attendee_email`/`order_email` render-to-email + **send**; `order.*` variables end-to-end; **preview-as-partner-order**. Depend on Orders ([0032](../0032-partner-orders-and-internal-review.md)/[0033](../0033-external-order-portal.md)) and an email send path.

## Security / data-consistency findings

- **SEC-1 (guardrail gap, Medium):** without required-block + capability + locked-action validation, a template can be persisted missing its required system/hybrid blocks or with a user-controlled action where one should be server-managed. Mitigation: implement the validation (spec §"Validation Rules"; [template-blocks.md](../../domains/template-blocks.md)). Briefing rendering already refuses unusable templates (returns unavailable), so the live exposure is bounded.
- **SEC-2 (subject, Low):** email types have no subject field/validation yet; required before any attendee/order email send path ships.
- Confirmed safe (built): `template_media` references validated (kind/event/workspace); `storage_key`/URLs never returned; activity metadata denylist rejects URLs/secrets; workspace/event isolation on the templates module.

## Recommended action plan

1. **Phase 1** — `TemplateDefinition` registry + block categories + `BlockCapabilities` + required/default blocks + required-block/capability validation (`packages/validation`). Closes SEC-1.
2. **Phase 2** — `subject` column + SDL + validation (closes SEC-2); type-immutability tighten; default-block seeding; required-block backfill (guarded).
3. **Phase 3** — shared `renderTemplate` (generalize briefing) + required-block gate + server-managed action-URL injection.
4. **Phase 4–6** — editor capability alignment + subject + PreviewAsDialog; preview-as-attendee; (future-seam) order/email rendering + send.
5. **Phase 7** — tests + cleanup; refresh this record on completion.

## Test coverage

- **Existing (built):** briefing render unit/integration (variables, conditions, model build, resolve), template repo/assignment integration, validation schema tests, email render/worker tests (system emails).
- **Missing (new work):** definition/capability resolution; required-block presence + capability-violation rejection; subject validation; type-immutability on update; render required-block gate + action-URL injection; preview-as-attendee parity; migration (subject + required-block backfill); dashboard capability→affordance mapping.
