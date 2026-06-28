# 08. Guestlist briefing-template integration

> **Superseded framing (2026-06-28).** This task documents the **shipped foundation** and was written under the earlier scope. Current model: the typed block-based template editor — content is a strict **`TemplateDocument`** (Tiptap is editor-only), briefing **rendering** + conditional **evaluation** are built, **preview is reintroduced** (preview-as-attendee via the real render path), blocks have **categories + capabilities** with server-side **required-block** validation, email types have a **subject**, and `order_page`/`order_email` are partner **worksheet/workflow** surfaces (not payments). Authoritative: [spec](../../specs/0031-event-templates-foundation.md) · [plan](../template-editor-implementation-plan.md) · [README](README.md).

Status: **planned**

Layer: **backend + frontend**

## Spec Section

0031 §"API or Handler Changes" (guestlist write path) / §"Validation Rules" (briefing selection).

## Goal

Close the `guestlists.briefing_template_id` write path: accept and validate `briefingTemplateId` on guestlist create/update, expose a selector query, and add the dashboard briefing-template selector. Only `briefing_page` templates participate.

## Dependencies

- 05 (templates queryable). 04 (FK `restrict`).

## Scope

- **Backend:** extend `CreateGuestlistInput`/`UpdateGuestlistInput` SDL + Zod with `briefingTemplateId: ID` (nullable; explicit null clears). Validate in the guestlist create/update resolvers: referenced template must be **same-event, `type = briefing_page`, `status = active`, non-deleted**, else `INVALID_INPUT`. Selecting a briefing template is a **guestlist write** gated on existing `guestlist.create`/`guestlist.update` (not `event.templates.manage`).
- **Selector query:** active same-event `briefing_page` templates for the selector (reuse `Event.templates(filter)` with `{ type: BRIEFING_PAGE, status: ACTIVE }`, or a thin dedicated field if cleaner).
- **Frontend:** add the briefing-template selector to the guestlist detail editor (a `Select`/`Combobox` of active briefing templates writing `briefingTemplateId`); clear option; permission-aware.

## Non-scope

- `order_page` / `attendee_email` / `order_email` consumption (forward seams — no consumers exist yet).
- Rendering the briefing page.

## Implementation Notes

- The FK only enforces existence; type/status/event/non-deleted are resolver validation (a plain FK can't express them).
- FK `onDelete: restrict` means deleting a referenced template is blocked at the DB; the templates delete preflight (05) surfaces the friendly error first.

## Likely Files / Modules

- `apps/api/schema/guestlist.schema.graphql`; `packages/validation/src/guestlists/core.ts`
- `apps/api/src/modules/guestlists/mutations/{create,update}-guestlist.ts`
- `apps/dashboard/src/modules/guestlists/...` (selector) + `graphql/` document

## Acceptance Criteria

- [ ] Can set and clear a guestlist's briefing template.
- [ ] Only active, same-event, `briefing_page`, non-deleted templates are selectable/accepted; wrong type/status/event rejected.
- [ ] Deleting a template referenced by a guestlist is blocked (FK `restrict` + preflight).

## Test Expectations

- [ ] Integration: set/clear; wrong-type/wrong-event/archived/deleted rejected; FK `restrict` blocks delete of a linked template; FK keeps guestlist row valid when the template is archived.
- [ ] Frontend: selector lists only active briefing templates; clear works; hidden/disabled without permission.
