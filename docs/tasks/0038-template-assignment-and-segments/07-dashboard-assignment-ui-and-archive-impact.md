# 07. Dashboard assignment UI and archive-impact warning (0038A)

## Objective

Ship a minimal but usable **Templates → Assignments matrix**: per-guestlist briefing template (or
**disabled** opt-out), a resolved/inherited display, and an **archive-impact warning** before archiving
a template would broaden exposure. The **event-default row is visible but disabled + explained** — its
enable action is **not wired** until OQ-A is approved.

## Scope

1. Assignment matrix surface under the Templates module (guestlist rows).
2. Per-guestlist actions: set template, clear, **mark disabled** (opt-out).
3. Resolved/inherited indicator per guestlist.
4. Event-default row rendered **disabled + explained** (no enable action).
5. Archive-impact warning before archiving an assigned template.
6. The old guestlist briefing-template selector is **removed** (task 04); the matrix is the **single** briefing-assignment surface.

## Files likely touched

- `apps/dashboard/src/modules/templates/…` (new matrix surface + gql fragments/hooks).
- `apps/dashboard/src/modules/guestlists/components/guestlist-detail-panel/details-tab-panel.tsx` (old selector **removed** in task 04 — verify no leftover).

## Implementation steps

1. Build the matrix from `templateAssignments(eventId, 'briefing_page')` + guestlists; show each guestlist's set/disabled/inherited state and the **resolved** template.
2. Wire `setTemplateAssignment`/`clearTemplateAssignment` (06) with permission-aware UI (`event.templates.manage`).
3. Render the **event-default row disabled** with an explanatory tooltip ("Event-default briefing is off; enabling is a separate decision"). The enable control is **not rendered/active**.
4. **Archive-impact warning:** when archiving a template assigned to N guestlists/segments, show "Those viewers will fall back to a less-specific template or no briefing" **before** confirming — especially before a guestlist-level archive could expose an enabled event default (cannot happen while OQ-A is off, but the warning is wired for when it is).
5. Verify there is no leftover guestlist briefing selector (removed in task 04) — the matrix is the only assignment surface (no double-source confusion).

## Acceptance criteria

- [ ] Matrix sets/clears/disables a guestlist's `briefing_page` template and shows the resolved/inherited result.
- [ ] **Event-default row is disabled + explained; it cannot be enabled from the UI.**
- [ ] Archive-impact warning fires before archiving an assigned template.
- [ ] The old guestlist briefing selector is **gone**; the matrix is the only briefing-assignment surface.
- [ ] UI is permission-aware (`event.templates.manage`); no raw `access_key` anywhere.

## Tests

- Dashboard tests in task 08 (matrix interactions, disabled event-default row, archive warning; permission-gated rendering).

## Dependencies

- **Depends on:** 06. **Coordinates with:** 04 (old selector removal). **Blocks:** 08.

## Non-goals

- Segment rows / segment assignment UI (0038C, task 11).
- Enabling event-default (OQ-A).

## Safety checks

- **Event-default cannot be enabled** from the dashboard (disabled + explained only).
- Permission-aware rendering; never display or export `access_key`.
- No segment UI; no order/partner UI.
- Archive-impact warning present to prevent surprise broadening of exposure.
