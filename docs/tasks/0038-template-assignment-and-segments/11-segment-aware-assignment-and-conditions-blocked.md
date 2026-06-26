# 11. Segment-aware assignment and conditions (0038C) — BLOCKED / DO NOT IMPLEMENT YET

> **BLOCKED.** Do not start, implement, estimate as implementation-ready, or partially code this task
> until **task 09** records explicit owner decisions for **OQ-B** (and task 10 lands the segment model).
> The design below is a **proposal**.

## Objective

(0038C) Make assignment segment-aware and add `segment` as a conditional-content source: the
guestlist+segment slot in `resolveTemplate`, the `template_assignments.segment_id` composite FK, the
segment assignment UI, and the `segment` condition wiring — **reusing** the existing render-time
evaluator.

## Scope (proposal — subject to OQ-B)

1. Wire the **guestlist+segment** slot into `resolveTemplate` (highest precedence; `includeEventDefault` unchanged) and pass `segmentId` from the attendee context.
2. Add `template_assignments.segment_id` **composite FK** `(guestlist_id, segment_id) → segments(guestlist_id, id)` (the column already exists, inert, from 0038A).
3. Segment assignment UI in the matrix (per-segment rows under each guestlist).
4. **Condition source:** add `{ source:"segment", field:"id", … }` to `condition-catalog.ts`; **extend the closed `ConditionSource` union** + the dashboard `SOURCE_LABEL_KEY` / `SOURCE_ORDER`.
5. **Render evaluation:** add one `source === "segment"` branch to the **existing** `apps/api/src/modules/briefing/render/evaluate-condition.ts` + a `segment` field on `BriefingData` (an addition, not a new evaluator).

## Files likely touched (proposal)

- `apps/api/src/modules/templates/resolve/resolve-template.ts` (segment slot); `packages/database/src/schema/template-assignments.ts` (composite FK).
- `packages/validation/src/templates/condition-catalog.ts` (catalog + `ConditionSource` union).
- `apps/dashboard/src/modules/templates/editor/registries/template-condition-catalog.ts` (`SOURCE_LABEL_KEY`/`SOURCE_ORDER`).
- `apps/api/src/modules/briefing/render/evaluate-condition.ts` (segment branch) + `briefing-data.ts` (`segment`).
- `apps/dashboard/src/modules/templates/…` (segment assignment rows).

## Acceptance criteria (proposal)

- [ ] guestlist+segment precedence resolves above guestlist; segment slot honored, `disabled` respected.
- [ ] The `segment` condition source/field validate and appear in the condition builder (union + builder extended).
- [ ] The existing evaluator evaluates `segment` at render via one added branch + `BriefingData.segment`.
- [ ] Composite FK enforces `(guestlist_id, segment_id)` integrity on `template_assignments`.

## Tests (proposal)

- Segment precedence; condition validation + builder presence; render evaluation of `segment`; composite-FK integrity.

## Dependencies

- **Depends on:** 09 (OQ-B), 10 (segment model). **Blocks:** —.

## Non-goals

- A new conditional evaluator (reuse the existing one).
- Printable `segment.name` variable (out of scope unless requested).
- Enabling event-default (OQ-A, separate).

## Safety checks

- **DO NOT START until task 09 records OQ-B and task 10 lands.**
- Reuse the existing render-time evaluator — do not build a parallel one.
- Workspace isolation; `event.templates.manage` for assignment; no `access_key` exposure.
- `ConditionSource` is a **closed union** — extend it explicitly (and the dashboard source list), don't assume auto-pickup.
