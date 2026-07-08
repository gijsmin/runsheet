# Domain: Attendees

## Purpose

An attendee is a person registered for an event.

Attendees are the central operational records in Runsheet. Most event workflows revolve around attendees: guestlist management, partner order submissions, attendee fields, item assignment, approvals, personalized briefing pages, check-in, reporting, and activity history.

Attendees belong to an event and are placed in a guestlist.

## Core Concepts

## Attendee

An attendee represents one person in one event.

Examples:

- Guest
- Artist
- Artist entourage member
- Crew member
- Volunteer
- Security staff
- Press contact
- Sponsor representative
- Supplier contact

An attendee can be created internally by a workspace user or externally through an order portal.

## Name

Name is the primary required identity field for an attendee.

The MVP uses a single name field.

Name is always required when an attendee is created through normal internal or portal flows.

Examples:

- Jane Doe
- John Smith
- The Artist
- Crew Member 12

## Email

Email is an optional core attendee field.

Whether email is required is controlled by guestlist settings.

Email is not a custom field because it is commonly used for attendee communication, briefing links, and identity matching.

Email uniqueness is not enforced for attendees in MVP. Soft duplicate detection is a future capability.

## Display ID

Each attendee has a human-readable display ID rendered as `${guestlist.code_prefix}-${attendee.display_number}`.

Examples:

- `CRW-1`
- `GST-42`
- `ART-19283`

Rules:

- `display_number` is stored on the attendee.
- `display_number` increments per event, not per guestlist.
- `display_number` is unique per event.
- There is no zero-padding and no fixed width.
- The rendered string is **not stored**. It is derived from `display_number` on the attendee and `code_prefix` on the attendee's current guestlist.
- When an attendee moves between guestlists, the rendered prefix changes (it follows the new guestlist), but `display_number` stays the same.
- Lookup by display ID parses on the last hyphen and resolves the attendee by `(event_id, display_number)`. The prefix is informational; entering an old prefix for a moved attendee still resolves the same attendee.

See [Guestlists domain](guestlists.md) for `code_prefix` rules and editing behavior.

## Guestlist

Every attendee is placed in one guestlist.

The guestlist determines:

- Which attendee fields are required
- Which custom fields are visible
- Which custom fields are relevant
- Which custom fields are sticky
- Which portal rules apply through orders
- Which check-in information is shown

Moving an attendee to another guestlist preserves existing custom field values, but values for fields that do not belong to the new guestlist are hidden in normal views.

## Attendee Event Dates

An attendee can be linked to one or more of the event's dates. `attendee_dates`
defines when an attendee is expected or allowed to participate. It is independent
from item assignment, but item assignment may not reference a date outside the
attendee's selected dates.

An attendee is still a single person/record — dates are a set on the attendee, not
duplicated attendee rows per date.

Selection rules (enforced server-side at create and edit):

- An event with **no dates** → the attendee has no event dates.
- An event with **exactly one date** → that date is auto-assigned (the UI hides the
  picker).
- An event with **two or more dates** → at least one date must be selected.

Selected dates must belong to the attendee's event. Existing attendees (created
before this model) are backfilled to the event's show days, falling back to all
event dates when the event has no show day. See [Items domain](items.md) for how
item availability follows the attendee's selected dates, and the [Events
domain](events.md) for the event-date model and show days.

The assigned-items matrix follows the same mode: a **single-date** event collapses to
one `Quantity` column (no date split), while a **multi-date** event shows the
`EVENT / No date` column plus one column per selected attendee date. In multi-date
events the UI prevents removing the last selected date, and the backend blocks removing
a date that still has active assigned items (`ATTENDEE_DATE_HAS_ASSIGNED_ITEMS`). See
[Event-date behavior](../product/event-date-behavior.md) for the full cross-surface rules.

## Attendee Field Requirement

Field requirements are controlled by the guestlist.

Requirements can apply to:

- Core fields, such as email
- Custom fields

Name is always required.

Email can be required or optional depending on the guestlist configuration.

Custom fields can be required or optional depending on the custom field configuration.

## Custom Field Value

A custom field value stores guestlist-specific attendee information.

Examples:

- Company
- Role
- Arrival day
- License plate
- Dietary notes
- T-shirt size
- Call time
- Hotel
- Publication

Custom field values are configured through the guestlist’s custom fields.

## Sticky Field

A sticky field is a custom field marked as important.

Sticky fields should be shown prominently in attendee views and check-in where relevant.

Sticky is a boolean property on the custom field.

## Attendee Status

Attendee status describes the approval state of the attendee.

Suggested MVP statuses:

- Pending
- Approved
- Declined

Check-in state should be represented separately from attendee status.

Item issuing should be represented separately from attendee status.

## Pending

Pending means the attendee requires review before being accepted for the event.

Pending attendees should be visible in approval queues.

Portal-submitted attendees may become pending depending on order settings.

Internal attendees may become pending depending on guestlist or event settings.

## Approved

Approved means the attendee has been accepted for the event.

Approved attendees can generally be used in briefing and check-in flows, depending on product rules.

Attendees may be approved automatically or manually.

## Declined

Declined means the attendee was rejected.

Declined attendees should remain traceable for activity history and reporting.

Declined attendees should generally not be available for normal check-in unless a user with override permission changes the state or product rules allow it.

## Approval State

Approval state is represented by attendee status.

Approval decisions and metadata, such as who approved or declined an attendee and when, should be recorded in activity history rather than duplicated as many columns on the attendee record unless needed for performance or filtering.

## Check-in State

Check-in state describes whether the attendee has been checked in.

Check-in should be represented separately from attendee status.

For MVP, check-in can be stored as a related check-in record rather than many fields directly on the attendee record.

This keeps the attendee model smaller and makes undo check-in cleaner.

## Check-in Record

A check-in record represents a check-in action for an attendee.

It should record who checked the attendee in, when it happened, and whether the check-in was undone.

Undo check-in is included in the MVP.

A check-in record makes it possible to preserve history while still showing the current check-in state.

## Assigned Item

An assigned item is an item connected to an attendee.

An attendee can have multiple quantities of the same item.

Examples:

- 1x VIP credential
- 2x Parking pass
- 3x Meal voucher
- 2x Backstage wristband

Items can be pending, approved, declined, revoked, or issued depending on the item assignment workflow.

Item assignment and issuing are described in the items domain.

## Related Attendee

A related attendee is a relationship between two attendees.

Examples:

- Plus-one
- Assistant
- Driver
- Parent or guardian
- Group lead
- Artist entourage member
- Interpreter

Related attendees help users understand operational context between people.

## Remark

A remark is internal-only text added by an internal workspace user (the product term for what was previously called an "internal note"; entity `AttendeeRemark`, table `attendee_remarks`).

Remarks are for the event team and must not be visible to portal users or attendees unless a future feature explicitly allows it. They are surfaced only in the attendee detail "Remarks" tab (section title "Remarks"), which is gated by `attendee.remarks.view`; they are never included in briefing pages, communications, exports, the order portal, or any attendee-facing surface. "Notes" is no longer a visible product label for this feature; "remark(s)" is canonical.

Each remark shows its author and the author's workspace-member **title** (job title / team) at read time. The title is display-only metadata resolved from the author's current workspace membership — see `docs/domains/users-roles-and-permissions.md` — and is never stored on the remark. If the author has no title or has left the workspace, the line is omitted.

## Source

The source describes how the attendee entered the system.

MVP sources:

- Internal
- Order portal

Future sources include Import and API. They are not part of MVP.

## Order Origin

If an attendee is submitted through an order portal, the attendee should be connected to the order.

This connection helps answer:

- Which partner submitted the attendee
- Which order created the attendee
- Which portal contact submitted or edited the attendee
- Which allocation rules applied
- Which approval behavior applied

## Briefing Access

An attendee may have access to a personalized briefing page rendered through the guestlist’s briefing template.

Briefing pages are rendered on demand. Attendees do not store rendered briefing pages.

Briefing access is controlled by a per-attendee briefing code. The attendee record stores `briefing_token_hash` directly. Raw briefing codes are not persisted. There is no separate attendee briefing access record in MVP.

A briefing code is issued when the attendee is created. Rendering decides whether the attendee is allowed to view the briefing page based on event, attendee, and product rules. Rotating the briefing code generates a new value, replaces `briefing_token_hash`, and invalidates any previously issued briefing link.

Briefing pages should be scoped to the attendee and event.

Briefing access should not expose unrelated attendees or internal-only data.

See [Briefing Pages domain](briefing-pages.md) for the briefing page rendering flow and [Templates domain](templates.md) for the template model.

## Ownership and Boundaries

## Event Boundary

An attendee belongs to exactly one event.

The event is the parent boundary for attendee access, reporting, check-in, activity, orders, and items.

## Guestlist Boundary

An attendee is placed in one guestlist.

The guestlist determines visible custom fields, sticky fields, and field requirements.

## Workspace Boundary

An attendee belongs to a workspace indirectly through the event.

Workspace membership and event access determine whether an internal user can view or manage the attendee.

## Order Boundary

An attendee may be connected to an order.

Attendees created through an order portal should be connected to the order that submitted them.

Internal users may also create attendees not connected to an order.

## Portal Boundary

Portal users can only view or edit attendees that belong to the order connected to their portal token.

Portal users must not access unrelated attendees in the same event, workspace, partner, or guestlist.

## Item Boundary

Assigned items belong to an attendee.

Item assignment must respect event item configuration, order allocation, approval behavior, and issuing rules.

## Lifecycle

## Internal Attendee Creation

An internal user creates an attendee inside an event.

Required data:

- Event
- Guestlist
- Name

Additional data:

- Email
- Custom field values
- Assigned items
- Remarks
- Related attendees

The attendee status defaults to Approved for internal creation, unless event or guestlist policy explicitly overrides it. Portal submissions default to Pending unless the order's `approval_mode` is auto-approval (see [Orders domain](orders.md)).

## Portal Attendee Creation

A partner contact creates an attendee through an order portal.

Required data depends on:

- Name
- Guestlist settings
- Guestlist required core fields
- Guestlist required custom fields
- Order settings
- Approval settings

The attendee is connected to the order.

The attendee status is set to Pending or Approved based on the order approval behavior.

## Attendee Update

An attendee can be updated by an authorized internal user or by a portal user where the order allows editing.

Updates may include:

- Name
- Email
- Guestlist
- Custom field values
- Assigned items
- Remarks
- Related attendees
- Approval state

Important updates should be recorded in activity history.

## Attendee Approval

An attendee can be approved automatically or manually.

Auto-approval depends on order settings or internal rules.

Manual approval requires a user with approval permission.

Approval metadata should be recorded in activity history.

## Attendee Decline

An attendee can be declined by an authorized user.

Declined attendees should remain visible in history and reports where relevant.

Decline metadata should be recorded in activity history.

## Attendee Move Between Guestlists

An attendee can be moved from one guestlist to another.

When moved:

- Existing custom field values are preserved.
- Values for fields not in the new guestlist are hidden in normal views.
- Values for fields that also exist on the new guestlist remain visible.
- Field requirements for the new guestlist apply.
- Attendee may become incomplete if required values are missing.
- The rendered display ID prefix changes (because it follows the new guestlist's `code_prefix`), but `display_number` stays the same.
- Activity should record the rendered before/after display IDs for clarity.

## Attendee Check-in

An attendee can be checked in by an authorized user.

Check-in should not change attendee status.

Check-in state is stored separately through check-in records.

## Undo Check-in

Undo check-in is included in the MVP.

Undoing check-in should reverse the current check-in state while preserving a traceable record of what happened.

Undoing check-in should not automatically reverse issued items unless explicitly designed in the items or check-in domain.

## Attendee Removal

Attendees are not hard-deleted in normal product usage.

Delete is allowed in MVP, but only for attendees with no meaningful history. If an attendee has activity, assigned items, issued items, order history, or check-in history, they should be Declined instead of removed.

There is no separate attendee archive state in MVP.

Portal users may remove attendees they submitted, while all of the following hold:

- The order state allows editing.
- The order deadline (and `allow_edits_after_submit` setting) allows editing.
- The attendee belongs to the same order as the portal token.

If the attendee has no meaningful history, portal removal deletes the attendee (the row is preserved). If the attendee has activity, issued items, order history, or check-in history, portal removal becomes a Decline instead of a delete.

## Editing After Check-in

Internal users with `attendee.update` may edit attendees after the attendee has been checked in. Check-in does not lock attendee identity, custom field values, notes, or relations. Item issuing and revoke-issued continue to follow their own rules.

## Invariants

- Every attendee belongs to exactly one event.
- Every attendee belongs to exactly one workspace indirectly through the event.
- Every attendee must be placed in exactly one guestlist.
- Every attendee must have a name.
- Email is optional unless required by guestlist settings.
- Email uniqueness is not enforced for attendees in MVP.
- Phone is not a core attendee field in MVP. Use a custom field of type `phone` when needed.
- Attendee identity fields are part of the core model, not custom fields.
- Every attendee has a `display_number` allocated server-side at creation.
- `display_number` is unique per event.
- The rendered display ID is derived from `display_number` and the current guestlist's `code_prefix`. The rendered string is not stored.
- Moving an attendee between guestlists preserves `display_number` and changes the rendered prefix.
- Guestlist settings determine which core fields and custom fields are required.
- Custom field values are preserved when moving attendees between guestlists.
- Custom field values not belonging to the current guestlist are hidden in normal views.
- Sticky custom fields affect presentation only.
- Attendee statuses are Pending, Approved, Declined.
- There is no attendee archive state.
- Check-in state is separate from attendee status.
- Check-in history is represented through check-in records.
- Pending attendees cannot be checked in in MVP.
- Item assignment state is separate from attendee status.
- Attendees created through an order portal should be connected to that order.
- Portal users can only access attendees connected to their order.
- Remarks are not visible to portal users by default.
- A briefing code is issued at attendee creation. Implementations store `briefing_token_hash`, not the raw code.
- Issued items must not be silently removed.
- An attendee in an event with two or more dates must have at least one event date (single-date events auto-assign; zero-date events have none).
- Item assignment may not reference an event date outside the attendee's selected dates.
- Removing an attendee's event date is blocked while an active assigned item is pinned to that date (the user removes the item first; assigned items are never silently revoked).
- Attendee data must not leak across workspaces.
- Delete is allowed only for attendees with no meaningful history (the row is preserved). Attendees with activity, issued items, order history, or check-in history should be Declined instead.
- Important attendee changes should be auditable.

## Permissions

Attendee permissions are event-scoped.

A user can view or manage attendees if:

- The user is authenticated.
- The user has active workspace membership.
- The event belongs to the active workspace.
- The union of the user's workspace role permissions and the event membership role permissions for this event includes the required attendee permission.

## Suggested Attendee Permissions

- attendee.view
- attendee.create
- attendee.update
- attendee.delete
- attendee.restore
- attendee.approve
- attendee.decline
- attendee.change_guestlist
- attendee.remarks.view
- attendee.remarks.manage
- attendee.related.view
- attendee.related.manage
- attendee.activity.view
- attendee.briefing.view
- attendee.briefing.manage

Hard delete (`attendee.delete`) is not an MVP product permission. Hard delete is administrative cleanup only.

## Related Permissions

Attendee operations often interact with guestlist, custom field, item, order, approval, check-in, and reporting permissions.

Examples:

- guestlist.view
- custom_field.values.view
- custom_field.values.update
- item.assign
- item.approve
- item.issue
- order.view
- approval.attendees.manage
- checkin.view
- checkin.perform
- checkin.undo
- report.view
- activity.view

## Access Rules

An internal user can access an attendee if:

- The attendee belongs to an event in the active workspace.
- The user has event access.
- The user has attendee view permission.

An internal user can update an attendee if:

- The user has attendee update permission.
- The attendee belongs to an accessible event.
- The attendee is not locked by event, order, approval, or check-in rules.

A portal user can access an attendee if:

- The portal token is valid.
- The attendee belongs to the order connected to the token.
- The order state allows the requested action.
- The deadline rules allow the requested action.
- The requested fields and items are allowed by the order.

## Data Model Notes

## Attendee Record

The attendee record should stay focused on identity, ownership, status, and current relationships.

Suggested fields:

- `id`
- `workspace_id`
- `event_id`
- `guestlist_id`
- `order_id`
- `source`
- `display_number`
- `name`
- `email`
- `status`
- `briefing_token_hash`
- `briefing_last_opened_at`
- `briefing_open_count`
- `created_at`
- `updated_at`
- `deleted_at`

`workspace_id` may be stored directly for easier scoping, but `event_id` remains the ownership source.

`order_id` is optional because internally created attendees may not belong to an order.

`display_number` is allocated server-side at attendee creation. It is monotonic per event and unique per event. A unique index on `(event_id, display_number)` is required. The rendered display ID is derived at read time from `display_number` and the current guestlist's `code_prefix`; the rendered string is not stored. See the Display ID core concept above.

Briefing code is the product term. The attendee record stores `briefing_token_hash`. Raw briefing codes are generated server-side as exactly 24 base64url characters and shown or sent at most once. They are never persisted. There is no separate attendee briefing access record in MVP — these fields live directly on the attendee.

`briefing_last_opened_at` is updated each time the attendee opens their briefing page. `briefing_open_count` is incremented at the same time.

Detailed actor metadata should generally live in activity history instead of being duplicated on the attendee record.

## Attendee Status Field

Suggested statuses:

- Pending
- Approved
- Declined

Check-in should not be represented as an attendee status.

Issued item state should not be represented as an attendee status.

Draft is not part of the MVP attendee status model.

## Attendee Source Field

MVP sources:

- Internal
- Order portal

Future sources (not part of MVP):

- Import
- API

## Attendee Event Date Record

The `attendee_dates` join links an attendee to an event date.

Fields:

- `id`
- `workspace_id`
- `attendee_id`
- `event_date_id`
- `created_at`

Unique on `(attendee_id, event_date_id)`. Cascades on attendee delete; an event
date cannot be deleted while attendees reference it (preflight-blocked, like item
date scope). No rows means the attendee has no date scope yet, which is only valid
for events that have no dates.

## Attendee Custom Field Value Record

Suggested fields:

- `id`
- `workspace_id`
- `event_id`
- `attendee_id`
- `custom_field_id`
- `value`
- `created_at`
- `updated_at`

Custom field values should remain stored even when the attendee moves to a guestlist where that field is not visible.

Actor metadata for value changes can be stored in activity history.

## Attendee Check-in Record

Suggested fields:

- `id`
- `workspace_id`
- `event_id`
- `event_date_id` (optional)
- `attendee_id`
- `checked_in_at`
- `checked_in_by_user_id`
- `undone_at`
- `undone_by_user_id`
- `created_at`
- `updated_at`

This is the same record described in [Check-in domain](check-in.md). The check-in domain doc is canonical for check-in record fields and behavior.

Check-in has no stations in MVP. There is no `location_id` and no `source` on the check-in record in MVP.

The current check-in state is derived from the latest non-undone check-in record per attendee.

For MVP, only one active check-in record per attendee is allowed.

## Attendee Note Record

Suggested fields:

- `id`
- `workspace_id`
- `event_id`
- `attendee_id`
- `body`
- `created_by_user_id`
- `updated_by_user_id`
- `created_at`
- `updated_at`
- `deleted_at`

Notes are internal by default.

## Related Attendee Record

Suggested fields:

- `id`
- `workspace_id`
- `event_id`
- `attendee_id`
- `related_attendee_id`
- `relation_type`
- `created_by_user_id`
- `created_at`
- `updated_at`

Both attendees should belong to the same event.

## Activity as Metadata Source

Activity history should record detailed state-change metadata.

Examples:

- Who created the attendee
- Who updated the attendee
- Who approved the attendee
- Who declined the attendee
- Who changed the guestlist
- Who updated field values
- Who checked the attendee in
- Who undid check-in

This keeps the attendee record smaller while preserving auditability.

If performance requires denormalized fields later, they can be added intentionally.

## Important Behaviors

## Creating an Attendee Internally

When creating an attendee internally:

- User must be authenticated.
- User must have active workspace membership.
- User must have access to the event.
- User must have attendee create permission.
- Guestlist must belong to the event.
- Name must be provided.
- Email must be provided if required by guestlist settings.
- Event dates must follow the selection rules (single-date events auto-assign; multi-date events require at least one; selected dates must belong to the event).
- Required custom fields should be validated where product rules require it.
- Assigned items should be validated if provided.
- Status should be set to Pending or Approved according to product rules.
- Activity should be recorded.

## Creating an Attendee Through Portal

When creating an attendee through an order portal:

- Portal token must be valid.
- Order must allow attendee submission.
- Deadline rules must allow creation.
- Guestlist must be allowed by the order.
- Attendee allocation must not be exceeded.
- Name must be provided.
- Email must be provided if required by guestlist settings.
- Required custom fields for the guestlist must be valid.
- Requested items must respect order allocation.
- Status should be set to Pending or Approved according to order approval behavior.
- Attendee must be connected to the order.
- Activity should be recorded.

## Updating an Attendee Internally

When updating an attendee internally:

- User must have attendee update permission.
- Attendee must belong to an accessible event.
- Name must remain valid.
- Email must be valid when provided.
- Email must be present if required by guestlist settings.
- Custom field values must match field configuration.
- Field requirement behavior must be enforced according to product rules.
- Event-date changes follow the selection rules; removing a date is blocked while an active assigned item is pinned to it.
- Item changes must respect item permissions and issued item rules.
- Activity should be recorded for important changes.

## Updating an Attendee Through Portal

When updating an attendee through the order portal:

- Portal token must be valid.
- Attendee must belong to the order.
- Order state must allow editing.
- Deadline rules must allow editing.
- Only portal-editable fields may be changed.
- Name must remain valid.
- Email must be valid when provided.
- Email must be present if required by guestlist settings.
- Requested item changes must respect allocation.
- Changes may require approval depending on order settings.
- Activity should be recorded.

## Approving an Attendee

When approving an attendee:

- User must have attendee approval permission.
- Attendee must belong to an accessible event.
- Attendee should be Pending unless product rules allow re-approval.
- Field requirements should be complete unless override is allowed.
- Status should become Approved.
- Activity should record the approval actor and timestamp.

### Combined decision (attendee + pending item allocations)

Approving a pending attendee may include the attendee's pending item
allocations (`approveAttendee(includeItems: true)`): the attendee status change
and the `pending -> approved` transition of every pending assigned item commit
in one transaction. Rules:

- The item part additionally requires `item.approve`; a caller with only
  `attendee.approve` may approve the attendee alone. The dashboard reflects
  this honestly: the button always reads "Approve" (an attendee-level
  decision), with a scope line underneath — "Also approves N pending
  allocations" when the caller can approve items and any are pending, or "Only
  approves attendee · N allocations remain pending" when they cannot. With no
  pending allocations there is no scope line. The UI never promises items it
  will not approve.
- Idempotency: re-approving an already-Approved attendee records no duplicate
  attendee activity, but `includeItems` still resolves any pending allocations
  (recovery from partial/older states).
- Item activity rows share one group id with the decision so the feed reads as
  one review event.
- Approved, issued, revoked, and declined items are never touched.

## Declining an Attendee

When declining an attendee:

- User must have attendee decline permission.
- Attendee must belong to an accessible event.
- Status should become Declined.
- Activity should record the decline actor and timestamp.
- Declined attendees should not normally be available for check-in.
- Decline is confirmed in the dashboard via a dialog that states the scope
  (the attendee and, with `includeItems`, their pending item allocations;
  approved or issued items are never changed).
- The combined-decision rules above apply symmetrically: `declineAttendee`
  with `includeItems: true` declines the attendee's pending item allocations
  in the same transaction, gated by `item.approve`.

## Moving an Attendee Between Guestlists

When moving an attendee between guestlists:

- User must have attendee change guestlist or attendee update permission.
- Source and target guestlists must belong to the same event.
- Attendee guestlist id changes to the target guestlist.
- Existing custom field values must be preserved.
- Custom field values not part of the target guestlist are hidden in normal views.
- Field requirements for the target guestlist apply.
- Missing required fields should be surfaced.
- `display_number` stays unchanged. The rendered display ID prefix changes to follow the target guestlist's `code_prefix`.
- Activity should record the rendered before/after display IDs for clarity.

## Managing Attendee Items

When managing attendee items:

- User or portal actor must be authorized.
- Item must belong to the same event as the attendee.
- Item quantity must be valid.
- Order allocation must be respected where the attendee belongs to an order.
- Approval behavior must be applied.
- Issued items must not be silently removed or reduced.
- Reviewing a pending allocation and adjusting an approved quantity are per-cell
  (item × event date) operations applied atomically server-side — see
  [Items domain](items.md) §"Adjusting Approved Quantity".
- Issuing is not available on attendee detail; issued counts are shown there
  read-only. Issuing an item happens during check-in.
- Activity should be recorded.

## Checking in an Attendee

When checking in an attendee:

- User must have check-in permission.
- User must have access to the event.
- Attendee must belong to the event.
- Attendee must be Approved. Pending attendees cannot be checked in in MVP. If an attendee is Pending, a user with approval permission must approve them first.
- Declined attendees should not be checked in.
- The system should create an active check-in record.
- The system should prevent duplicate active check-ins.
- Activity should be recorded.

## Undoing Check-in

When undoing check-in:

- User must have check-in undo permission.
- User must have access to the event.
- Attendee must already have an active check-in record.
- The active check-in record should be marked undone.
- Undoing check-in should not automatically reverse issued items unless explicitly designed.
- Activity should be recorded.

## Deleting an Attendee

Delete is allowed in MVP only for attendees with no meaningful history. The row is preserved, not hard-deleted.

When deleting an attendee:

- User must have attendee soft delete permission.
- Attendee must belong to an accessible event.
- Attendee must have no activity, no assigned items, no issued items, no order history, and no check-in history. If any of these exist, the attendee should be Declined instead of deleted.
- Attendee should be hidden from normal lists.
- Activity should be recorded.

Hard deletion is not part of MVP. Attendees with meaningful history are Declined rather than removed.

## Restoring an Attendee

When restoring an attendee:

- User must have attendee restore permission.
- Attendee must belong to an accessible event.
- Guestlist must still be valid.
- Field requirements should be checked or surfaced.
- Activity should be recorded.

## Searching and Filtering Attendees

Attendee lists should support:

- Search by name
- Search by email
- Filter by guestlist
- Filter by status
- Filter by check-in state
- Filter by item
- Filter by order
- Filter by partner
- Filter by missing required fields
- Filter by custom field values where useful

Search and filters must respect workspace membership and event access.

## Attendee List

The attendee list should show enough information for fast operational work.

Useful columns:

- Name
- Email
- Guestlist
- Status
- Check-in state
- Sticky custom fields
- Assigned item summary
- Order or partner
- Last updated

Users should be able to open an attendee detail drawer or page from the list.

## Attendee Detail

The attendee detail view should show:

- Name
- Email
- Guestlist
- Status
- Custom fields for current guestlist
- Sticky custom fields prominently
- Assigned items
- Related attendees
- Remarks
- Check-in state
- Briefing access
- Order origin where applicable
- Activity history

Preserved hidden custom field values from previous guestlists should not appear in normal views unless a future advanced history view is introduced.

## Attendees in Orders

Attendees created through an order should show:

- Partner
- Order
- Portal contact where available
- Submission state
- Approval state
- Requested items
- Allocation impact

Order portals should only show attendees connected to the order.

## Attendees in Check-in

Check-in should show:

- Name
- Guestlist
- Status
- Check-in state
- Sticky custom fields
- Assigned items
- Approved items
- Issued items
- Pending items where useful
- Internal warnings where allowed

Check-in should prioritize speed and clarity.

## Attendees in Reports

Reports may summarize attendees by:

- Event
- Guestlist
- Status
- Order
- Partner
- Check-in state
- Item assignment state
- Missing required fields

## Security Rules

- Never return attendee data without verifying workspace membership or valid portal access.
- Never return attendee data without verifying event access for internal users.
- Never allow portal users to access attendees outside their order.
- Never trust attendee id without verifying event and workspace ownership.
- Never allow attendees from one event to be connected to guestlists, items, or orders from another event.
- Never delete custom field values silently when moving guestlists.
- Never silently remove issued items.
- Never rely only on frontend validation.
- Remarks must not be visible to portal users by default.
- Sensitive attendee fields may require additional permissions in the future.
- Attendee changes should be auditable.

## Activity Log

Suggested activity log entries (canonical strings in [activity.md](activity.md)):

- `attendee.created`
- `attendee.submitted` (submitted through portal)
- `attendee.updated`
- `attendee.moved_guestlist`
- `attendee.dates_updated`
- `attendee.approved`
- `attendee.declined`
- `attendee.deleted`
- `attendee.restored`
- `checkin.performed`
- `checkin.undone`
- `attendee.remark_added`
- `attendee.remark_updated`
- `attendee.related_added`
- `attendee.related_removed`
- `attendee.custom_field_value_updated`
- `attendee.briefing_opened`
- `attendee.briefing_code_rotated`

Activity should include:

- Actor
- Workspace
- Event
- Guestlist
- Attendee
- Related order where applicable
- Related partner where applicable
- Action type
- Timestamp
- Relevant metadata

## Open Questions

- Future: Should related attendees support custom relation types?
- Future: Should remarks support mentions or attachments?
- Future: Should preserved hidden custom field values be visible in an advanced history view?
- Future: Should soft duplicate detection be added (and if so, based on name, email, or a combination)?
