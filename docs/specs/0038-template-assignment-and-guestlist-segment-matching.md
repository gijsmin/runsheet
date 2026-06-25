# 0038 — Template Assignment, Guestlists, and Segments

## Status
draft. **Implemented in sub-scopes 0038A → 0038B → 0038C** (one spec; staged build). This spec **deliberately supersedes** two canonical statements in `briefing-pages.md` (*"no `briefing_template_assignments` table"*, *"no event-level default briefing template"*); the domain-doc updates are required work (Migration). `## Approval Record` added on approval.

## Context
Templates are matched to viewers only by `guestlists.briefing_template_id`. The product needs **assignment rules** with clear precedence, generic across template types (briefing first), targeting more than a whole guestlist. This spec adds `template_assignments` (the long-term source of truth) + a precedence resolver, **safely migrates** the legacy column, and introduces an optional, **validation-pending** `segment` concept. It **intentionally upgrades** 0037's resolution by replacing the `resolveBriefingTemplateForAttendee` seam — this is a planned post-0037 change, not a contradiction.

## Goals
- `template_assignments` mapping `(event, template_type, guestlist?, segment?) → template` (+ a disable/opt-out mechanism for event defaults).
- Precedence resolver: **guestlist+segment → guestlist → event-default → none**, with safe fall-through past archived/deleted/wrong-type templates.
- **Safe** migration of `guestlists.briefing_template_id` (expand → dual-read → cutover → later cleanup); compat-preserving API.
- Optional per-guestlist **segments** (one optional per attendee, DB-enforced) — **gated on product validation**.
- `segment` conditional-content source (authoring + render evaluation via 0037).
- Generic for `attendee_email`/`order_email`/`order_page` later **without** implying per-order/per-partner targets exist yet.

## Non-Goals / Out of Scope
- Runtime consumers other than briefing.
- **Order template selector migration** (decided in order specs; `template_assignments` v1 has **no order/partner target**).
- Multiple segments per attendee; free-text segments; attendee-type/partner-type targets.
- Conditional evaluation engine changes beyond adding `segment` (evaluation ships in 0037's renderer).
- **Dropping `guestlists.briefing_template_id` in the first pass** (Phase D cleanup, later).

## Sub-scopes (staged implementation)
- **0038A — Assignment model, no segments (build first).** `template_assignments` (+ event-default + opt-out); migrate the legacy column (expand, keep it); `resolveTemplate(attendee,'briefing_page')` with precedence **guestlist → event-default → none**; compat field; seam swap; domain-doc update for the assignment source of truth; rollback support.
- **0038B — Segments, gated on validation.** `segments` table; `attendees.segment_id` + composite FK; attendee-table column/filter; segment CRUD; guestlist segment management; segment activity strings. **Requires the segment product decision (OQ-B) first.**
- **0038C — Segment-aware assignment + condition source.** guestlist+segment precedence; segment assignment UI; `segment` condition-catalog entry; render evaluation via 0037.

## Product / Domain Docs Consulted
`glossary.md`; `briefing-pages.md`, `templates.md`, `guestlists.md`, `attendees.md`, `activity.md`; `docs/specs/0037-external-briefing-page.md`.

## Decisions Applied
- **Unified `template_assignments`; long-term source of truth.** One uniformly-keyed table per `(type × level)` slot → resolver is one ordered lookup; future types are pure data.
- **Safe migration, no early drop.** Expand → dual/compat-read + write-through → cutover (computed compat field) → **Phase D cleanup migration drops the column later**.
- **Event default with opt-out (safety).** The table/resolver support an event-default slot; a guestlist can **opt out** so an event default cannot silently expose a generic briefing externally (mechanism below; enabling is OQ-A).
- **Segment is a per-guestlist proposal, DB-enforced, gated.** Designed fully but **not built until validated**; `attendees.segment_id` nullable + composite FK `(guestlist_id, segment_id) → segments(guestlist_id, id)` so it must match the guestlist. **On a guestlist move the mutation clears or remaps `segment_id` as part of the write** (the move never relies on a DB rejection); the composite FK is the integrity **backstop** only. Distinct from custom fields (FK-able routing column, one-per-attendee).
- **Type-specific, `restrict` toward templates** (matches `0031`); same-event + matching-type validated in resolver/repo.
- **Resolution = most-specific *usable* template; fall through unusable** (archived/deleted/wrong-type/cross-event) to null. Archived briefing template falls through (graceful), with an **archive-impact admin warning** to prevent surprise generic exposure.
- **Status terms** are `active|archived` only (no `draft`).
- **Supersede + update domain docs** (`briefing-pages.md`, `templates.md`, `guestlists.md`, `activity.md`, `glossary.md`).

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
| `segment_id` | uuid **nullable** | reserved in 0038A (no FK yet); FK + use added in 0038C |
| `mode` | `assignment_mode` enum (`use_template`/`disabled`) not null default `use_template` | **opt-out**: `disabled` = no template for this slot, do not fall through |
| `template_id` | uuid **nullable** FK→templates (**restrict**) | required when `mode='use_template'`; null when `disabled` |
| `created_by`/`updated_by` | uuid FK→users (set null) | |
| `created_at`/`updated_at` | timestamptz not null | |

- **Uniqueness:** one row per `(event_id, template_type, guestlist_id, segment_id)` — `NULLS NOT DISTINCT` (PG≥15) or 3 partial unique indexes (portable). (OQ-I.)
- **CHECKs:** `segment_id IS NULL OR guestlist_id IS NOT NULL`; `(mode='use_template') = (template_id IS NOT NULL)`.
- `restrict` toward templates (matches `0031`); same-event + matching-type validated in resolver/repo. In 0038C add composite FK `(guestlist_id, segment_id) → segments(guestlist_id, id)`.
- `index(event_id, template_type, guestlist_id, segment_id)`.

New enum `assignment_mode` (`packages/database/src/enums/template-assignments.ts`).

## Assignment Precedence (resolver)
```
resolveTemplate(attendee, templateType) -> Template | null:
  slots = []
  if attendee.segment_id: slots.push({g:attendee.guestlist_id, s:attendee.segment_id})   # 0038C
  slots.push({g:attendee.guestlist_id, s:null})                                            # guestlist (0038A)
  slots.push({g:null, s:null})                                                             # event-default (0038A; gated OQ-A)
  for slot in slots:
    a = template_assignments.findOne(event_id=attendee.event_id, template_type=templateType,
                                     guestlist_id=slot.g, segment_id=slot.s)
    if !a: continue
    if a.mode == 'disabled': return null            # opt-out: stop, do NOT fall through to event default
    t = templates.findById(a.template_id)
    if !t or t.deleted_at or t.status!='active' or t.type!=templateType or t.event_id!=attendee.event_id:
      continue                                       # fall through past unusable
    return t
  # legacy fallback during migration window (Phase B only):
  if templateType=='briefing_page' and FEATURE_LEGACY_FALLBACK:
    return usableOrNull(attendee.guestlist.briefing_template_id)
  return null
```
**Event-default gating (OQ-A).** Until the owner confirms inherit-by-default + opt-out, the briefing resolver omits the event-default slot (guestlist-only), preserving exact 0037 behavior. Recommended: ship 0038A **with** the `disabled` opt-out so event default is safe to enable.

## Segment Model *(0038B/0038C — proposal, validate first)*
New table **`segments`** (mirrors `custom_fields`): `id`, `workspace_id` (cascade), `event_id` (cascade, denormalized), `guestlist_id` (cascade, **owner**), `name`, `key` (auto-slug, immutable), `color?`, `sort_order`, `status` (`segment_status` active/archived), `created_by`/`updated_by`, `archived_at`, `deleted_at`, `created_at`, `updated_at`. Indexes: `unique(guestlist_id, lower(name))`, `unique(guestlist_id, key)`, **`unique(guestlist_id, id)`** (composite-FK target), `index(guestlist_id, status)`, `index(guestlist_id, sort_order)`, `index(event_id, status)`. New enum `segment_status`.

`attendees`: add `segment_id` uuid **nullable** + named composite FK `(guestlist_id, segment_id) → segments(guestlist_id, id)` `onDelete: restrict`; `index(event_id, segment_id)`. onDelete: guestlist→segments `cascade`; segment→attendee `restrict`.

Distinct from custom fields (FK-able routing column, one-per-attendee, stable id) — not a replacement.

## Conditional Content (0038C)
Add one `condition-catalog.ts` entry parallel to `guestlist`/`id`: `{ source:"segment", field:"id", allowedTemplateTypes: BRIEFING_AND_ATTENDEE_EMAIL, operators: equality("id") }` — reuses the `id` value-kind and `equality` helper. This is **not** purely additive: the exported `ConditionSource` union (`"attendee" | "attendee.customField" | "assignedItems" | "guestlist"`) is **closed and must be extended** to add `"segment"`, and the dashboard condition-builder's source list must be updated too. Persisted-content validation consumes `source` via the catalog at runtime, but the type-level union + builder are explicit edits, not auto-pickup. **Render evaluation of a `segment` condition is net-new work in 0037's conditional evaluator (0038C), not reuse** — `conditional.ts` ships no evaluator. Optional printable `segment.name` variable is out of scope unless requested.

## Data Model Changes
0038A: `template_assignments` + `assignment_mode` enum; migrate (keep legacy column). 0038B: `segments` + `segment_status`; `attendees.segment_id` + composite FK. Schema via `drizzle-kit generate` (no migration in this spec).

## API or Handler Changes
- **Repos:** `template_assignments` (upsert-by-slot incl. `disabled`, delete, list-by-event/type, batched resolve), `segments` (0038B).
- **GraphQL (codegen):** assignment mutations `setTemplateAssignment(slot, templateId|disabled)` / `clearTemplateAssignment(slot)`; segment CRUD (0038B); attendee create/update accept optional `segmentId` (0038C). **Cutover:** the existing `Create/UpdateGuestlistInput.briefingTemplateId` write path (`apps/api/src/modules/guestlists/mutations/{create,update}-guestlist.ts` + `apps/api/src/modules/templates/helpers/briefing.ts`) **writes through** to a guestlist-level `briefing_page` assignment; `Guestlist.briefingTemplateId` becomes a **computed compat field** reading that assignment. Seam swap: `resolveBriefingTemplateForAttendee` calls `resolveTemplate(attendee,'briefing_page')`.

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

## Migration / Backward Compatibility (safe, staged)
- **Phase A — Expand.** Add `template_assignments` (+ enum); backfill from non-null `guestlists.briefing_template_id` → `(briefing_page, guestlist, segment=null, mode=use_template, template_id)` as an **idempotent upsert-by-slot** (only where no assignment exists; safe to re-run); add repo + resolver; **keep the column**.
- **Phase B — Dual/compat-read.** `resolveTemplate` reads assignments first; **optional legacy fallback** to `guestlists.briefing_template_id` during the window if no assignment exists (`FEATURE_LEGACY_FALLBACK`). Write path writes assignments; the existing guestlist selector **writes through** to assignments. During Phase B the read of `Guestlist.briefingTemplateId` **returns the column** (writes go to both column and assignment); Phase C flips the read to the computed assignment.
- **Phase C — Cutover.** Remove app writes to the column; `Guestlist.briefingTemplateId` becomes computed from the assignment; verify **no live unmigrated/divergent column values** — the **divergence check** is a read-only admin/report query (column set but no matching assignment, or assignment ≠ column) **and** a Phase-C cutover precondition.
- **Phase D — Cleanup (later).** Drop `guestlists.briefing_template_id` + FK in a separate cleanup migration after deployment confidence. **Not required in the first pass.**
- **Domain-doc updates (required, in 0038A):** `briefing-pages.md` (remove "no assignment table"/"no event default"; document precedence + opt-out + fallback), `templates.md` + `guestlists.md` (`briefing_template_id` → assignment), `activity.md` (new strings), `glossary.md` (add **Segment** with validation status + distinction).

## Rollback Strategy
- If the assignment resolver misbehaves, **switch the seam back** to `guestlists.briefing_template_id` (the column persists through Phases A–C).
- **Log the resolution source** during rollout: `segment | guestlist | event_default | legacy_column | none` (no secrets) for observability.
- Temporary admin/report query to find **unmigrated or divergent** guestlists (column set but no matching assignment, or assignment ≠ column).
- Defer Phase D until rollback confidence.

## Edge Cases
No segment → guestlist → event-default. No assignment anywhere → null → "not published yet". Guestlist **disabled** → null (no event-default inheritance). Segment/guestlist/event-default template archived → fall through (never renders archived) + archive-impact warning. **Archiving a guestlist-level template whose slot would otherwise inherit an *enabled* event default must fire the archive-impact warning before the generic event-default template becomes reachable** (no silent generic exposure — the OQ-A risk). Multiple matches → impossible (slot uniqueness). Wrong-type/cross-event template → blocked on write, skipped on resolve. Template deleted/archived while assigned → `restrict` blocks delete; archive → fall-through. Attendee moved guestlist → the move mutation clears/remaps `segment_id` (FK backstop); re-resolves. Segment changed after a link issued → next open re-resolves (code unchanged). External link opened after assignment change → resolves live. Archived guestlist → resolves via remaining usable slots or fallback. One guestlist per attendee (multi-guestlist N/A). **Event-level `mode='disabled'`** (guestlist null) is a **no-op** (nothing below to suppress) — equivalent to no event default; the matrix UI need not offer it. An **archived (not deleted) segment** still referenced by attendees: its assignment slot stops matching (archived = not selectable) so resolution falls through to guestlist precedence; existing `attendees.segment_id` references stay valid.

## Acceptance Criteria
- [ ] One assignment per `(event,type,guestlist,segment)` slot; event-default = both null; `mode='disabled'` stops resolution without fall-through; `restrict` toward templates.
- [ ] Resolver returns most-specific **usable** template; falls through archived/deleted/wrong-type/cross-event to null; respects `disabled`.
- [ ] Legacy column **migrated (Phase A)** and **kept**; Phases B/C provide compat-read + computed `briefingTemplateId`; **column not dropped in the first pass**; divergence check exists.
- [ ] 0037's briefing resolution goes through `resolveTemplate(attendee,'briefing_page')`; event-default resolves only when enabled (OQ-A) and opt-out works.
- [ ] Archiving an assigned template surfaces an **archive-impact warning** listing affected guestlists/segments; archiving a guestlist-level template that would otherwise inherit an **enabled event default** fires the warning **before** the generic template becomes reachable.
- [ ] Rollback: resolver can revert to the legacy column; resolution-source logging present.
- [ ] **(Gate)** The **Segment validation criteria** (below) are answered before any 0038B build.
- [ ] (0038B, blocked by OQ-B) segments are per-guestlist; `attendees.segment_id` is DB-enforced to the attendee's guestlist; empty allowed; a guestlist move clears/remaps a mismatched segment (FK backstop).
- [ ] (0038C, blocked by OQ-B) the `segment` condition **source/field validate and appear in the condition builder** (requires extending the closed `ConditionSource` union + builder source list).
- [ ] (0038C, blocked by OQ-B) 0037's **net-new** conditional evaluator evaluates `segment` at render (new evaluator work, not reuse).
- [ ] `template_assignments` v1 targets **event/guestlist/segment only** — no order/partner target is implied.
- [ ] Workspace isolation on all new rows; the resolver and assignment/segment reads are workspace-scoped (cross-workspace rows never returned).

### Segment validation criteria (must be answered before 0038B)
- [ ] Should "Security" be a **guestlist**, a **segment under Crew**, or a **custom-field value**?
- [ ] Is segment **one-per-attendee** or many?
- [ ] Is segment **guestlist-local** (recommended) or event-global?
- [ ] Does segment affect **assignment only, filtering only, or both**?
- [ ] Import/export, attendee bulk-edit, and filtering/sorting impacts reviewed.

## Test Plan
- **Unit (`*.test.ts`):** precedence + fall-through + `disabled` matrix; slot uniqueness (NULLS NOT DISTINCT / partial-index equivalence); CHECKs; (0038B) composite-FK integrity.
- **Integration (`*.integration.test.ts`):** Phase A idempotent backfill (re-run safe); Phase B compat-read (read = column) + write-through; Phase C computed field + divergence check; rollback path; resolution-source logging; seam unchanged for 0037 + event-default behavior gated; segment CRUD permissions; activity; **workspace isolation** (resolver and assignment/segment reads are workspace-scoped; cross-workspace rows never returned). (`TEST_DATABASE_URL`.)
- **Manual:** assignment matrix incl. disable/opt-out; archive-impact warning; inheritance display; (0038C) segment picker scoping.

## Implementation Phases
- **0038A:** assignment table + enum + opt-out; migration Phase A (+ keep column); resolver (guestlist → event-default[gated] → none); compat read + write-through; computed field; seam swap; rollback + logging; domain-doc updates.
- **0038B:** segments (gated on OQ-B); attendees.segment_id + composite FK; CRUD; table column/filter; activity strings.
- **0038C:** segment precedence; segment assignment UI; `segment` condition entry; render evaluation.
- **Later:** Phase D column-drop cleanup migration.

## Open Questions
> OQ ids are unique across `0037`–`0039` (C–G are defined in `0037`); the list below is 0038's subset and is not alphabetical.

- **OQ-A** Event-default briefing: inherit-by-default **+ guestlist opt-out** (recommended; ship the `disabled` mechanism in 0038A) vs **no event-default briefing yet** (schema supports it, resolver omits it for briefing). **Do not silently ship automatic external exposure.**
- **OQ-B** Segment validation bundle (the criteria above) — owner decision before 0038B.
- **OQ-H** Assignment-management permission: `event.templates.manage` (recommended) vs guestlist-update for guestlist-level slots.
- **OQ-I** PG≥15 `NULLS NOT DISTINCT` vs 3 partial unique indexes.
- **OQ-K** `Guestlist.briefingTemplateId`: keep computed compat field vs introduce `event.templateAssignments` and deprecate.
- **OQ-J** (with 0039) future order target shape — see `docs/specs/0039-partner-orders-next-steps.md`.

## Rollout/Migration Notes
Staged (A→B→C→D). Update domain docs in 0038A. Run `pnpm codegen`/`db:generate`/`typecheck`/`test`/`test:integration`/`verify`. Depends on `0031`, `0026`, `0037` (seam). Sequence **after 0037**; build **0038A first**, then validate segments, then 0038B/0038C.
