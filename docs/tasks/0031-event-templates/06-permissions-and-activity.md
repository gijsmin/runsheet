# 06. Permissions and activity

> **Superseded framing (2026-06-28).** This task documents the **shipped foundation** and was written under the earlier scope. Current model: the typed block-based template editor — content is a strict **`TemplateDocument`** (Tiptap is editor-only), briefing **rendering** + conditional **evaluation** are built, **preview is reintroduced** (preview-as-attendee via the real render path), blocks have **categories + capabilities** with server-side **required-block** validation, email types have a **subject**, and `order_page`/`order_email` are partner **worksheet/workflow** surfaces (not payments). Authoritative: [spec](../../specs/0031-event-templates-foundation.md) · [plan](../template-editor-implementation-plan.md) · [README](README.md).

Status: **planned**

Layer: **backend**

## Spec Section

0031 §"Permissions" / §"Activity Log".

## Goal

Introduce the `event.templates.manage` permission (writes) with reads on `event.view`, seed it to the right roles, and activate the `template.*` activity types — never logging raw content, URLs, or storage keys.

## Dependencies

- 05 (mutations call `requireEventPermission` / `recordActivity`). May land together with 05.

## Scope

- **Permission key** `event.templates.manage`:
  - Add to `apps/api/src/core/permissions/permissions.constants.ts` (events category) and to `OPERATIONAL_EVENT_PERMISSION_KEYS` in `@runsheet/validation`.
  - Seed in `roles.constants.ts`: Workspace Owner / Admin (via catalog) and **Event Manager only**. **Not** Guestlist Manager / Viewer / Check-in (they keep `event.view`). Must be a separate explicit grant, never folded into the guestlist permission bundle.
  - Add to the dashboard role-permission editor allowlist.
  - Reads (`Event.templates`, `template`) require existing `event.view`; no `event.templates.view` key.
- **Activity types** (`apps/api/src/core/activity/types.ts`): `template.created`, `template.updated`, `template.archived`, `template.restored`, `template.media_added`, `template.media_removed`. Domain wrappers in `apps/api/src/modules/templates/activity.ts`. (`template.deleted`/`previewed`/`duplicated` remain future.)
- **Metadata rules:** bounded fields (`type`, `status`) as `{ field: { from, to } }`; free-text `name`/`description` and `content`/`styleConfiguration` as `{ field: { changed: true } }` — never raw. `media_added`/`media_removed`: `{ added:[fileIds] }` / `{ removed:[fileIds] }` — file_ids only.

## Non-scope

- Media file-id validation itself (07) — this task only defines/records the media activity types.

## Implementation Notes

- Verify the `core/activity/metadata.ts` denylist (`/url$/i`, `/storage[_-]?key/i`, …) still passes with file_id-only metadata; add a focused test.
- Record activity inside the mutation transaction (05).

## Likely Files / Modules

- `apps/api/src/core/permissions/permissions.constants.ts`, `roles.constants.ts`
- `packages/validation/src/operational-event-permissions.ts`
- `apps/api/src/core/activity/types.ts`; `apps/api/src/modules/templates/activity.ts`
- dashboard role-editor permission allowlist

## Acceptance Criteria

- [ ] Writes require `event.templates.manage`; reads require `event.view`.
- [ ] Owner/Admin/Event-Manager have the key; Guestlist Manager/Viewer/Check-in do not.
- [ ] `template.*` activity recorded; raw content/URLs/storage keys never logged.

## Test Expectations

- [ ] Integration: writes rejected without the key; reads rejected without `event.view`; role seeding correct.
- [ ] Integration: activity rows carry file_ids only; denylist rejects any URL/storage_key metadata.
