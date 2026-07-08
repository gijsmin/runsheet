# Domain: Check-in

## Purpose

Check-in is the live operational flow for verifying attendees, marking attendance, and issuing assigned items during an event.

The check-in interface should be fast, clear, and safe to use under event pressure. It should help staff find the right attendee, verify relevant details, check them in, issue items, and undo mistakes where allowed.

Check-in belongs to an event.

## Core Concepts

## Check-in

Check-in is the act of marking an attendee as present at the event.

Checking in an attendee should create a check-in record.

Check-in state is separate from attendee status.

An attendee can be Approved but not checked in.

An attendee can be checked in without changing their approval status.

## Check-in Record

A check-in record represents a check-in action for one attendee.

It stores when the attendee was checked in, who checked them in, and optionally which event date was selected.

Undo check-in is supported from MVP.

Undoing check-in should mark the active check-in record as undone rather than deleting it.

## Active Check-in

An active check-in is a check-in record that has not been undone.

The current check-in state of an attendee can be derived from whether they have an active check-in record.

At most one active check-in record exists per attendee **per event date** (plus at most one date-less active record); each event date is checked in and undone independently.

## Undo Check-in

Undo check-in reverses the current check-in state of an attendee.

Undo check-in should preserve history.

Undoing check-in should not automatically reverse issued items unless a separate explicit item action is performed.

There is no MVP time limit on undo check-in. Permission (`checkin.undo`) is the only gate. Quick-undo expiry in the UI is a future polish.

## Check-in Date

Check-in can be performed in the context of an event date.

The selected date should come from the event dates model.

Examples:

- Today, Mar 14
- Show 1
- Show 2
- Crew day
- Rehearsal

The check-in interface should support selecting an event date so counts, item issuing, and operational context can be scoped to the correct day.

Standardized contract (see [Event-date behavior](../product/event-date-behavior.md)). The
check-in date is **single-select** — exactly one active date at all times, never a
multi-select. A **single-date** event shows no date selector (all attendees/items are in
scope). A **multi-date** event shows a required single-select active date; the default is
computed by `getDefaultCheckInDateId`: (1) today's event date in the event timezone, else
(2) the first upcoming show day, else (3) the first upcoming event date, else (4) the first
event date. Per-date rosters/counts derive from `attendee_dates` (attendees filtered to those
attending the active date; see [Attendees domain](attendees.md) §"Attendee Event Dates"), and
item issuing for the active date respects both the item's dates and the attendee's dates.

The operational check-in surface is implemented in the dashboard (see §"Dashboard
implementation"); it consumes `getDefaultCheckInDateId` and this contract.

## Check-in Details

Check-in details are the attendee fields shown prominently during check-in.

They should include:

- Core attendee fields
- Sticky custom fields for the attendee’s guestlist
- Relevant item and access information
- Event-date-specific context where useful

Examples:

- Company
- Arrival day
- License plate
- Dietary notes
- Special note
- Valid dates
- Today’s access
- Role
- Shift
- Call time
- Radio

## Assigned Items

Assigned items are item rows connected to the attendee.

The check-in interface should group assigned item rows for display while preserving individual assigned item rows as the source of truth.

Examples:

- 1x VIP credential
- 2x Parking pass
- 4x Meal voucher
- 1x Backstage wristband

## Item Issuing

Item issuing marks assigned item rows as issued.

For non-downloadable items, issuing is usually done manually in check-in.

For downloadable items, downloading counts as issuing and may happen outside check-in.

Item issuing does not require the attendee to be checked in first. The two flows are independent: an attendee can have items issued without an active check-in record, and an attendee can be checked in without any items being issued.

Check-in should clearly show already issued items and remaining unissued items.

Only approved assigned items are directly issuable; pending, declined, and revoked items are not. As a convenience, an operator who holds both item approval and item issuing permission can use a combined **Approve & issue** action, which approves the pending assigned items and then issues them in one step. This is a composition of the existing approve and issue actions and does not change the rule that only approved items are issued. Operators without item approval permission see pending items labelled "Pending approval" and cannot issue them until they are approved.

**Check-in is the only issuing surface.** The attendee detail item surface offers no issue, undo-issue, or approve-&-issue actions — it shows issued counts read-only and owns the review workflow (approve/decline/partial grant) instead. Approve & issue on the check-in page is an operational door-side override ("can I issue this now?"), not the default review path — full review of a pending attendee belongs on the attendee detail (see [Attendees domain](attendees.md) §"Combined decision").

## Issue Remaining

Issue remaining is a grouped UI action that issues all remaining unissued assigned item rows in a group.

Example:

- Meal voucher 3x
- 2 of 3 already issued
- Issue remaining issues the final 1 row

The grouped UI action must operate on individual assigned item rows.

## Issue Quantity

Issue quantity lets a user issue a specific number of remaining assigned item rows from a grouped item.

Example:

- Meal voucher 4x
- User enters 3
- System issues 3 individual assigned item rows

## Issue All Remaining

Issue all remaining applies to all approved, unissued, eligible assigned items for the attendee.

The system should skip assigned items that are pending, declined, revoked, already issued, or not valid for the selected event date.

For an operator who also holds item approval permission, the check-in page surfaces this as **Approve & issue all available**, which additionally approves the in-scope pending assigned items and then issues them. Declined, revoked, already-issued, and not-valid-for-the-active-date items are still skipped, and operators without item approval permission still skip pending items.

## Revoke Issued Quantity

Revoke issued quantity marks a selected number of issued item rows as not issued.

This is useful for correcting mistakes.

The action should be explicit and logged.

Revoke issued quantity should not delete assigned item rows.

## Related Attendees

Related attendees may appear in check-in to show operational relationships.

Examples:

- Plus-one
- Assistant
- Driver
- Parent or guardian
- Artist entourage member
- Group lead

Check-in may show whether related attendees can be checked in, are pending review, declined, or already checked in.

## Recent Check-ins

Recent check-ins show attendees recently checked in during the current event or selected event date context.

This helps staff recover from mistakes and verify recent activity.

## Ownership and Boundaries

## Event Boundary

Check-in belongs to one event.

Check-in records, counts, and item issuing must be scoped to the event.

## Workspace Boundary

Check-in belongs to a workspace indirectly through the event.

Internal users must have active workspace membership and event access to use check-in.

## Event Date Boundary

A check-in action may reference an event date.

The event date must belong to the same event as the attendee.

The selected check-in date should influence daily counts and date-specific item visibility where applicable.

## Attendee Boundary

Check-in operates on attendees in the selected event.

An attendee from another event must not be checked in through the current event’s check-in interface.

## Item Boundary

Item issuing during check-in operates on assigned item rows belonging to the selected attendee.

Items must belong to the same event as the attendee.

Date-scoped items should respect event date configuration.

## Portal Boundary

Check-in is an internal operational flow.

Portal contacts do not perform internal check-in unless they are also workspace members with check-in access.

## Lifecycle

## Opening Check-in

A user opens the check-in interface for an event.

The user selects or confirms:

- Event
- Event date where applicable

Event date selection is required for multi-date events (single-select, exactly one active
date) and hidden for single-date events. The default active date is computed by
`getDefaultCheckInDateId` (see [Event-date behavior](../product/event-date-behavior.md)):

- Today's event date in the event timezone (preferring a show day if several fall on today).
- Else the first upcoming show day.
- Else the first upcoming event date.
- Else the first event date.

Check-in has no stations in MVP.

The interface loads attendees, recent check-ins, counts, and operational filters.

## Searching Attendees

Check-in staff search for attendees by:

- Name
- Email
- Attendee ID (rendered display ID, for example `CRW-42`)
- Guestlist
- Item
- Status
- Custom field values where supported

Searching by Attendee ID:

- Format is `${prefix}-${number}` (no zero-padding, no fixed width).
- Lookup parses on the last hyphen and resolves the attendee by `(event_id, display_number)`.
- The prefix portion is informational. Entering an old prefix for an attendee who has been moved to a different guestlist still resolves the same attendee.

Search should be fast and optimized for live operations. See [Attendees domain](attendees.md) for `display_number` rules and [Guestlists domain](guestlists.md) for `code_prefix` rules.

## Selecting an Attendee

When a staff member selects an attendee, the interface shows:

- Attendee identity
- Guestlist
- Attendee status
- Check-in state
- Check-in details
- Assigned items
- Related attendees
- Warnings or restrictions

## Checking in an Attendee

Checking in an attendee creates an active check-in record.

The record should include:

- Attendee
- Event
- Event date where selected
- User who checked in
- Timestamp

The attendee should immediately appear as checked in in the UI.

## Undoing Check-in

Undoing check-in marks the active check-in record as undone.

The record should include:

- Undone timestamp
- User who undid the check-in

Undoing check-in should not delete the original check-in record.

Undoing check-in should not automatically revoke issued items unless a separate explicit item action is performed.

## Issuing Items

Issuing items during check-in marks assigned item rows as issued.

The UI may allow:

- Issue one item
- Issue selected quantity
- Issue remaining
- Issue all remaining
- Mark issued quantity as not issued

Each action must update individual assigned item rows.

## Leaving Check-in

There is no formal close action in the MVP.

Leaving the check-in interface should not affect check-in records.

Counts and recent activity should remain available.

## Invariants

- Check-in belongs to one event.
- A check-in record belongs to one attendee.
- A check-in record belongs to one event.
- A check-in record may belong to one event date.
- The attendee must belong to the same event as the check-in record.
- The event date, if set, must belong to the same event as the attendee.
- Check-in state is separate from attendee status.
- Undo check-in is supported from MVP.
- Undoing check-in preserves history.
- Undoing check-in does not automatically reverse issued items.
- At most one active check-in record exists per (attendee, event date), plus at most one date-less active record; each date is checked in and undone independently.
- Pending or declined attendees should not be checked in unless product rules allow override.
- Item issuing must operate on individual assigned item rows.
- Grouped item UI must not replace individual assigned item rows as the source of truth.
- Issued items must not be silently removed.
- Marking issued items as not issued must be explicit and logged.
- Check-in data must not leak across workspaces or events.

## Permissions

Check-in permissions are event-scoped.

A user can use check-in if:

- The user is authenticated.
- The user has active workspace membership.
- The event belongs to the active workspace.
- The union of the user's workspace role permissions and the event membership role permissions for this event includes the required check-in permission.

## Suggested Check-in Permissions

- checkin.view
- checkin.perform
- checkin.undo
- checkin.items.view
- checkin.items.issue
- checkin.items.revoke_issued
- checkin.related.view
- checkin.activity.view

## Related Permissions

Check-in often interacts with attendees, items, custom fields, reports, and activity.

Examples:

- attendee.view
- attendee.update
- item.view
- item.issue
- item.download
- item.activity.view
- custom_field.values.view
- report.view
- activity.view

## Access Rules

A user can open check-in if:

- The user has event access.
- The user has checkin.view permission.

A user can check in an attendee if:

- The user has checkin.perform permission.
- The attendee belongs to the event.
- The attendee is Approved. Pending attendees are not check-in eligible in MVP; they must be approved first by a user with approval permission. See [Attendees domain](attendees.md).
- The attendee is not Declined.
- The attendee does not already have an active check-in record for the selected event date.

A user can undo check-in if:

- The user has checkin.undo permission.
- The attendee has an active check-in record.
- The check-in record belongs to an accessible event.

A user can issue items during check-in if:

- The user has checkin.items.issue or item.issue permission.
- The assigned item belongs to the attendee.
- The assigned item belongs to the same event.
- The assigned item is Approved.
- The assigned item has not already been issued.

A user can mark issued items as not issued if:

- The user has checkin.items.revoke_issued permission.
- The assigned item belongs to the attendee.
- The assigned item is currently issued.
- The action is explicitly confirmed where appropriate.

## Data Model Notes

## Check-in Record

Suggested fields:

- `id`
- `workspace_id`
- `event_id`
- `event_date_id`
- `attendee_id`
- `checked_in_at`
- `checked_in_by_user_id`
- `undone_at`
- `undone_by_user_id`
- `created_at`
- `updated_at`

`event_date_id` is optional but should reference an event date from the same event.

The current check-in state can be derived from the latest check-in record where `undone_at` is empty.

Enforce at most one active check-in record per (attendee, event date), plus at most one active date-less record, via partial unique indexes.

## Assigned Item Issuing Fields

Issuing state lives on assigned item rows. See [Items domain](items.md) for the canonical Assigned Item Record.

Suggested assigned item fields related to issuing:

- `issued_at`
- `issued_by_actor_type`
- `issued_by_actor_id`
- `issue_source`

`issue_source` values:

- `check_in`
- `internal`
- `portal_download`
- `briefing_page_download`

`event_date_id` on the assigned item row represents the event date the item applies to (when known). There is no separate issue-time date field; when issuing during check-in for a selected event date, the selected `event_date_id` is recorded in activity metadata.

## Current Check-in State

Current check-in state should be derived, not stored as attendee status.

An attendee is currently checked in if:

- The attendee has an active check-in record.
- The active check-in record has no undone timestamp.

## Check-in Counts

Check-in counts can be derived from check-in records.

Useful counts:

- Checked in today
- Total expected today
- Checked in for selected event date
- Recent check-ins
- Not checked in
- Pending
- Declined

Counts should be scoped by event and optionally by event date.

## Important Behaviors

## Opening the Check-in Interface

When opening check-in:

- User must have checkin.view permission.
- Event must belong to the active workspace.
- User must have event access.
- Selected event date must belong to the event.
- Attendee list should load with operational filters.
- Recent check-ins should load for the selected context where useful.

## Searching in Check-in

Search should support:

- Name
- Email
- Attendee ID
- Guestlist
- Item summary
- Custom field values where supported

Search results should show:

- Attendee name
- Email
- Attendee ID
- Guestlist
- Item summary
- Check-in state
- Status warnings

## Viewing Check-in Details

Check-in details should show:

- Name
- Email
- Attendee ID
- Guestlist
- Attendee status
- Check-in state
- Sticky custom fields
- Relevant custom fields
- Assigned items
- Related attendees
- Operational warnings

The UI should prioritize sticky fields from the attendee’s guestlist.

## Checking in an Attendee

When checking in:

- User must have checkin.perform permission.
- Attendee must belong to the event.
- Attendee must not already have an active check-in record for the selected event date.
- Attendee must be Approved. Pending attendees cannot be checked in in MVP. If the attendee is Pending, a user with approval permission must approve them first.
- Declined attendees are not check-in eligible.
- Check-in record should be created.
- Activity should be recorded.
- UI should show immediate success state.

If quick undo is shown after check-in, it should call the same undo check-in behavior and remain permission-protected.

## Undoing Check-in

When undoing check-in:

- User must have checkin.undo permission.
- Active check-in record must exist.
- Undone at should be set.
- Undone by user id should be set.
- Activity should be recorded.
- UI should immediately show the attendee as not checked in.

Undo check-in should not automatically revoke issued items.

## Issuing One Assigned Item

When issuing one assigned item:

- User must have item issuing permission.
- Assigned item must be Approved.
- Assigned item must not be issued.
- Assigned item must not be Declined or Revoked.
- Issued at should be set.
- Issued by actor should be set.
- Issue source should be Check-in.
- Event date should be stored where available.
- Activity should be recorded.

## Issuing a Quantity

When issuing a quantity from a grouped item:

- User selects or confirms quantity.
- System selects that number of unissued approved assigned item rows.
- System marks each selected row as issued.
- UI updates grouped count.
- Activity should be recorded.

Example:

- Meal voucher 4x
- User issues 3
- System updates 3 individual assigned item rows
- UI shows 3 of 4 issued

## Issuing Remaining Items

When issuing remaining items:

- System finds all approved unissued rows in the group.
- System marks each row as issued.
- Issued rows should record actor, time, source, and event date where available.
- Activity should be recorded.

## Issue All Remaining

Issue all remaining applies to all approved unissued assigned items for the attendee that are eligible in the current check-in context.

The system should skip:

- Pending items
- Declined items
- Revoked items
- Already issued items
- Items not valid for the selected event date where applicable

## Marking Issued Items as Not Issued

When marking issued items as not issued:

- User must have revoke issued permission.
- User must explicitly confirm the action where appropriate.
- User may choose quantity to revoke for grouped items.
- System selects issued assigned item rows.
- System clears or reverses issuing state according to item rules.
- Activity should be recorded.

This action is for correcting mistakes.

It should not delete assigned item rows.

## Handling Downloaded Items

For downloadable items:

- Downloading counts as issuing.
- Downloaded items may already appear as issued in check-in.
- Check-in should not issue an already downloaded item again.
- Marking a downloaded item as not issued is allowed through the explicit revoke-issued action (`checkin.items.revoke_issued`). The same revoke-issued flow applies to both downloadable and non-downloadable assigned items.

## Related Attendees in Check-in

Related attendees should show:

- Name
- Relation type
- Attendee ID
- Status
- Check-in eligibility
- Shortcut to open in management where useful

A related attendee may not be check-in eligible if they are pending, declined, or not accessible to the current user.

## Opening in Management

Check-in may offer an action to open the attendee in the regular attendee management interface.

This should require the relevant attendee view or update permission.

## Activity Review

Check-in may provide a shortcut to view activity for the attendee.

This should require activity view permission.

## Security Rules

- Never open check-in without verifying workspace membership and event access.
- Never check in an attendee from another event.
- Never use an event date from another event.
- Never check in an attendee twice for the same event date (one active check-in per attendee per date).
- Never treat attendee status as check-in state.
- Never issue items that are Pending, Declined, Revoked, or already issued.
- Never silently reverse issued items.
- Never let grouped UI actions bypass individual assigned item row rules.
- Never expose internal-only attendee fields unless the user has permission.
- Never expose check-in data across workspaces or events.
- Check-in, undo, issuing, and revoke-issued actions should be auditable.

## Activity Log

Suggested activity log entries (canonical strings in [activity.md](activity.md)):

- `checkin.opened`
- `checkin.performed`
- `checkin.undone`
- `checkin.date_selected`
- `assigned_item.issued` (issued at check-in; the selected `event_date_id` is recorded in metadata)
- `assigned_item.issue_undone`
- `checkin.access_denied`
- `checkin.search_performed` (future, not recorded in MVP)

Activity should include:

- Actor
- Workspace
- Event
- Event date where applicable
- Attendee where applicable
- Item where applicable
- Assigned item where applicable
- Action type
- Timestamp
- Relevant metadata

## Reporting

Check-in reporting should support:

- Checked-in count per event
- Checked-in count per event date
- Not checked-in count
- Pending attendees
- Declined attendees
- Item issuing progress
- Issued item counts
- Recently checked-in attendees

Reports should respect workspace membership, event access, and permissions.

## Dashboard implementation

The live check-in surface is the two-pane page at
`/$workspaceSlug/events/$eventSlug/check-in` (`apps/dashboard/src/modules/check-in`):
a queue on the left and the selected-attendee workspace on the right (mobile shows
the queue, then a full-screen detail).

### Roster query (`Event.checkInRoster`)

A dedicated server-filtered, cursor-paginated query (NOT the attendee list query)
backs the queue, so it scales without preloading the roster. Filters: `search`
(name / email / display id / guestlist name), `guestlistId`, `eventDateId` (active
date), `status`, `checkInState` (`CHECKED_IN` / `NOT_CHECKED_IN` / `ISSUES`), and
`dateScope` (`EVERYONE` / `ATTENDING` / `NOT_ATTENDING`). Rows are lightweight —
identity + guestlist + the active check-in summary + server-derived remark and
active-date item-progress counts (no full assigned-item rows; those load with the
selected attendee's detail query). Keyset order is the grouped attendee order
(status → display number → id), so pagination never skips or duplicates rows.

**Facets.** `CheckInRosterConnection.facets` returns `total`, `checkedIn`,
`notCheckedIn`, `issues`, `attending`, `notAttending` for the current filter
context, each computed excluding its own dimension (check-in-state facets ignore
the active `checkInState`; attendance facets ignore `dateScope`). `facets.total`
excludes both segment dimensions; `connection.totalCount` is the fully-filtered
result count. **"Issues"** = attendee not `APPROVED` (pending/declined) OR any
active assigned item with status `REVOKED` — approved-but-unissued items are NOT
issues.

### UI ↔ API mapping + behavior

- The UI status strip is the route `segment` param (`all|not-in|checked-in|issues`)
  → `checkInState`; the "Showing" chip → `dateScope`. Stable list state (active
  `date`, `q`, `segment`, `showing`, `guestlist`, `selected`) lives in the URL.
- **Check-in is per active date.** Each event date is checked in and undone
  independently (at most one active check-in per attendee per date, plus one
  date-less active record — partial unique indexes back this). `CHECKED_IN` /
  `NOT_CHECKED_IN` and the facets are scoped to the active date. After check-in the
  UI shows "Checked in at HH:MM" for the active date; the singular
  `Attendee.activeCheckIn` returns the most-recent active check-in across dates,
  while `Attendee.checkIns` exposes all active per-date records.
- **Pending = approve-first for check-in only** (backend rejects checking in a pending
  attendee). With approval permission the action bar offers "Approve & check in" (approve →
  check in, two operations: if approval succeeds but check-in fails the attendee
  stays approved); without it, a disabled "Needs approval first". Pending surfaces as an
  "Approval pending" warning, not a hard lock. **Item issuing is independent of attendee
  approval** — it follows each assigned item's own status (the backend `isIssuable` predicate
  checks the item row, not the attendee), so approved items stay issuable while the attendee
  is pending; only item-level status (pending/revoked/declined/already-issued/out-of-date)
  locks a row.
- **Off-active-date** (multi-date) muted in the queue + a warning + a secondary
  "Check in anyway" — the backend accepts the active event date for any same-event
  attendee, so this is a real check-in, not a faked override.
- **Remarks** is the team-remark feed/composer (existing remark API; user-facing
  copy stays "Remarks"). **Related attendees** rows select that attendee in-page.
- **Recent activity** is a session-local strip (check-in / undo / issue / undo-issue
  / remark performed this session); it is not a persisted event feed and starts
  empty on reload.

## Open Questions

- Future: Should a single (attendee, event date) allow multiple concurrent active check-ins for multi-entry scenarios? (Today each date allows one.)
- Future: Should quick undo after check-in expire after a few seconds in the UI?
- Future: Should check-in support QR or barcode scanning?
- Future: Should check-in support offline mode?
- Future: Should check-in support stations or entrances?
- Future: Should check-in details show a limited check-in-specific subset of sticky fields?