# 14. Documentation

> **Superseded framing (2026-06-28).** This task documents the **shipped foundation** and was written under the earlier scope. Current model: the typed block-based template editor — content is a strict **`TemplateDocument`** (Tiptap is editor-only), briefing **rendering** + conditional **evaluation** are built, **preview is reintroduced** (preview-as-attendee via the real render path), blocks have **categories + capabilities** with server-side **required-block** validation, email types have a **subject**, and `order_page`/`order_email` are partner **worksheet/workflow** surfaces (not payments). Authoritative: [spec](../../specs/0031-event-templates-foundation.md) · [plan](../template-editor-implementation-plan.md) · [README](README.md).

Status: **planned**

Layer: **docs**

## Spec Section

0031 §"Documentation" (follow-up).

## Goal

Document the editor contracts, type-specific capabilities, and the deferral boundary so future contributors (and the future rendering spec) have a clear seam.

## Dependencies

- All implementation tasks (final shapes known).

## Scope

- Document the **`TemplateDocument` JSON** contract (node union, `variable` token shape, media `fileId` references, dynamic-block config) and the **`TemplateStyleConfiguration`** schema.
- Document the **four template types** and their **per-type capabilities** (allowed variables, allowed blocks, email-safe constraints).
- Document the **variable catalog** and **block registry** systems (capabilities `static | dynamic_placeholder | future`; how allow-lists are shared and presentation is dashboard-local).
- Document the **dashboard-local editor architecture** (no shared editor package; config-driven core; injected dependencies; strict adapter boundary) and the **minimal Tiptap extension policy**.
- Document **media `fileId` handling** (references only; URLs derived only at future render time).
- Document the **rendering deferral + future renderer seam** (render preview is removed from the product, not deferred), including email rendering (CID/inline/signed URLs, MIME-safe output) as future work.

## Non-scope

- Authoring the future rendering spec (only describe the seam).

## Implementation Notes

- Prefer updating `docs/domains/templates.md` + the promoted `0031` spec over new files; add a short developer note if a contract reference doc helps.
- Keep terminology aligned with the four-type rename (`order_page`, not `order_portal`).

## Likely Files / Modules

- `docs/domains/templates.md`; `docs/specs/0031-event-templates-foundation.md`
- optional: `docs/dev/` note on the `TemplateDocument` contract

## Acceptance Criteria

- [ ] Contract, capabilities, registries, locality, Tiptap policy, media handling, and deferral seam all documented.
- [ ] Terminology consistent with the four types; `pnpm ai:check` passes.

## Test Expectations

- [ ] `runsheet-docs-consistency` review passes (no naming/reference drift).
