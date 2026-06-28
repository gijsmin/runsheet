# 01. Spec rewrite and scope freeze

> **Superseded framing (2026-06-28).** This task documents the **shipped foundation** and was written under the earlier scope. Current model: the typed block-based template editor — content is a strict **`TemplateDocument`** (Tiptap is editor-only), briefing **rendering** + conditional **evaluation** are built, **preview is reintroduced** (preview-as-attendee via the real render path), blocks have **categories + capabilities** with server-side **required-block** validation, email types have a **subject**, and `order_page`/`order_email` are partner **worksheet/workflow** surfaces (not payments). Authoritative: [spec](../../specs/0031-event-templates-foundation.md) · [plan](../template-editor-implementation-plan.md) · [README](README.md).

Status: **planned**

Layer: **docs**

## Spec Section

Whole spec — [`docs/specs/0031-event-templates-foundation.md`](../../specs/0031-event-templates-foundation.md) (currently draft/deferred).

## Goal

Rewrite and promote 0031 from a deferred, foundation-only draft into an approved spec covering the **foundation data model + a dashboard-local structured editor, with no runtime rendering**. Freeze the four-type enum, remove `purpose`/subtype concepts, add the screenshot scope matrix, record the greenfield audit baseline, and document all explicit deferrals. This task is the gate for everything else.

## Dependencies

- None. (Engaged via `runsheet-orchestrator`; reviewed by `runsheet-docs-consistency` + `runsheet-qa-review`.)

## Scope

- Update **Status** from `deferred` to `approved`; add an **Approval Record** (owner Gijs, 2026-06-22).
- **Finalize the type enum** verbatim: `briefing_page | order_page | attendee_email | order_email`. State explicitly that no other types, no `purpose`/`subtype`/`category`/alias exist.
- Update **Goals / Non-Goals**: move into scope — structured Tiptap content, type-scoped variable authoring, type-scoped blocks (static + dynamic placeholder), product-facing simple style configuration, block-level duplicate/delete. Keep out of scope — runtime rendering, preview, variable/dynamic-block resolution, email send/render, `renderTemplatePreview`, `template.previewed`, template-level duplication, advanced styling, a shared editor package.
- **Replace the type-immutability "lock" language** with the integrity model: type change blocked while referenced; **delete blocked while referenced (FK `onDelete: restrict`)**; **archive allowed while referenced**; "Referenced by N" is informational only (no locked-editor state).
- Document the **dashboard-local editor** decision (no `@runsheet/editor`/`packages/editor`; editor under `apps/dashboard/src/modules/templates/editor/`) and the **minimal Tiptap extension policy**.
- Add a **Design References** section to the spec listing **all design screenshot paths** under `docs/designs/templates/` (verbatim file paths), near the Product/Domain Docs Consulted sections, plus the **screenshot scope matrix** with categories in scope / partial / replaced / removed (and `components.png` as reference only).
- Record the **greenfield audit baseline** (link the validation record; 25/27 Missing) and the entity-readiness table (real vs forward-seam scopes).
- Align terminology in adjacent **draft** docs: rename `order_portal` → `order_page` in `docs/domains/templates.md`, `docs/domains/orders.md`, and drafts `0032`/`0033`; note `attendee_email`/`order_email` as new/renamed types owned by future consuming specs. Record that all four types are creatable in v1 as stored editor templates; only `briefing_page` has a live consumer (guestlist selection).

## Non-scope

- Any code, schema, or migration.
- The future rendering/preview spec itself (only name it as the seam owner).

## Implementation Notes

- Follow `docs/ai/SPEC_TEMPLATE.md`; respect the source-of-truth hierarchy (`docs/ai/ENTRYPOINTS.md`): domain docs > product docs; code is truth for shipped behavior.
- Keep the spec the single canonical scope; the master plan can link to it once promoted.
- Record: all four types are creatable in v1 as stored editor templates; only `briefing_page` has a live consumer (`guestlists.briefingTemplateId`). `order_page`/`attendee_email`/`order_email` are authorable but not selectable by any runtime flow until their consuming specs ship.

## Likely Files / Modules

- `docs/specs/0031-event-templates-foundation.md` (rewrite)
- `docs/specs/validation/0031-event-templates-foundation.validation.md` (baseline note)
- `docs/domains/templates.md`, `docs/domains/orders.md`, `docs/specs/0032-*.md`, `docs/specs/0033-*.md` (terminology rename)

## Acceptance Criteria

- [ ] Spec status is `approved` with an Approval Record.
- [ ] Exactly the four types are documented; no `purpose`/subtype.
- [ ] Rendering/variable-resolution/email-render explicitly deferred to a named future spec; render preview removed from the product (not deferred).
- [ ] Integrity model (delete blocked, archive allowed, type-change blocked, no lock) documented.
- [ ] Dashboard-local editor + minimal-Tiptap policy documented.
- [ ] Spec **Design References** section lists every PNG in `docs/designs/templates/` (every path present) with the scope matrix; greenfield baseline + entity-readiness table included.
- [ ] `pnpm ai:check` and docs-consistency review pass.

## Test Expectations

- [ ] `runsheet-docs-consistency` review: no naming/numbering conflicts; rename propagated.
- [ ] `runsheet-qa-review`: scope testable, deferrals unambiguous, no contradictory acceptance criteria.
