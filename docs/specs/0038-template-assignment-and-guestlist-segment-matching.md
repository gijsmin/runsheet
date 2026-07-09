# 0038 — Template Assignment, Guestlists, and Segments

## Status
draft. **Implemented in sub-scopes 0038A → 0038B → 0038C** (one spec; staged build). This spec **deliberately supersedes** the current domain-doc model where a guestlist selects its briefing template only via `briefing_template_id` (`docs/domains/briefing-pages.md`, `templates.md`, `guestlists.md`) and the verbatim statement *"There is no event-level default briefing template in MVP"* (`docs/domains/guestlists.md`); those domain-doc updates are required work, applied **with 0038A** (see Migration §). `## Approval Record` added on approval.

## Context
Templates are matched to viewers only by `guestlists.briefing_template_id`. The product needs **assignment rules** with clear precedence, generic across template types (briefing first), targeting more than a whole guestlist. This spec adds `template_assignments` (the **only** source of truth) + a precedence resolver, **migrates and removes** the legacy `guestlists.briefing_template_id` column (clean refactor — pre-release, no compatibility window), and introduces an optional, **validation-pending** `segment` concept. It **intentionally upgrades** 0037's resolution by replacing the **body** of the `resolveBriefingTemplateForAttendee` seam (its public signature + `ResolveTemplateResult` return shape stay stable; the external endpoint contract, render model, and `apps/external` are unchanged in 0038A) — a planned post-0037 change, not a contradiction.

## Goals
- `template_assignments` mapping `(event, template_type, guestlist?, segment?) → template` (+ a disable/opt-out mechanism for event defaults).
- Precedence resolver: **guestlist+segment → guestlist → event-default → none**, with safe fall-through past archived/deleted/wrong-type templates.
- **Clean** migration of `guestlists.briefing_template_id`: backfill existing values into guestlist-level `briefing_page` assignments, then **remove the column + FK in the same 0038A pass** — no dual-read/dual-write/compat window.
- Optional per-guestlist **segments** (one optional per attendee, DB-enforced) — **gated on product validation**.
- `segment` conditional-content source (authoring + render evaluation via 0037).
- Generic for `attendee_email`/`order_email`/`order_page` later **without** implying per-order/per-partner targets exist yet.

## Non-Goals / Out of Scope
- Runtime consumers other than briefing.
- **Order template selector migration** (decided in order specs; `template_assignments` v1 has **no order/partner target**).
- Multiple segments per attendee; free-text segments; attendee-type/partner-type targets.
- Conditional evaluation engine changes beyond adding `segment` (evaluation ships in 0037's renderer).
- Compatibility scaffolding: dual-read, dual-write, computed compat `Guestlist.briefingTemplateId`, `FEATURE_LEGACY_FALLBACK`, divergence report, or app-level rollback to the legacy column (this is a pre-release clean refactor — the column is removed in 0038A).

## Sub-scopes (staged implementation)
- **0038A — Assignment model, no segments (build first).** `template_assignments` (+ event-default + opt-out); backfill + **remove** `guestlists.briefing_template_id` (column + FK) in the same pass; `resolveTemplate(...)` for `briefing_page` with precedence **guestlist → none** (the event-default slot exists but is **excluded for briefing** until OQ-A); seam swap (delegates to `resolveTemplate`); remove `briefingTemplateId` from the guestlist API + usages; seed assignments directly; domain-doc update for the assignment source of truth.
- **0038B — Segments, gated on validation.** `segments` table; `attendees.segment_id` + composite FK; attendee-table column/filter; segment CRUD; guestlist segment management; segment activity strings. **Requires the segment product decision (OQ-B) first.**
- **0038C — Segment-aware assignment + condition source.** guestlist+segment precedence; segment assignment UI; `segment` condition-catalog entry; render evaluation via 0037.

## Product / Domain Docs Consulted
`docs/product/glossary.md`; `docs/domains/{briefing-pages,templates,guestlists,attendees,activity}.md`; `docs/specs/0037-external-briefing-page.md`.

## Decisions Applied
- **Unified `template_assignments`; long-term source of truth.** One uniformly-keyed table per `(type × level)` slot → resolver is one ordered lookup; future types are pure data.
- **Clean migration (pre-release; no compat window).** `template_assignments` is the **only** source of truth. The 0038A migration creates the table, backfills existing `guestlists.briefing_template_id` values into guestlist-level `briefing_page` assignments, and **drops the column + FK in the same pass** (unless inspection proves removal too disruptive — then a short-lived, explicitly-marked internal shim, not compatibility behavior). No dual-read / dual-write / computed compat field / legacy fallback / divergence check. Rollback = ordinary git/db rollback during active development, not an app-level mechanism.
- **Event default with opt-out (safety) — mechanically off for briefing.** The table/resolver support an event-default slot; a guestlist can **opt out** (`mode='disabled'`). For briefing, event-default is **excluded by default**: the resolver's `includeEventDefault` flag **defaults to `false`** and the briefing seam never enables it, so forgetting the flag fails *safe*. Enabling inherit-by-default for briefing (OQ-A) is a **deliberate later code change**, not a runtime/env toggle; the dashboard shows the event-default row **disabled + explained** until then. No global config flips it on.
- **Segment is a per-guestlist proposal, DB-enforced, gated.** Designed fully but **not built until validated**; `attendees.segment_id` nullable + composite FK `(guestlist_id, segment_id) → segments(guestlist_id, id)` so it must match the guestlist. **On a guestlist move the mutation clears or remaps `segment_id` as part of the write** (the move never relies on a DB rejection); the composite FK is the integrity **backstop** only. Distinct from custom fields (FK-able routing column, one-per-attendee).
- **Type-specific, `restrict` toward templates** (matches `0031`); same-event + matching-type validated in resolver/repo.
- **Resolution = most-specific *usable* template; fall through unusable** (archived/deleted/wrong-type/cross-event) to null. Archived briefing template falls through (graceful), with an **archive-impact admin warning** to prevent surprise generic exposure.
- **Status terms** are `active|archived` only (no `draft`).
- **Supersede + update domain docs** (`docs/domains/{briefing-pages,templates,guestlists,activity}.md` with 0038A; `docs/product/glossary.md` Segment entry is 0038B).

## Terminology
**Assignment** (a row), **slot** (`(event,type,guestlist?,segment?)`), **precedence** (segment→guestlist→event-default), **event default** (guestlist+segment null), **disabled assignment** (guestlist opts out of event default), **segment** (*proposed*).

## Template Assignment Model
New table **`template_assignments`** (`packages/database/src/schema/template-assignments.ts`):

| column | type | notes |
|---|---|---|
| `id` | uuid pk | |
| `workspace_id` | uuid not null FK→workspaces (cascade) | isolation |
| `event_id` | uuid not null FK→events (cascade) | the slot's event |
| `template_type` | `template_type` enum not null | reuses `0031` enum |
| `guestlist_id` | uuid **nullable** FK→guestlists (cascade) | null = event-level slot |
| `segment_id` | uuid **nullable** | **inert/reserved in 0038A** (column only, no FK, unused by 0038A code); FK + use added in 0038C |
| `mode` | `assignment_mode` enum (`use_template`/`disabled`) not null default `use_template` | **opt-out**: `disabled` = no template for this slot, do not fall through |
| `template_id` | uuid **nullable** FK→templates (**restrict**) | required when `mode='use_template'`; null when `disabled` |
| `created_by`/`updated_by` | uuid FK→users (set null) | |
| `created_at`/`updated_at` | timestamptz not null | |

- **Uniqueness (OQ-I → 3 partial unique indexes; primary):** one row per slot, enforced by three partial unique indexes — event-default `(event_id, template_type) WHERE guestlist_id IS NULL AND segment_id IS NULL`; guestlist `(event_id, template_type, guestlist_id) WHERE guestlist_id IS NOT NULL AND segment_id IS NULL`; guestlist+segment `(event_id, template_type, guestlist_id, segment_id) WHERE segment_id IS NOT NULL`. Repo has a partial-index precedent (`workspace-memberships.ts`) and **no `nullsNotDistinct` precedent**; PG16 `NULLS NOT DISTINCT` on the 4-col index is a documented alternative.
- **CHECKs:** `segment_id IS NULL OR guestlist_id IS NOT NULL`; `(mode='use_template') = (template_id IS NOT NULL)`.
- `restrict` toward templates (matches `0031`); same-event + matching-type validated in resolver/repo. In 0038C add composite FK `(guestlist_id, segment_id) → segments(guestlist_id, id)`.
- `index(event_id, template_type, guestlist_id, segment_id)`.

New enum `assignment_mode` (`packages/database/src/enums/template-assignments.ts`).

## Assignment Precedence (resolver)
```
resolveTemplate(repos, ctx) -> { template|null, source }:
  # ctx = { workspaceId, eventId, templateType, guestlistId, segmentId?, includeEventDefault=false }
  slots = []
  if ctx.segmentId:          slots.push({g:ctx.guestlistId, s:ctx.segmentId, src:'segment'})    # 0038C
  if ctx.guestlistId:        slots.push({g:ctx.guestlistId, s:null,          src:'guestlist'})   # guestlist (0038A)
  if ctx.includeEventDefault: slots.push({g:null,           s:null,          src:'event_default'}) # opt-in only; briefing passes false
  for slot in slots:
    a = template_assignments.findOne(workspace_id=ctx.workspaceId, event_id=ctx.eventId,
                                     template_type=ctx.templateType, guestlist_id=slot.g, segment_id=slot.s)
    if !a: continue
    if a.mode == 'disabled': return { null, source:'disabled' }       # opt-out: stop, do NOT fall through
    t = templates.findById(a.template_id)
    if !t or t.deleted_at or t.status!='active' or t.type!=ctx.templateType
         or t.event_id!=ctx.eventId or t.workspace_id!=ctx.workspaceId:
      log(source:'unusable_assignment_fallthrough'); continue          # fall through past unusable
    return { t, source:slot.src }
  return { null, source:'none' }   # template_assignments is the ONLY source — no legacy fallback
```
**Event-default gating (OQ-A) — mechanically off for briefing.** `includeEventDefault` **defaults to `false`**; the event-default slot is consulted only when a caller explicitly passes `true`. The briefing seam passes `false` (and never enables it), so the failure mode is safe and exact 0037 behavior is preserved. Enabling event-default for briefing is a **deliberate OQ-A-gated code change**, not a runtime/env toggle. 0038A ships the slot + `disabled` opt-out so event default is *safe to enable later*.

## Segment Model *(0038B/0038C — proposal, validate first)*
New table **`segments`** (mirrors `custom_fields`): `id`, `workspace_id` (cascade), `event_id` (cascade, denormalized), `guestlist_id` (cascade, **owner**), `name`, `key` (auto-slug, immutable), `color?`, `sort_order`, `status` (`segment_status` active/archived), `created_by`/`updated_by`, `archived_at`, `deleted_at`, `created_at`, `updated_at`. Indexes: `unique(guestlist_id, lower(name))`, `unique(guestlist_id, key)`, **`unique(guestlist_id, id)`** (composite-FK target), `index(guestlist_id, status)`, `index(guestlist_id, sort_order)`, `index(event_id, status)`. New enum `segment_status`.

`attendees`: add `segment_id` uuid **nullable** + named composite FK `(guestlist_id, segment_id) → segments(guestlist_id, id)` `onDelete: restrict`; `index(event_id, segment_id)`. onDelete: guestlist→segments `cascade`; segment→attendee `restrict`.

Distinct from custom fields (FK-able routing column, one-per-attendee, stable id) — not a replacement.

## Conditional Content (0038C)
Add one `condition-catalog.ts` entry parallel to `guestlist`/`id`: `{ source:"segment", field:"id", allowedTemplateTypes: BRIEFING_AND_ATTENDEE_EMAIL, operators: equality("id") }` — reuses the `id` value-kind and `equality` helper. This is **not** purely additive: the exported `ConditionSource` union (`"attendee" | "attendee.customField" | "assignedItems" | "guestlist"`) is **closed and must be extended** to add `"segment"`, and the dashboard condition-builder's source list must be updated too. Persisted-content validation consumes `source` via the catalog at runtime, but the type-level union + builder are explicit edits, not auto-pickup. **Render evaluation reuses 0037's existing render-time evaluator** (`apps/api/src/modules/briefing/render/evaluate-condition.ts`, which already branches on `attendee`/`guestlist`/`attendee.customField`/`assignedItems`): 0038C adds one `source === "segment"` branch plus a `segment` field on `BriefingData` — an addition, not a new evaluator. The persisted-content validator (`conditional.ts`) stays evaluator-free; it validates shape via the catalog. Optional printable `segment.name` variable is out of scope unless requested.

## Data Model Changes
0038A: `template_assignments` + `assignment_mode` enum; backfill + **drop `guestlists.briefing_template_id` + FK** in the same pass. 0038B: `segments` + `segment_status`; `attendees.segment_id` + composite FK. Schema via `drizzle-kit generate` (no migration in this spec).

## API or Handler Changes
- **Repos:** `template_assignments` (upsert-by-slot incl. `disabled`, delete, list-by-event/type, batched resolve), `segments` (0038B).
- **GraphQL (codegen):** assignment mutations `setTemplateAssignment(slot, templateId|disabled)` / `clearTemplateAssignment(slot)`; segment CRUD (0038B); attendee create/update accept optional `segmentId` (0038C). **Guestlist API (clean refactor):** **remove** `briefingTemplateId` from `Create/UpdateGuestlistInput` and the `Guestlist` output (+ the `assertSelectableBriefingTemplate` write path in `apps/api/src/modules/guestlists/mutations/{create,update}-guestlist.ts`); assignment management moves to the assignment API. Internal code is pre-release, so **prefer full removal**; if a caller blocks it, the field is a **short-lived internal shim explicitly marked for immediate removal**, not compatibility behavior. Seam swap (**body only**; public signature + `ResolveTemplateResult` shape unchanged, `index.ts` untouched, endpoint/render/`apps/external` unchanged): `resolveBriefingTemplateForAttendee` delegates to `resolveTemplate(repos, { workspaceId, eventId, templateType:'briefing_page', guestlistId, includeEventDefault:false })`.

## Permissions
- Template **assignment** CRUD gated by existing **`event.templates.manage`** (no new family; no `event.templates.view` exists). *(Alt: guestlist-update for guestlist-level slots — OQ-H.)*
- Segment config (0038B): new `guestlist.segments.view`/`guestlist.segments.manage` (event-scoped, mirrors custom-field config). `attendee.segment_id` via existing `attendee.update`.

## Activity Log (add to `activity.md` + registry)
- 0038A: `template.assignment_set` (metadata `{template_type, guestlist_id?, segment_id?, mode, template_id?}`), `template.assignment_cleared`; target `event`/`guestlist`.
- 0038B: `segment.created/updated/archived/restored/reordered` (`{ordered_ids}` for reorder). Attendee segment change in `attendee.updated` metadata `{segment:{from,to}}` (non-secret ids). (Alt: `attendee.segment_changed`.)
- No secrets in metadata.

## Admin UI Flows
- **Templates → Assignments matrix:** set event-default + per-guestlist (+ per-segment in 0038C) `briefing_page` template, **or mark a guestlist disabled** (opt out of the event default); shows resolved template per guestlist/segment + inheritance; **warns on archived targets**.
- **Guestlist settings → Segments** (0038B): list/create/reorder/archive.
- **Attendee create/edit** (0038C): optional Segment picker scoped to the attendee's guestlist.
- **Archive-impact warning:** archiving a template assigned to N guestlists/segments shows "Those viewers will fall back to a less-specific template or no briefing."

## Attendee Table/List Implications (0038B)
Optional **Segment** column/filter (colored chip) beside guestlist. Moving an attendee between guestlists clears/remaps a now-mismatched `segment_id` (composite FK backstop).

## Migration (clean, single-pass — active development)
- **Single 0038A migration.** Create `template_assignments` (+ enum); **backfill** existing non-null `guestlists.briefing_template_id` values into guestlist-level `briefing_page` assignments (`(briefing_page, guestlist, segment=null, use_template, template_id)`); then **drop `guestlists.briefing_template_id` + its FK in the same pass**. `template_assignments` is the **only** source of truth — **no** dual-read, **no** dual-write, **no** computed compat field, **no** `FEATURE_LEGACY_FALLBACK`, **no** divergence check, **no** app-level rollback to the column. **Unless inspection proves removal too disruptive** — in which case the column lingers only as a short-lived, explicitly-marked internal shim slated for immediate removal, never as compatibility behavior.
- **Mechanics.** Schema DDL via `drizzle-kit generate`; the **backfill + column-drop is a custom migration whose SQL body must be authored/approved by the user** (the `migrations/` tree is write-fenced). Migration state is non-standard (`migrations/meta/_journal.json` `entries: []` over a squashed baseline `0000_*.sql`) — verify `db:generate`/`db:check` behave before applying; treat any unknown as a **task risk**, not an ad-hoc decision.
- **Rollback.** During active development, rollback is an ordinary **git + db rollback** (revert the migration + code), **not** an app-level compatibility mechanism. The column does not persist for fallback.
- **Dev seed data (required, in 0038A).** The seeder currently links **no** briefing template, so seeded briefings never render. 0038A updates the seeder (`packages/database/src/seed/app/templates.ts`, called from `seed/data.ts`) to **create a guestlist-level `briefing_page` `template_assignments` row directly** for seeded guestlists. It **must not** write `guestlists.briefing_template_id` (the column is gone) and **must not** seed event-default assignments. Idempotent + workspace/event-scoped, so `pnpm db:seed` / `db:reset` yields attendees whose `/b/{accessKey}` briefing renders via `resolveTemplate`.
- **Domain-doc updates (required, applied with 0038A):** `docs/domains/briefing-pages.md` (replace the `briefing_template_id`-only selection statement with the assignment precedence + opt-out + gated event-default), `docs/domains/templates.md` + `docs/domains/guestlists.md` (`briefing_template_id` → assignment; the column is **removed**; replace the verbatim *"There is no event-level default briefing template in MVP"* with the gated event-default description), `docs/domains/activity.md` (populate the **Template Activity** section with the new strings). The `docs/product/glossary.md` **Segment** entry and any `docs/domains/attendees.md` segment mention are **0038B** (gated), not 0038A.

## Rollback & Observability
- Rollback during active development is an ordinary **git + db rollback** (revert the 0038A migration + code). There is **no** app-level compatibility/rollback to `guestlists.briefing_template_id` — the column is removed in 0038A.
- **Log the resolution source** (no secrets) for observability: `segment | guestlist | event_default | disabled | unusable_assignment_fallthrough | none`. (No `legacy_column`.)

## Post-0038A search/removal requirement
After 0038A, a repo-wide search must come back clean (this is a build acceptance gate):
- **`briefing_template_id` / `briefingTemplateId`** — **no live-code usage** (schema, repositories, GraphQL SDL/inputs/outputs, resolvers, dashboard, tests); only migration/backfill history may reference it.
- **`FEATURE_LEGACY_FALLBACK`** — **none**.
- **`legacy_column`** — **none** (not a resolution source).
- **`resolveBriefingTemplateForAttendee`** — may remain **only** as the stable 0037 seam whose body delegates to `resolveTemplate(...)`.

## Edge Cases
No segment → guestlist → event-default. No assignment anywhere → null → "not published yet". Guestlist **disabled** → null (no event-default inheritance). Segment/guestlist/event-default template archived → fall through (never renders archived) + archive-impact warning. **Archiving a guestlist-level template whose slot would otherwise inherit an *enabled* event default must fire the archive-impact warning before the generic event-default template becomes reachable** (no silent generic exposure — the OQ-A risk). Multiple matches → impossible (slot uniqueness). Wrong-type/cross-event template → blocked on write, skipped on resolve. Template deleted/archived while assigned → `restrict` blocks delete; archive → fall-through. Attendee moved guestlist → the move mutation clears/remaps `segment_id` (FK backstop); re-resolves. Segment changed after a link issued → next open re-resolves (code unchanged). External link opened after assignment change → resolves live. Archived guestlist → resolves via remaining usable slots (else none). One guestlist per attendee (multi-guestlist N/A). **Event-level `mode='disabled'`** (guestlist null) is a **no-op** (nothing below to suppress) — equivalent to no event default; the matrix UI need not offer it. An **archived (not deleted) segment** still referenced by attendees: its assignment slot stops matching (archived = not selectable) so resolution falls through to guestlist precedence; existing `attendees.segment_id` references stay valid.

## Acceptance Criteria
- [ ] One assignment per `(event,type,guestlist,segment)` slot; event-default = both null; `mode='disabled'` stops resolution without fall-through; `restrict` toward templates.
- [ ] Resolver returns most-specific **usable** template; falls through archived/deleted/wrong-type/cross-event to null; respects `disabled`.
- [ ] `guestlists.briefing_template_id` is **removed** in 0038A (column + FK); existing values are **backfilled** into guestlist-level `briefing_page` assignments; **no live code reads or writes** the column.
- [ ] 0037's briefing resolution goes through `resolveTemplate(...)` for `briefing_page` (seam body delegates; signature/return unchanged); event-default is **excluded for briefing by default** (OQ-A) and `disabled` opt-out works.
- [ ] Archiving an assigned template surfaces an **archive-impact warning** listing affected guestlists/segments; archiving a guestlist-level template that would otherwise inherit an **enabled event default** fires the warning **before** the generic template becomes reachable.
- [ ] `resolveTemplate(...)` has **no legacy fallback** (no `legacy_column` source); resolution-source logging present; rollback is git/db only.
- [ ] The dev seeder creates guestlist-level `briefing_page` **assignments directly** (it does **not** write `guestlists.briefing_template_id`, which is gone, and seeds **no** event-default); `pnpm db:seed`/`db:reset` produces attendees whose briefing resolves via `template_assignments`.
- [ ] After 0038A, a repo-wide search finds **no live `briefing_template_id`/`briefingTemplateId` usage** (migration/backfill history excepted), **no** `FEATURE_LEGACY_FALLBACK`, **no** `legacy_column`; `resolveBriefingTemplateForAttendee` remains only as the seam delegating to `resolveTemplate(...)`.
- [ ] **(Gate)** The **Segment validation criteria** (below) are answered before any 0038B build.
- [ ] (0038B, blocked by OQ-B) segments are per-guestlist; `attendees.segment_id` is DB-enforced to the attendee's guestlist; empty allowed; a guestlist move clears/remaps a mismatched segment (FK backstop).
- [ ] (0038C, blocked by OQ-B) the `segment` condition **source/field validate and appear in the condition builder** (requires extending the closed `ConditionSource` union + builder source list).
- [ ] (0038C, blocked by OQ-B) 0037's **existing** render-time evaluator (`evaluate-condition.ts`) evaluates `segment` at render via one added branch + a `BriefingData.segment` field (an addition, not a new evaluator).
- [ ] `template_assignments` v1 targets **event/guestlist/segment only** — no order/partner target is implied.
- [ ] Workspace isolation on all new rows; the resolver and assignment/segment reads are workspace-scoped (cross-workspace rows never returned).

### Segment validation criteria (must be answered before 0038B)
- [ ] Should "Security" be a **guestlist**, a **segment under Crew**, or a **custom-field value**?
- [ ] Is segment **one-per-attendee** or many?
- [ ] Is segment **guestlist-local** (recommended) or event-global?
- [ ] Does segment affect **assignment only, filtering only, or both**?
- [ ] Import/export, attendee bulk-edit, and filtering/sorting impacts reviewed.

## Test Plan
- **Unit (`*.test.ts`):** precedence + fall-through + `disabled` matrix; slot uniqueness (**3 partial unique indexes**); CHECKs; (0038B) composite-FK integrity.
- **Integration (`*.integration.test.ts`):** backfill into assignments + **column removed** (no `briefing_template_id` remains); resolver (no legacy fallback; resolution-source logging); seam delegates to `resolveTemplate` (0037 behavior preserved) + event-default gated off; segment CRUD permissions; activity; **workspace isolation** (cross-workspace rows never returned); **seed/reset** → a seeded attendee's briefing resolves via `template_assignments`; **no live `briefing_template_id`/`briefingTemplateId` usage** remains. (`TEST_DATABASE_URL`.)
- **Manual:** assignment matrix incl. disable/opt-out; archive-impact warning; inheritance display; (0038C) segment picker scoping.

## Implementation Phases
- **0038A:** assignment table + enum + opt-out; clean migration (backfill + **drop column + FK**); resolver (guestlist → event-default[gated] → none; **no legacy fallback**); seam swap; **remove `briefingTemplateId` from the guestlist API + usages**; seed assignments directly; resolution-source logging; domain-doc updates.
- **0038B:** segments (gated on OQ-B); attendees.segment_id + composite FK; CRUD; table column/filter; activity strings.
- **0038C:** segment precedence; segment assignment UI; `segment` condition entry; render evaluation.
- **Later:** none for the legacy column — it is removed in 0038A (no deferred cleanup phase).

## Open Questions
> OQ ids are unique across `0037`, `0038`, and the partner-order specs (C–G are defined in `0037`); the list below is 0038's subset and is not alphabetical.

- **OQ-A** Event-default briefing exposure. **Default (0038A): mechanically off** — schema + `disabled` opt-out ship, but `resolveTemplate`'s `includeEventDefault` defaults to `false`, the briefing seam never enables it, and the dashboard event-default row is disabled+explained (no global toggle). Enabling **inherit-by-default + guestlist opt-out** is a deliberate later owner-approved change. **Never silently ship automatic external exposure.**
- **OQ-B** Segment validation bundle (the criteria above) — owner decision before 0038B.
- **OQ-H** Assignment-management permission: `event.templates.manage` (recommended) vs guestlist-update for guestlist-level slots.
- **OQ-I** (resolved → **3 partial unique indexes**) — chosen over `NULLS NOT DISTINCT` (no repo precedent for `nullsNotDistinct`; partial-index precedent exists in `workspace-memberships.ts`); PG16 `NULLS NOT DISTINCT` documented as the alternative.
- **OQ-K** (resolved → **remove** `Guestlist.briefingTemplateId`). Assignment management moves to the assignment API; no computed compat field. If an internal caller blocks full removal, a short-lived internal shim marked for immediate removal — not compatibility behavior.
- **OQ-J** (resolved in `0032`) order target shape — order template selection uses a direct `orders.portal_template_id` selector; `template_assignments` v1 gains no order/partner target. See `docs/specs/0032-partner-orders-and-internal-review.md`.

## Rollout/Migration Notes
Single 0038A migration: create table + backfill + **drop column + FK** (no compatibility staging). Update domain docs in 0038A. Run `pnpm codegen`/`db:generate`/`typecheck`/`test`/`test:integration`/`verify`. Depends on `0031`, `0026`, `0037` (seam). Sequence **after 0037**; build **0038A first**, then validate segments, then 0038B/0038C.
