# 07. Template media and files

> **Superseded framing (2026-06-28).** This task documents the **shipped foundation** and was written under the earlier scope. Current model: the typed block-based template editor — content is a strict **`TemplateDocument`** (Tiptap is editor-only), briefing **rendering** + conditional **evaluation** are built, **preview is reintroduced** (preview-as-attendee via the real render path), blocks have **categories + capabilities** with server-side **required-block** validation, email types have a **subject**, and `order_page`/`order_email` are partner **worksheet/workflow** surfaces (not payments). Authoritative: [spec](../../specs/0031-event-templates-foundation.md) · [plan](../template-editor-implementation-plan.md) · [README](README.md).

Status: **planned**

Layer: **backend**

## Spec Section

0031 §"File Handling".

## Goal

Add the `template_media` file kind and validate every media reference embedded in template content by `file_id` only — reusing the existing upload flow, never returning storage keys or URLs.

## Dependencies

- 05 (mutations where content media is validated/diffed).

## Scope

- Add `template_media` to the `files_kind` enum (`packages/database/src/enums/files.ts`) and the `files_kind_scope_check` constraint (`packages/database/src/schema/files.ts`): event-scoped — `workspace_id` + `event_id` set, `user_id` null.
- Update all file-kind touchpoints: GraphQL `FileKind` enum, file validation, mapper projection, storage-key/URL hiding, and the upload-permission branch (event-scoped `template_media` upload requires `event.templates.manage`).
- In `create/updateTemplate` (05): `extractTemplateMediaFileIds(content)` then validate each id via the existing `loadLinkableFile` (`apps/api/src/modules/files/helpers/linking.ts`) with `{ kind:"template_media", workspaceId, eventId, userId:null }`; reject cross-event/cross-workspace/wrong-kind/user-scoped refs. Diff via `diffTemplateMedia` → `template.media_added`/`media_removed`.

## Non-scope

- New upload pipeline (reuse `createFileUpload`/`completeFileUpload`).
- URL resolution / rendering (future spec). No `*_file_id` FK column — linkage lives in content JSON.

## Implementation Notes

- The enum `ADD VALUE` + CHECK-constraint amendment may be two statements; review the generated SQL (write-fenced — user authors the body). Mirror the existing `event_image` branch for `template_media`.
- Confirm/extend the `loadLinkableFile` "cannot link another user's file" clause for `template_media` (media uploaded by user A, embedded by user B, same event, both with `event.templates.manage`) — scope checks still enforce same event/workspace/kind/`user_id` null.
- `storage_key` is never projected through `Template.content`.

## Likely Files / Modules

- `packages/database/src/enums/files.ts`, `packages/database/src/schema/files.ts`
- `apps/api/schema/file.schema.graphql`, files validation/mapper, upload-permission branch
- `apps/api/src/modules/files/helpers/linking.ts` (reuse; possible clause extension)
- `apps/api/src/modules/templates/helpers/media.ts` (validate/diff call sites)

## Acceptance Criteria

- [ ] `template_media` kind exists, event-scoped, `user_id` null; uploads gated on `event.templates.manage`.
- [ ] Wrong-kind / cross-event / cross-workspace / user-scoped media references rejected on create/update.
- [ ] `storage_key` and URLs never returned through template content; media activity logs file_ids only.

## Test Expectations

- [ ] Integration: validation matrix (valid event-scoped media accepted; each invalid case rejected).
- [ ] Integration: `media_added`/`media_removed` reflect the content diff; no URLs/storage keys in responses or activity.
