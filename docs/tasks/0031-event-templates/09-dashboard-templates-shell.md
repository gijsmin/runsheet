# 09. Dashboard templates shell

> **Superseded framing (2026-06-28).** This task documents the **shipped foundation** and was written under the earlier scope. Current model: the typed block-based template editor — content is a strict **`TemplateDocument`** (Tiptap is editor-only), briefing **rendering** + conditional **evaluation** are built, **preview is reintroduced** (preview-as-attendee via the real render path), blocks have **categories + capabilities** with server-side **required-block** validation, email types have a **subject**, and `order_page`/`order_email` are partner **worksheet/workflow** surfaces (not payments). Authoritative: [spec](../../specs/0031-event-templates-foundation.md) · [plan](../template-editor-implementation-plan.md) · [README](README.md).

Status: **planned**

Layer: **frontend**

## Spec Section

0031 §"UI Notes" (route/list/detail shell).

## Design references

- `docs/designs/templates/editor.png`
- `docs/designs/templates/editor.locked-template.png` — **replaced**: render a non-blocking "Referenced by N" indicator, **not** a locked editor.
- `docs/designs/templates/editor.mobile.png`

## Goal

Replace the templates placeholder with a master-detail list + editor route: create/edit/empty/not-found modes, type selection (gated), status, the referenced indicator (no lock), read-only/access-limited states, archive/restore, and the unsaved-changes flow. This shell **composes** data/hooks/mutations and supplies them to the editor core (task 10) — it owns no editor internals.

## Dependencies

- 05 (queries/mutations), 06 (permissions).

## Scope

- Replace `apps/dashboard/src/routes/_app/$workspaceSlug/events/$eventSlug/templates/index.tsx` with the route family `templates/{-$templateId}/{-$tab}.tsx` (reserved `/new`), using `WorkspaceDetailLayout` and a detail-mode union `create | edit | empty | not-found`.
- **List panel:** rows show type / name / status; active/archived filter; loading / empty / filtered-empty / error states (guestlist manual pattern).
- **gql hooks:** `apps/dashboard/src/modules/templates/api/` (list/get/create/update/archive/restore) + documents under `apps/dashboard/src/graphql/`.
- **Detail composition:** type selector with the four types — **all creatable** (only `briefing_page` has a live consumer via guestlist selection; `order_page`/`attendee_email`/`order_email` are authorable but not yet selectable by any runtime flow); status; **"Referenced by N guestlists" indicator (non-blocking, no locked editor)**; metadata (name/description) form.
- **States:** read-only editor when `event.view` without `event.templates.manage`; archived event ⇒ read-only; access-limited (not empty) without `event.view`.
- **Archive/restore** actions with focus-trapped confirmation; surface the integrity-block reason when delete/type-change is rejected.
- **Unsaved-changes flow:** reuse `apps/dashboard/src/lib/deferred-dirty-action.ts` + the unsaved-changes dialog for select/create/close/archive navigation.

## Non-scope

- The Tiptap editor itself (task 10); properties/styling (task 11); mobile sheets (task 12).

## Implementation Notes

- Mirror the partners/items master-detail route + `WorkspaceDetailLayout` pattern. Heed the optional-param routing gotcha (make the shared scope segment required) and route-surface rules.
- The shell passes `uploadHandler` (`use-file-upload.ts`), `onChange`→dirty state, and the save mutation to the editor core — the core stays domain-agnostic.

## Likely Files / Modules

- `apps/dashboard/src/routes/_app/$workspaceSlug/events/$eventSlug/templates/{-$templateId}/{-$tab}.tsx`
- `apps/dashboard/src/modules/templates/components/{templates-list-page,template-list-panel,template-detail}.tsx`
- `apps/dashboard/src/modules/templates/api/*`; `apps/dashboard/src/graphql/{queries,mutations}/*`

## Acceptance Criteria

- [ ] Routes + create/edit/empty/not-found modes work; list states render.
- [ ] Type selector shows four types, all creatable; create/edit works for each (only `briefing_page` is consumed elsewhere via guestlist selection).
- [ ] Referenced indicator shown; **no full locked-editor state**.
- [ ] Read-only/access-limited states correct; archive/restore with confirmation; unsaved-changes guard works.
- [ ] UI validated against `docs/designs/templates/editor.png` and `editor.mobile.png`; `editor.locked-template.png` intentionally diverges (referenced indicator, no lock).

## Test Expectations

- [ ] Logic tests: list filter, detail-mode union, gated type options.
- [ ] Play/manual: permission-aware affordances; archive/restore; unsaved-changes dialog.
