# Validation: 0031 - Event Templates Foundation

Source spec: `./docs/specs/0031-event-templates-foundation.md` (declared status: **draft**)
Task dir: **none** (validated spec ↔ code directly; no tasks invented)

## Status

- Implementation status: **Missing** (entire feature unbuilt)
- Confidence: **High**
- Risk level: **Low** (no code exists → no live exposure; it is unstarted future work, not a regression)

Verification: searched schema/enums/repositories/modules/SDL/validation/permissions/activity + ran a repo-wide grep — **no event-templates code or tests exist**. 25 of 27 acceptance criteria are **Missing**; the 2 "Implemented" rows are absence-confirmations (the `reusableTemplates` plan flag correctly does *not* gate event templates because there is no event-template code; there is no `event.templates.view` key). The dashboard `templates/index.tsx` is an `EventSectionPlaceholder` stub.

This is a **draft spec with no task directory** — i.e. planned-but-unstarted work, not a defect in a shipped feature. All named dependencies already exist (0004 files infra, the events domain, and the `guestlists.briefing_template_id` slot 0026 deliberately left for this spec), so nothing blocks building it. Per the owner directive ("if the spec requires it, do it; don't exclude for MVP"), the disposition is **build the feature** (and resolve the spec's 4 open questions + promote it from draft), not defer it.

## Scope reviewed (confirming absence)

`packages/database/src/schema/` (no `templates.ts`; `guestlists.ts:40-41` confirms the FK is still absent), `enums/files.ts` (no `template_media`), `repositories/` (no `templates.repo.ts`); `apps/api/src/modules/` (no `templates` module); `apps/api/schema/` (no `template.schema.graphql`; `guestlist.schema.graphql:33` `briefingTemplateId` is output-only), `core/activity/{types,metadata}.ts` (no template activity types; denylist exists), `core/permissions/permissions.constants.ts` (no `event.templates.manage`); `packages/validation/` (no `createTemplateInputSchema`/`updateTemplateInputSchema`; `operational-event-permissions.ts` lacks the key); `apps/api/src/modules/guestlists/` (mapper read-projects `briefingTemplateId`; no write path); dashboard `templates/index.tsx` (placeholder), `modules/` (no templates module); `packages/billing/plan-catalog.ts` (`reusableTemplates` flag, not used to gate event templates); test search (zero event-template tests).

## Spec/task implementation matrix

25 **Missing**, 2 **Implemented** (absence-confirmations). Representative:

| Item | Status | Evidence |
|---|---|---|
| `templates` table (type/name/description/content/style_configuration/status/soft-delete) | Missing | no `schema/templates.ts` |
| `template_type` (briefing_page/order_portal/order_email) + `template_status` enums | Missing | grep returns zero |
| `templates.repo.ts` (`listByEventIds`, `findReferencingGuestlists`) | Missing | no repo file |
| `template_media` added to `files_kind` enum + file_id convention | Missing | `enums/files.ts` = workspace_logo/event_image/user_avatar only |
| `guestlists.briefing_template_id` FK + validated write input | Missing | `guestlists.ts:40-41` "output-only, intentionally no FK"; absent from Create/UpdateGuestlistInput + mutations |
| `event.templates.manage` permission + seeded roles | Missing | not in `permissions.constants.ts` / `OPERATIONAL_EVENT_PERMISSION_KEYS` |
| `template.created/updated/archived/restored/media_added/media_removed` activity types | Missing | `activity/types.ts` has none |
| `template.schema.graphql` (type/enums/filter/inputs + `template` query + `event.templates` field + 4 mutations) | Missing | no SDL |
| `createTemplateInputSchema`/`updateTemplateInputSchema` (Tiptap doc validator) | Missing | grep zero |
| `apps/api/src/modules/templates/` (mutations/resolvers/mapper/fields/activity/DataLoader) | Missing | no module |
| Dashboard inline master-detail templates editor + guestlist briefing selector | Missing | `templates/index.tsx` is `EventSectionPlaceholder` |
| Backend + dashboard tests | Missing | zero |
| `reusableTemplates` flag NOT gating event templates | Implemented | `plan-catalog.ts:37,93` defines it; nothing gates by it |
| No `event.templates.view` key (reads use `event.view`) | Implemented | no such key; spec OQ confirms reads gate on `event.view` |

## Implementation vs spec differences

DIFF-1…DIFF-9 are all the same shape: **spec requires X; code has nothing.** Per the owner directive these are build-gaps (must-fix), not acceptable MVP cuts — and none are blocked by an absent dependency (0004 files, events domain, and the 0026 FK slot all exist). Notable:
- **DIFF-3 — `guestlists.briefing_template_id` is a dangling forward-seam.** The column + read-only GraphQL field exist (0026 deliberately deferred the write path "to the Templates spec") but have no FK and no write path, so they are inert today. 0031 must close the FK (`onDelete: set null`) and add the validated write input (same-event / `briefing_page` / active / non-deleted; explicit null clears).
- **DIFF-10 (unclear) — spec is draft with 4 unresolved Open Questions and no Approval Record.** Resolve + promote before/while building.

## Code quality findings

### Critical / High / Medium — none (no code).

### Low
- **CQ-1 (dead-code) — `guestlists.briefing_template_id` column + `briefingTemplateId` GraphQL output field are populated nowhere** (no write path), making the read projection inert until 0031 ships. Closed by DIFF-3 when the feature is built. No standalone action.

## Test coverage findings

- **Existing:** none.
- **Missing:** everything the spec's Test Plan lists — backend unit (Tiptap structural validator, file_id diff helper, type-immutability predicate, name normalization), integration (CRUD / uniqueness `unique(event_id,type,lower(name))` / workspace+event isolation / type-compat / type-immutability / FK behavior / `template_media` file_id validation / permissions / activity), and dashboard logic tests.
- **Recommended:** add full coverage alongside implementation.

## Dead code and duplication

- The `guestlists.briefing_template_id` column + `briefingTemplateId` output field are an inert forward-seam (CQ-1) — expected, becomes live when 0031 ships.

## Readability, comments, and JSDoc

- N/A (no code). The `guestlists.ts:40-41` comment correctly documents the deferred FK.

## Security, permissions, and data consistency

Both **Low / gap-by-absence** (nothing exposed today; these are requirements for when it's built):
- **SEC-1 (authorization):** `event.templates.manage` is entirely unimplemented — no template authorization boundary exists yet (no template read/write path to leave unprotected). When built, writes must gate on `event.templates.manage`, reads on `event.view`.
- **SEC-2 (workspace-isolation):** no `template_media` file_id validation exists; when implemented, omitting it would allow cross-event/cross-workspace file references embedded in Tiptap content. Validate `kind=template_media` + same `workspace_id`+`event_id` + `user_id` null at mutation time, and never return `storage_key` to clients.

## Recommended action plan

1. **Must fix before production:** N/A in the regression sense (the feature is simply unbuilt). **To ship 0031, build the full vertical slice** (the spec direction; nothing blocks it):
   - Data layer (DIFF-1): `templates` table + `template_type`/`template_status` enums + `templates.repo.ts` (`listByEventIds`, `findReferencingGuestlists`) + migration; re-export from schema/enums index.
   - Files (DIFF-2): add `template_media` to `files_kind` + all touchpoints (scope check, SDL `FileKind`, validation, mapper, storage-key/URL hiding, `event.templates.manage` upload branch).
   - Guestlist FK + write path (DIFF-3): close `briefing_template_id` FK (`onDelete: set null`) + validated write input.
   - Permissions (DIFF-4): `event.templates.manage` in catalog + `OPERATIONAL_EVENT_PERMISSION_KEYS` + seeded roles (Owner/Admin/Event Manager) + dashboard allowlist.
   - API/SDL/validation (DIFF-6/7): `template.schema.graphql` (content/styleConfiguration on JSON; `archived_at`/`deleted_at` not exposed) + Zod create/update schemas (patch-style; Tiptap structural validator; loose style) + codegen; `apps/api/src/modules/templates/` with `requireAuth → ownership chain → requireEventPermission (writes)/event.view (reads) → assertEventEditable → parseInput → mutate + recordActivity` in one tx; validate `template_media` file_id references (SEC-2); enforce type-immutability via `findReferencingGuestlists`.
   - Activity (DIFF-5): `template.*` types + domain wrappers (file_ids only; verify denylist).
   - Tests (DIFF-9): full backend + dashboard coverage.
2. **Should fix soon:** dashboard inline master-detail templates surface (non-rendering Tiptap editor, media insert, dirty-tracking discard dialog, permission-aware affordances) + guestlist briefing-template selector; replace the placeholder route. Assert `storage_key` never returned for `template_media`.
3. **Nice to have:** generate a task directory (or note spec-direct build) so the work is tracked.
4. **Spec/documentation updates:** resolve the 4 Open Questions (preview deferral, variable-validation deferral, `event.templates.view` decision, `reusableTemplates` scope) and add an Approval Record to promote 0031 out of draft.

## Open questions for Gijs

> **All open questions resolved 2026-06-17.** Decisions are recorded in [the overall summary](0000-overall-validation-summary.md#resolved-decisions-2026-06-17-owner) (§Resolved decisions); the questions below are retained as the record of what was decided.


1. **Process:** Should 0031 be scheduled/built now (all named dependencies exist), or remain a future spec? (Per your "don't exclude for MVP" directive, the default is to build it; confirming priority.)
2. **Preview / variable validation:** `docs/domains/templates.md` lists template preview + variable validation as MVP, but the spec defers them to rendering specs. Confirm they stay out of scope for 0031.
3. **`event.templates.view`:** reads currently would gate on `event.view`; should a dedicated `event.templates.view` key exist so custom event roles can grant template *reading* without full `event.view` (e.g. for an Event Guestlist Manager selecting a briefing template)?
4. **`reusableTemplates` flag:** confirm it stays reserved for a future workspace template library and is correctly NOT used to gate event-template creation (current code matches that intent).
