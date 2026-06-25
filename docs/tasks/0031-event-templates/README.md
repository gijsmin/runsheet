# 0031 Event Templates — Tasks

Status: **planned** — greenfield build; scope frozen 2026-06-22.

## Spec

[`docs/specs/0031-event-templates-foundation.md`](../../specs/0031-event-templates-foundation.md) — Status: **draft (deferred)**. Task **01** rewrites/promotes it to cover foundation + a dashboard-local structured editor (no rendering). Until 01 lands, the canonical scope is the master plan: [`docs/tasks/template-editor-implementation-plan.md`](../template-editor-implementation-plan.md).

> **Implementation gate:** Tasks 02+ may only begin once task 01 promotes the spec out of draft and an Approval Record is added. The task-planner does not plan from an unstable spec.

## Approval Record

- Plan approved: 2026-06-22 (owner: Gijs).
- Canonical spec path: `docs/specs/0031-event-templates-foundation.md` (to be promoted in task 01).
- Master plan: `docs/tasks/template-editor-implementation-plan.md`.
- Decisions frozen: four-type enum (`briefing_page | order_page | attendee_email | order_email`); no `purpose`/subtype; rendering deferred and render preview removed; dashboard-local editor (no shared editor package); minimal Tiptap; config-driven core; integrity-not-locking (archive allowed / delete blocked while referenced).

## Overview

Greenfield. Spec 0031 introduces:

- `template_type` (`briefing_page`/`order_page`/`attendee_email`/`order_email`) + `template_status` (`active`/`archived`) enums.
- A `templates` table (event-scoped, `content` + `style_configuration` JSON, soft-delete) + `templates.repo.ts`.
- `template_media` value on the `files_kind` enum + file-id-only media references.
- `guestlists.briefing_template_id` FK (`onDelete: restrict`) + validated write path.
- `event.templates.manage` permission; `template.*` activity types.
- Shared Zod contracts in `@runsheet/validation` (`TemplateDocument`, `TemplateStyleConfiguration`, type-scoped variable catalog + block registry allow-lists, validators, media helpers).
- A dashboard-local, config-driven Tiptap editor under `apps/dashboard/src/modules/templates/editor/`.
- Guestlist briefing-template selector.

**Non-goals:** runtime rendering, render preview, variable resolution, condition evaluation, dynamic-block execution, email send/render, `renderTemplatePreview`, `template.previewed`, template-level duplication, advanced styling, a shared editor package, any template type beyond the four, `purpose`/subtype.

## Design References

Design source: `docs/designs/templates/`. **Each frontend task must validate its UI against the relevant screenshots** (cited per task), matching them or intentionally diverging only where this plan says so (simplified styling, referenced indicator instead of a lock, removed render preview).

- `docs/designs/templates/components.png`
- `docs/designs/templates/editor.png`
- `docs/designs/templates/editor.locked-template.png`
- `docs/designs/templates/conditional-dialog.png`
- `docs/designs/templates/conditional-dialog.empty-incomplete.png`
- `docs/designs/templates/conditional-dialog.mobile.png`
- `docs/designs/templates/editor.preview-mode.png`
- `docs/designs/templates/editor.properties.png`
- `docs/designs/templates/editor.scoped-blocks.png`
- `docs/designs/templates/editor.variable-picker.png`
- `docs/designs/templates/editor.selected-block.png`
- `docs/designs/templates/editor.mobile.png`
- `docs/designs/templates/editor.preview.mobile.png`
- `docs/designs/templates/editor.insert-block.mobile.png`
- `docs/designs/templates/editor.properties.mobile.png`
- `docs/designs/templates/editor.selected-block.mobile.png`

Per-screenshot scope: master plan §6 ([`template-editor-implementation-plan.md`](../template-editor-implementation-plan.md)). Task references — **09:** `editor.png`, `editor.locked-template.png`, `editor.mobile.png`; **10:** `editor.png`, `editor.scoped-blocks.png`, `editor.variable-picker.png`, `editor.selected-block.png`, `conditional-dialog.png`, `conditional-dialog.empty-incomplete.png`, `conditional-dialog.mobile.png`; **11:** `editor.properties.png`, `editor.selected-block.png`; **12:** `editor.mobile.png`, `editor.insert-block.mobile.png`, `editor.properties.mobile.png`, `editor.selected-block.mobile.png`; **13:** manual QA over all PNGs.

## Task Order

| # | Task file | Layer | Purpose | Dependencies |
|---|---|---|---|---|
| 01 | [spec-rewrite-and-scope-freeze](01-spec-rewrite-and-scope-freeze.md) | docs | Promote/rewrite 0031; freeze scope | — |
| 02 | [shared-validation-contracts](02-shared-validation-contracts.md) | shared | Zod `TemplateDocument`/style/media helpers | 01 |
| 03 | [template-types-variable-catalog-block-registry](03-template-types-variable-catalog-block-registry.md) | shared + frontend | Type-scoped catalog + registry | 02 |
| 04 | [backend-schema-enums-repositories](04-backend-schema-enums-repositories.md) | backend | Enums, table, repo, FK | 03 |
| 05 | [graphql-module-crud-validation](05-graphql-module-crud-validation.md) | backend | SDL, module, CRUD, integrity | 04 |
| 06 | [permissions-and-activity](06-permissions-and-activity.md) | backend | `event.templates.manage`, activity | 05 |
| 07 | [template-media-and-files](07-template-media-and-files.md) | backend | `template_media` kind + validation | 05 |
| 08 | [guestlist-integration](08-guestlist-integration.md) | backend + frontend | `briefingTemplateId` write path + selector | 05 |
| 09 | [dashboard-templates-shell](09-dashboard-templates-shell.md) | frontend | List + editor route, modes, states | 05, 06 |
| 10 | [dashboard-local-editor-core](10-dashboard-local-editor-core.md) | frontend | Tiptap editor core + adapters | 02, 03, 09 |
| 11 | [properties-and-styling](11-properties-and-styling.md) | frontend + design-system | Properties panel, simple styles | 10 |
| 12 | [responsive-mobile](12-responsive-mobile.md) | frontend | Mobile sheets + behavior | 10, 11 |
| 13 | [testing-and-qa](13-testing-and-qa.md) | shared + backend + frontend | Unit + integration + QA | all |
| 14 | [documentation](14-documentation.md) | docs | Contracts + capabilities + deferrals | all |

## Dependency Graph

```
01 ─► 02 ─► 03 ─► 04 ─► 05 ─┬─► 06 ─┐
                            ├─► 07 ─┤
                            └─► 08 ─┤
                                    ▼
                   02,03 ─────► 09 ─► 10 ─► 11 ─► 12 ─► 13 ─► 14
```

## Suggested Implementation Sequence

1. **01** Promote the spec; freeze the four-type scope + deferrals.
2. **02** Shared Zod contracts (`TemplateDocument`, style, media helpers).
3. **03** Type-scoped variable catalog + block registry (allow-lists shared; presentation in dashboard).
4. **04** Enums + `templates` table + repo + guestlist FK (`restrict`).
5. **05** SDL + module + CRUD + content/style validation + integrity guards.
6. **06 / 07 / 08** Permissions+activity / `template_media` / guestlist write path (parallelizable after 05).
7. **09** Dashboard list + editor route shell (modes, states, referenced indicator).
8. **10** Dashboard-local Tiptap editor core + strict adapters (minimal extensions, config-driven).
9. **11** Properties panel + simple style controls + save states.
10. **12** Mobile sheets.
11. **13** Tests + QA.
12. **14** Documentation.

Total: 14 tasks. PR cadence: ~10–12 PRs (06/07/08 can land separately; 10–12 may split).

## Cross-Spec Dependencies

- **0004 (Files):** `createFileUpload`/`completeFileUpload` + `loadLinkableFile` reused for `template_media`.
- **0026 (Guestlists):** owns `briefing_template_id`; this work closes the FK + write path.
- **0029 (Attendees):** attendee + custom-field data backs `attendee.*` / `attendee.customField.*` variable scopes.
- **0030 (Partners):** shipped → `partner.*` is a real scope for `order_page`/`order_email`.
- **0032 / 0033 (Orders):** **draft** → `order.*` is a forward-seam; order template-id columns are owned by those specs, not this one.
- **Future rendering spec:** owns variable resolution, dynamic-block execution, `file_id`→URL, email HTML, preview. This work leaves a clean seam.

## Out of Scope

Runtime rendering · preview / `renderTemplatePreview` / `template.previewed` · variable resolution · dynamic-block execution · email send/render pipeline · order-page runtime rendering · template-level duplication · advanced styling (per-block, typography, shadows, table styling, email-client controls, custom CSS, theme inheritance) · a shared editor package (`@runsheet/editor`/`packages/editor`) · any template type beyond the four · `purpose`/subtype/category/alias.

## Risks / sequencing notes

- **Migrations write-fenced.** Task 04's enum-add + functional unique index need `drizzle-kit generate --custom`; the SQL body is authored by the user, not the agent. `db:check` is chain-only (won't catch live drift).
- **`order.*` forward-seam.** Order variables/blocks exist in the registry as `forward_seam`/`future` but cannot be exercised end-to-end until orders ship. All four types are **creatable** in v1; only `briefing_page` has a live consumer (guestlist selection), so `order_page`/`order_email`/`attendee_email` templates are authorable but not selectable by any runtime flow yet.
- **Single source of truth for allow-lists.** The backend validator and the dashboard insert menu/picker must consume the same shared per-type allow-lists (task 03); drift would let out-of-type content persist.
- **Node 24 `check:gql` crash** — run `tsc`/`vitest` directly for dashboard checks.

## Final validation commands

```bash
pnpm codegen && pnpm typecheck
pnpm test
TEST_DATABASE_URL=postgres://...:55432/... pnpm test:integration
pnpm verify
pnpm ai:check   # agent/spec/task consistency
```

## Completion Checklist

- [ ] Spec 0031 promoted out of draft with Approval Record (01).
- [ ] Shared Zod contracts + type-scoped catalog/registry landed and consumed by backend + frontend (02, 03).
- [ ] Enums, `templates` table, repo, guestlist FK `restrict` (04).
- [ ] SDL + module + CRUD + content/style validation + integrity guards; no render/preview query (05).
- [ ] `event.templates.manage` + roles; `template.*` activity (no URLs/storage keys) (06).
- [ ] `template_media` kind + validation; `storage_key`/URLs never returned (07).
- [ ] Guestlist `briefingTemplateId` write path + selector; FK `restrict` blocks deleting a linked template (08).
- [ ] Dashboard list + editor route, modes, referenced indicator, no locked state (09).
- [ ] Dashboard-local Tiptap editor: minimal extensions, strict adapters, config-driven, saves validated (10).
- [ ] Simple style config + properties panel + save states (11).
- [ ] Mobile sheets share one editor state (12).
- [ ] Tests green; screenshot QA done (13).
- [ ] Docs cover contract, capabilities, deferrals (14).
- [ ] Every design PNG in `docs/designs/templates/` is referenced at least once; frontend tasks 09–12 list the exact screenshots they match or intentionally diverge from; task 13 includes a manual QA checklist for all PNGs.

## Definition of Done

- [ ] `pnpm verify` green; integration suite green with `TEST_DATABASE_URL`.
- [ ] No `@runsheet/editor`/`packages/editor`; no unused Tiptap extensions; editor core free of GraphQL/route/mutation imports.
- [ ] No resolved values, file URLs, or rendered HTML persisted in `content`.
- [ ] Exactly the four template types; no `purpose`/subtype.
