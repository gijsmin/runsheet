# 10. Segments model and CRUD (0038B) — BLOCKED / DO NOT IMPLEMENT YET

> **BLOCKED.** Do not start, implement, estimate as implementation-ready, or partially code this task
> until **task 09** records explicit owner decisions for **OQ-B**. The design below is a **proposal**
> that may change based on those decisions.

## Objective

(0038B) Introduce the per-guestlist `segments` table and `attendees.segment_id`, with CRUD, permissions,
table column/filter, activity, and the glossary/attendees doc updates — **after** OQ-B is answered.

## Scope (proposal — subject to OQ-B)

1. `segments` table (mirrors `custom_fields`) + `segment_status` enum.
2. `attendees.segment_id` nullable + **named composite FK** `(guestlist_id, segment_id) → segments(guestlist_id, id)` `onDelete: restrict`.
3. Segment CRUD + `guestlist.segments.view` / `guestlist.segments.manage` permissions (mirror `guestlist.custom_fields.*`).
4. Guestlist-move clears/remaps a mismatched `segment_id` **in the mutation** (composite FK = backstop).
5. Attendee table **Segment** column/filter (colored chip).
6. `segment.created/updated/archived/restored/reordered` activity.
7. Glossary **Segment** entry + `docs/domains/attendees.md` segment mention.

## Files likely touched (proposal)

- `packages/database/src/enums/segments.ts`; `packages/database/src/schema/segments.ts`; `packages/database/src/schema/attendees.ts` (`segment_id` + composite FK); repos.
- `apps/api/src/modules/segments/…`; `apps/api/src/modules/attendees/mutations/change-attendee-guestlist.ts` (remap).
- `apps/dashboard/src/modules/attendees/…` (column/filter); `packages/auth/src/permissions/*` (`guestlist.segments.*`).
- `docs/product/glossary.md`; `docs/domains/attendees.md`; `docs/domains/activity.md`.

## Acceptance criteria (proposal)

- [ ] Segments are per-guestlist; `attendees.segment_id` is DB-enforced to the attendee's guestlist; empty allowed.
- [ ] A guestlist move clears/remaps a mismatched segment in the mutation (FK is the backstop, never the primary mechanism).
- [ ] CRUD gated by `guestlist.segments.manage`; reads by `guestlist.segments.view`.
- [ ] Segment activity strings recorded; glossary/attendees docs updated.

## Tests (proposal)

- Composite-FK integrity; CRUD permissions; guestlist-move remap; table column/filter; activity. (`TEST_DATABASE_URL` for integration.)

## Dependencies

- **Depends on:** 09 (OQ-B answered). **Blocks:** 11.

## Non-goals

- Segment-aware assignment / condition source (task 11).
- Anything in 0038A.

## Safety checks

- **DO NOT START until task 09 records OQ-B.**
- `attendees.segment_id` remap happens in the mutation; the composite FK is the **backstop** only.
- Workspace isolation; permission checks mandatory; no `access_key` exposure.
- Recommended shape is a proposal until OQ-B confirms cardinality/locality/effect.
