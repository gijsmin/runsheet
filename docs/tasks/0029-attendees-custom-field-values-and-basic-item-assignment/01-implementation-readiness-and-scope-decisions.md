# 01. Implementation readiness and scope decisions

Status: **not started**

## Spec Section

[0029 §Decisions Applied](../../specs/0029-attendees-custom-field-values-and-basic-item-assignment.md),
§Open Questions, §UI Notes, §Validation Rules.

## Goal

Record the implementation-affecting **assumptions and recommended defaults** that
the downstream tasks depend on, so the implementer never has to make a product or
design decision mid-build. Spec `0029` is still `draft`, so these are framed as
**assumptions to confirm**, not resolved decisions.

## Dependencies

- None (first task).

## Scope

This task produces written decisions/notes inside this task file only.

- Capture the five spec **open questions** with the recommended default for each
  (see the table below). All are non-blocking.
- Capture the **planning decisions surfaced during design/repo validation**:
  - **Tab set.** The detail designs (`docs/designs/attendees/screens/detail.html`)
    show **4** tabs — Overview / Items / Notes / Activity. The spec §UI Notes lists
    **6** — Details / Fields / Items / Notes / Related / Activity. "Fields" and
    "Related" have **no design asset**. Locked default: **follow the 4-tab
    design** — fold custom-field values and related attendees into the
    Overview/Details tab, with no standalone Fields or Related tab in `0029`.
    Adding standalone Fields/Related tabs requires design sign-off and a task-doc
    amendment before implementation.
  - **Activity-tab API.** Today's only activity query is
    `workspaceActivity(workspaceId, …)` (`apps/api/schema/activity.schema.graphql`),
    which has **no target filtering**. Recommended default: add a target-filtered
    `attendeeActivity(attendeeId: ID!, first, after): ActivityConnection!` query
    gated by both `event.activity.view` and `attendee.activity.view` (Task 05/06).
    The Activity tab must not be stubbed in `0029`.
  - **Guestlist move + unsatisfied required fields.** The spec both surfaces
    incomplete attendees and requires valid required fields on guestlist change
    (spec §Validation Rules). Recommended default: **reject the move** when the
    target guestlist's required active fields would be unsatisfied; non-required
    values are preserved/hidden.
  - **Status surface.** Render only `pending` / `approved` / `declined`. The shared
    `StatusCircle` (`packages/ui/src/components/data-display/status-circle.tsx`)
    also defines `issued` / `checked-in`; those are future and must not appear.
- Record the **scope exclusions** the designs tempt but 0029 forbids: the
  `IssuedItemRow` component and any issue / check-in / allocation / batch / export
  UI; the **assigned-items status boundary** (the enum stores
  `pending|approved|declined|revoked` for forward-compat, but 0029 only ever
  creates `approved` rows and soft-deletes on remove — no request/approval/
  revocation flow in API, UI, or tests); and the **deferred columns / order
  linkage** (`attendees.order_id`, `assigned_items.order_id`, briefing columns).
- Record the **design gaps** that need human clarification before the affected UI
  task: create/edit attendee form and explicit error/access-limited/
  archived-read-only states (all reuse existing dashboard primitives; no new
  visual pattern). Standalone Fields/Related tabs are not gaps in `0029`; they are
  explicitly out of scope unless design sign-off changes this task.
- Confirm the **verified UI architecture** the surface must use: `WorkspaceDetailLayout`
  (list+detail container) + `WorkspacePaneBody/Footer/Topbar` + `DataTable`
  (+ `DataTable.EmptyState`/`ErrorState`) + `WorkspaceListSearchAndTabs` +
  `DrawerTabLink`, mirroring `apps/dashboard/src/modules/workspaces/members/`.

## Non-scope

- **Any code.**
- **Any edit to the spec or domain docs.** Promoting `0029` `draft → approved` and
  aligning `docs/domains/*` are a **separate, human-approved step outside this task
  plan** and must not be performed as part of executing this task.

## Implementation Notes

- Treat this as the readiness gate: a human reviewer confirms the recommended
  defaults (or overrides them) before Task 02 begins. Until then, the defaults
  here are what the downstream task files assume.
- Where a decision changes a downstream task (tab set → 12/13; activity API →
  05/06/13; guestlist-move rule → 07/15), this file is the single source the
  implementer cites.

## Open questions and recommended defaults

| Open question | Blocks? | Task(s) | Recommended default |
|---|---|---|---|
| Briefing columns deferred | No | 03, 16 | No briefing columns; future Briefing spec owns them |
| Custom-field value actor columns | No | 03 | Use `*_by_user_id`; `0033` may rename |
| Assigned-item minimal subset | No | 02, 08 | Internal assign → `approved`, remove → soft-delete; full enum stored |
| Per-guestlist required email | No | 02, 07 | Email optional; per-guestlist flag deferred |
| Attendee plan limit (soft) | No | 07, 14 | Not enforced; stub stays no-op |
| Tab set (design 4 vs spec 6) | Blocks 12, 13 | 01, 12, 13 | Follow the 4-tab design; values + related attendees live in Overview |
| Activity-tab API | Blocks 13; gates 05/06 | 01, 05, 06, 13 | Add `attendeeActivity(attendeeId,…)`; no stub |
| Guestlist move + required fields | Blocks 07 | 01, 07, 15 | Reject the move when required fields unsatisfied |
| Status surface | No | 10, 12, 15 | Only `pending`/`approved`/`declined` |

## Likely Files / Modules

- This task file only. No repository code or docs are changed.

## Acceptance Criteria

- [ ] All five spec open questions recorded with a recommended default.
- [ ] Tab-set, activity-API, guestlist-move, and status-surface decisions recorded
      with a recommended default and the tasks they affect.
- [ ] Scope exclusions (IssuedItemRow/issuing/check-in/allocation/batch/export,
      assigned-items status boundary, deferred columns/order linkage) recorded.
- [ ] Design gaps (create/edit form, error/access-limited states) recorded as items
      to clarify before the affected UI task.
- [ ] Verified UI architecture (WorkspaceDetailLayout + WorkspacePane* + DataTable +
      WorkspaceListSearchAndTabs + DrawerTabLink) confirmed.
- [ ] Reviewer has confirmed (or overridden) the recommended defaults.
- [ ] No spec, domain-doc, or code files changed by this task.

## Test Expectations

- None (decisions/documentation only).

## Validation

- Manual review of this file by a human; no commands.

## Permission / Security Notes

- Confirms the event-scoped authorization model (`requireEventPermission`) and the
  per-field read permissions that Task 06 enforces. No enforcement happens here.

## Activity Logging Notes

- Confirms the 14 activity types and the no-free-text/secret metadata rule that
  Task 04 implements. No activity is recorded here.

## Handoff Notes

- Task 02 reads the enum/validator decisions; Tasks 05/06 read the activity-API
  decision; Task 07 reads the guestlist-move rule; Tasks 10/12/13 read the tab-set
  and status-surface decisions.
