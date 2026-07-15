# Domain: Items

## Purpose

Items are event-specific entitlements, credentials, vouchers, passes,
wristbands, tickets, equipment, or other operational resources that can be
assigned to attendees, orders, or operational workflows depending on the item
configuration.

Items are used before the event for planning, partner orders, allocation, and approval. They are used during the event for issuing, downloading, scanning, and operational control.

Items belong to an event.

## 0027 Item-Definition Slice

Spec `0027` implements item definitions only: name, optional description,
category, assignment scope, event-date scope, quantity-limit display mode,
optional total quantity limit, optional guestlist targeting, sort order,
archive/restore, and definition-level permissions/activity. Item presentation
includes item color and item icon.

The current Settings → Items UI is a split settings surface: a left searchable
and filterable item list and a right inline Details/Rules panel. Details edits
name, category, color, icon, and description. The Rules tab currently displays
the stored assignment/rules metadata and remains a placeholder for full rule
editing.

`0027` does not implement assigned item rows, allocation, approval, issuing,
downloads, downloadable item files, portal exposure, briefing-page item
visibility, check-in item behavior, reporting, or a `downloadable` field. The
downloadable/non-downloadable and assigned-item sections below describe the
broader domain direction for later specs unless a current spec explicitly pulls
one of those behaviors into scope.

## Core Concepts

## Item

An item defines something that can be assigned to attendees.

Examples:

- Backstage wristband
- VIP credential
- Parking pass
- Meal voucher
- Forklift
- Two-way radio
- Drink voucher
- Crew badge
- Artist accreditation
- Physical ticket
- Hospitality pass
- Camping pass

In future assignment/download workflows, an item may be configured as
downloadable or non-downloadable. `0027` item definitions do not store that
configuration.

There is no separate informal item type.

## Downloadable Item

A downloadable item is an item where each assigned quantity can produce a downloadable file for the attendee, partner, or internal user.

Examples:

- Physical ticket PDF
- Meal voucher PDF
- Parking pass PDF
- Digital accreditation PDF
- Printable guest pass

Each downloadable assigned item should represent one downloadable unit.

If an attendee has 3 meal vouchers, the attendee should have 3 individual assigned item rows, and each row can have its own downloadable file.

Downloading a downloadable item counts as issuing that item.

## Non-Downloadable Item

A non-downloadable item is an item that is assigned and issued operationally, but does not produce a downloadable file.

Examples:

- Wristband handed out at check-in
- Badge picked up at accreditation
- Crew shirt handed out onsite
- Physical parking card handed out at the desk

Non-downloadable items are issued manually by an authorized internal user, usually during check-in or another operational flow.

## Assigned Item

An assigned item is one individual item row connected to one attendee.

Assigned items are always stored as individual rows in the MVP.

The UI may group assigned items for display.

Example:

- The UI shows 2x Backstage wristband.
- The database stores two assigned item rows.

This keeps approval, issuing, downloading, revocation, and future credential behavior precise per unit.

## Assigned Quantity

Assigned quantity is a UI concept derived from grouped assigned item rows.

The source of truth is individual assigned item records.

Examples:

- 2x Backstage wristband means two assigned item records.
- 3x Meal voucher means three assigned item records.
- 1x Parking pass means one assigned item record.

## Assigned Item Status

Assigned items can have their own status.

Suggested MVP statuses:

- Pending
- Approved
- Declined
- Revoked

Issued state is separate from assigned item status.

## Pending Item

A pending item has been requested or assigned but requires approval.

Pending items should be visible in approval queues, and on the attendee detail
they surface in a pending-review banner above the allocation matrix. The banner
states how many allocations need review and offers a bulk "Approve pending"
action when the attendee is already decided, plus a "Review individually"
affordance that jumps to the first pending cell. A pending attendee's combined
decision lives in the attendee header instead — see
[Attendees domain](attendees.md) §"Combined decision".

Reviewing a pending allocation supports a partial grant: the reviewer sets an
approve quantity (default = the full pending count); confirming approves that
many pending unit records and declines the remainder, fully resolving the
request. The UI states the split explicitly ("Approve X · decline Y").

## Approved Item

An approved item has been accepted and can be issued or downloaded depending on item configuration.

Approved downloadable items can be downloaded if all other access rules allow it.

Approved non-downloadable items can be issued manually.

## Declined Item

A declined item request has been rejected.

Declined items should remain traceable for activity history and reporting.

Declined items can be reactivated (declined → approved): when an allocation's
approved quantity is later raised, previously declined unit records are
restored — oldest first — before any new records are created. Reactivation
reuses the same unit record, so its identity (and any future per-unit
credential attached to it, e.g. a ticket barcode from a ticket provider)
survives the decline + re-grant cycle. Declined records are never issued, so
reactivation cannot resurrect issued state.

## Revoked Item

A revoked item was previously assigned or approved but has been withdrawn before being issued.

Revoked items should remain traceable.

Issued items should not be revoked silently.

Revoked items can be reactivated (revoked → approved) under the same
quantity-increase rule as declined items, and can also be restored to pending
(revoked → pending) via the explicit restore action.

## Issued Item

An issued item is an assigned item that has been fulfilled.

For downloadable items, downloading counts as issuing.

For non-downloadable items, issuing usually happens manually during check-in.

Issued state should be represented separately from item status.

Suggested issuing fields on the assigned item record:

- `issued_at`
- `issued_by_actor_type`
- `issued_by_actor_id`
- `issue_source`

`issue_source` values:

- `check_in`
- `internal`
- `portal_download`
- `briefing_page_download`

## Download

A download is the action of retrieving the file for a downloadable assigned item.

For MVP, a successful download marks the assigned item as issued.

In future versions, download and scan validation may become separate concepts.

## Item File

An item file is the downloadable file generated or provided for a downloadable assigned item.

For MVP, the file may be generated by Runsheet or linked to a simple generated PDF flow.

Later, the file and its QR code or barcode may come from a dedicated credentials system.

## QR Code or Barcode

Downloadable items may contain a QR code or barcode.

For MVP, QR or barcode behavior does not require integration with a credentials database.

Later, QR or barcode values should be fetched from or synchronized with a credentials database.

The documentation should preserve this future direction without requiring it for the MVP.

## Item Icon

An item can have an optional icon.

`icon` is stored as a nullable string key from the curated icon set in MVP.
`0027` accepts trimmed keys matching `^[a-z][a-z0-9-]{0,39}$`; arbitrary icon
uploads or third-party icon libraries are future. The icon helps users identify
the item in settings, attendee views, order portals, check-in, and reports.

## Item Color

An item can have an optional color.

`color` is stored as a nullable normalized hex value in MVP. `0027` accepts
`#RGB` or `#RRGGBB`, normalizes to uppercase `#RRGGBB`, and treats empty input
as null. The UI is free to suggest a default palette, but the stored value is
not constrained to a palette. Color is a presentation setting and does not
affect permissions, approval, issuing, allocation, or reporting logic.

## Item Definition Status

`0027` item definitions can be active or archived. Archiving hides the
definition from normal active lists without hard-deleting historical
configuration or activity. Restoring an archived item makes it active again.

Hard delete remains administrative cleanup only and is not an MVP product
action.

## Event Date Scope

An item can optionally be limited to specific event dates.

Examples:

- Parking pass valid only for Show 1.
- Meal voucher valid for Show 1 and Show 2.
- VIP credential valid for the whole event.
- Crew shirt not limited to a specific event date.

If an item is limited to event dates, assignments and allocations should respect those dates.

Event date scope should reference event date records.

## Allocation

Allocation defines how many item units are available to a partner order.

Allocations should work with individual assigned item rows.

The UI may show grouped quantities, but the system should create or update individual rows as needed.

## Ownership and Boundaries

## Event Boundary

Items belong to one event.

An item cannot be assigned to attendees from another event.

An item cannot be allocated to orders from another event.

## Workspace Boundary

Items belong to a workspace indirectly through their event.

Workspace membership and event access determine whether internal users can view or manage items.

## Event Date Boundary

An item can be available for the whole event or limited to one or more event dates.

If an item is date-limited, the selected event dates must belong to the same event as the item.

## Guestlist Boundary

An item can be available to all guestlists in its event or limited to one or
more selected guestlists.

If an item is guestlist-limited, the selected guestlists must belong to the same
event as the item. Cross-event guestlist targeting is never allowed.

## Attendee Boundary

Assigned items belong to an attendee.

The assigned item’s attendee must belong to the same event as the item.

Each assigned item row represents one assigned unit.

## Order Boundary

Items can be allocated to orders.

Partner contacts can request or assign items to attendees through an order portal only if the item is allowed by the order and allocation remains available.

## Portal Boundary

Portal users can only view and request items allowed by their order.

Portal users can only download items where the order, attendee, item, and assigned item state allow it.

Portal access must not expose items from unrelated events, orders, partners, or attendees.

## Credential Boundary

Future credential data, such as QR code or barcode values, may come from a credentials database.

For MVP, Runsheet should not depend on a separate credentials database.

The item and assigned item model should still be compatible with future credential integration.

## Lifecycle

## Item Creation

An item is created inside an event by a user with permission.

Required initial item-definition data in `0027`:

- Name
- Category
- Event date scope / applies-to mode

Common additional `0027` item-definition data:

- Description
- Icon
- Color
- Event date scope
- Assignment scope
- Quantity limit mode
- Total quantity limit
- Guestlist targeting
- Sort order

Future assignment/download workflows may require additional configuration such
as downloadable behavior, approval behavior, portal visibility, per-date limits,
allocation, or issuing rules. Those are not part of the `0027`
item-definition slice.

## Item Quantity Limit

`0027` item definitions may store a quantity-limit display mode and an optional
item-wide total quantity limit.

`quantity_limit = null` means unlimited. A non-null quantity limit must be a
positive integer and applies across the whole item definition for the event, not
per event date.

`quantity_limit_mode` values:

- `unlimited`: display as unlimited/no limits; `quantity_limit` is null.
- `total`: display the stored `quantity_limit` as a total item-wide limit.
- `per_date`: display that the item is governed per date. Numeric per-date
  limit values are not stored in `0027`; later assignment/rules specs must add
  them before enforcement.

The `0027` limit is availability metadata only. It does not create assigned
item rows, allocate units to orders, reserve stock, issue items, redeem items,
or decrement used quantities. Future assignment/allocation specs must decide
how this definition-level limit interacts with assigned items, order
allocations, per-date allocation, and used/remaining counts.

## Assignment Scope

`0027` item definitions store `assignment_scope` as display/rules metadata:

- `attendees`: attendee assignments.
- `orders`: order workflows.
- `attendees_and_orders`: both attendee and order workflows.
- `operational`: internal operational resources.

This field does not create assignment rows or enforce allocation by itself.
Future assignment, order, portal, and operational workflows must explicitly use
the scope when they implement item allocation and issuing.

## Guestlist Targeting

`0027` item definitions may target all guestlists or selected guestlists within
the same event.

If an item has no guestlist targeting rows, it applies to all guestlists in the
event that are not deleted; a guestlist restored later becomes covered
automatically. If it has one or more targeting rows, it applies only to those
guestlists.

Guestlist targeting is definition availability metadata only. It does not
create attendees, assigned items, order allocations, portal access, approval
rules, or check-in behavior.

## Item Update

An item can be updated by a user with permission.

Typical updates:

- Rename item
- Change description
- Change icon
- Change color
- Change event date scope
- Change quantity limit
- Change guestlist targeting
- Change portal visibility
- Change approval behavior
- Change sort order

Changing downloadable behavior after assigned items exist should be restricted or handled carefully.

## Item Assignment

An item is assigned to an attendee by creating one assigned item row per assigned unit.

Examples:

- Assigning 2 backstage wristbands creates two assigned item rows.
- Assigning 3 meal vouchers creates three assigned item rows.

The UI may group these rows by item and status.

## Item Approval

Assigned items can be approved automatically or manually.

Approval behavior may depend on:

- Internal user permissions
- Order settings
- Item settings
- Event settings

Approval changes assigned item status to Approved.

## Item Decline

An assigned item can be declined.

Declined items remain traceable but should not be issued or downloaded.

## Item Revocation

An assigned item can be revoked before issuing.

Revocation should not silently remove the row.

Issued items should not be revoked unless a specific future reversal process exists.

## Item Issuing

Issuing marks one assigned item row as fulfilled.

For downloadable items, downloading counts as issuing.

For non-downloadable items, an internal user usually issues the item manually.

## Item Download

For downloadable items, each assigned item row can have a downloadable file.

When the file is downloaded successfully, the assigned item is marked as issued.

If repeated download is allowed, the item should remain issued after the first successful download.

## Item Removal

Items should not be hard-deleted if they have assigned item rows, allocations, issued items, downloads, or activity history.

For `0027`, user-facing removal is archive/restore on the item definition.
Future specs that introduce assigned items, allocations, issued items,
downloads, or reporting must preserve historical rows and activity.

## Invariants

- Every item belongs to exactly one event.
- Every item belongs to exactly one workspace indirectly through the event.
- Every item must have a name.
- Future assignment/download specs must explicitly decide how downloadable
  versus non-downloadable behavior is represented; `0027` item definitions do
  not store a downloadable boolean.
- There is no informal item type.
- In future assigned/downloadable workflows, an item can be downloadable or
  non-downloadable.
- An item can have an optional icon.
- An item can have an optional color.
- An item can be available for the whole event.
- An item can optionally be limited to specific event dates.
- Event date scope must reference event dates belonging to the same event.
- An item can be available to all guestlists in the event.
- An item can optionally be limited to specific guestlists.
- Guestlist targeting must reference guestlists belonging to the same event.
- `0027` item quantity limits are item-wide across the event, nullable for
  unlimited, and not per-date limits.
- When assigned-item workflows ship, assigned items are stored as individual
  rows.
- One assigned item row represents one assigned unit.
- UI grouping must not replace individual assigned item rows as the source of truth.
- An assigned item belongs to exactly one attendee.
- The assigned item attendee must belong to the same event as the item.
- An assigned item's event date, when set, must be one of the attendee's selected event dates (see [Attendees domain](attendees.md)).
- A downloadable assigned item can have one downloadable file.
- For downloadable items, downloading counts as issuing.
- Issued items must not be silently removed.
- An item×date cell's approved quantity can never drop below its issued count.
- Reducing approved quantity revokes unissued records (oldest first); it never
  declines, revokes, or deletes issued records.
- Increasing approved quantity reuses declined then revoked records (oldest
  first) before creating new records, preserving record identity.
- Declined items should not be issued or downloaded.
- Revoked items should not be issued or downloaded.
- Portal users can only request or download items allowed by their order.
- Item data must not leak across workspaces.
- Item changes should be auditable.

## Permissions

Item permissions are event-scoped.

A user can view or manage items if:

- The user is authenticated.
- The user has active workspace membership.
- The event belongs to the active workspace.
- The union of the user's workspace role permissions and the event membership role permissions for this event includes the required item permission.

## Suggested Item Permissions

Current item-definition permissions introduced by `0027`:

- item.view
- item.create
- item.update
- item.archive
- item.restore
- item.reorder

Future assigned-item/download permissions:

- item.assign
- item.request
- item.approve
- item.decline
- item.revoke
- item.issue
- item.download
- item.activity.view

Hard delete (`item.delete`) is not an MVP product permission. Hard delete is administrative cleanup only.

## Related Permissions

Item operations often interact with attendee, order, approval, portal, check-in, and report permissions.

Examples:

- attendee.view
- attendee.update
- order.view
- order.update
- order.approve
- approval.items.manage
- checkin.view
- checkin.perform
- checkin.items.issue
- report.view
- activity.view

## Access Rules

An internal user can view items if:

- The item belongs to an event in the active workspace.
- The user has event access.
- The user has item view permission.

An internal user can assign items if:

- The user has item assign permission.
- The attendee belongs to the same event as the item.
- The item date scope allows the assignment where relevant.
- Allocation rules allow the assignment where relevant.

An internal user can approve item requests if:

- The user has item approval permission.
- The assigned item belongs to an accessible event.
- The assigned item is Pending.

An internal user can issue items if:

- The user has item issue permission.
- The assigned item belongs to an accessible event.
- The assigned item is Approved.
- The assigned item has not already been issued.

A portal user can request or assign items if:

- The portal token is valid.
- The order allows the item.
- The attendee belongs to the order.
- The order state allows editing.
- The deadline rules allow editing.
- Allocation remains available.
- The item date scope allows the requested date where relevant.

A portal user can download an item if:

- The portal token or briefing access is valid.
- The assigned item belongs to an attendee accessible through that token.
- The item is downloadable.
- The assigned item is Approved.
- The assigned item is not Declined or Revoked.
- Download access is allowed by order, briefing, or event settings.

## Data Model Notes

## Item Record

Suggested fields:

- Id
- Workspace id
- Event id
- Name
- Description
- Category
- Applies-to mode
- Quantity limit
- Icon
- Color
- Sort order
- Status
- Archived at
- Created by user id
- Updated by user id
- Created at
- Updated at
- Deleted at

Workspace id may be stored directly for easier scoping, but event id remains the ownership source.

`0027` item definitions do not include a downloadable boolean. Future
download/assignment specs must define whether that field is added to the item
definition, derived from assigned-item behavior, or modeled elsewhere.

Icon and color are optional presentation fields.

Quantity limit is nullable. Null means unlimited. Non-null values are positive
integers and apply to the item definition across the whole event.

## Item Event Date Scope Record

If item date scope is needed, use a relation between items and event dates.

Suggested fields:

- Id
- Workspace id
- Item id
- Event date id
- Created at

If an item has no item event date scope rows, it is available for the whole event.

If an item has one or more scope rows, it is limited to those event dates.

## Item Guestlist Scope Record

If item guestlist targeting is needed, use a relation between items and
guestlists.

Suggested fields:

- Id
- Workspace id
- Item id
- Guestlist id
- Created at

If an item has no item guestlist scope rows, it is available to all non-deleted
guestlists in the event.

If an item has one or more scope rows, it is limited to those guestlists.

Archive/restore of a guestlist does not remove item targeting. Removing or
hard-deleting a guestlist row should be blocked while item guestlist scope rows
reference it, unless an explicit administrative cleanup also removes the joins.

## Assigned Item Record

Assigned items are future work relative to `0027`. When that workflow ships,
assigned items should be stored as individual rows.

Suggested future fields:

- `id`
- `workspace_id`
- `event_id`
- `attendee_id`
- `item_id`
- `order_id`
- `event_date_id`
- `status`
- `issued_at`
- `issued_by_actor_type`
- `issued_by_actor_id`
- `issue_source`
- `download_file_id`
- `created_at`
- `updated_at`
- `deleted_at`

`order_id` is optional because internally assigned items may not belong to an order.

`event_date_id` is optional and represents the event date the assigned item applies to when relevant. It is set at assignment time when known. There is no separate issue-time date field on the assigned item row; when issuing happens during check-in for a selected event date, the selected date is recorded in activity metadata.

Because downloading a downloadable assigned item counts as issuing it, separate `downloaded_at` / `downloaded_by_*` fields are not modeled in MVP. The first successful download sets `issued_at`, `issued_by_actor_type`, `issued_by_actor_id`, and `issue_source = "portal_download"` or `"briefing_page_download"`. Repeated downloads are allowed and recorded as activity but do not re-issue the item. If a download count is needed later, derive it from activity or introduce a separate metric.

`issue_source` values:

- `check_in`
- `internal`
- `portal_download`
- `briefing_page_download`

See [Attendees domain](attendees.md), [Check-in domain](check-in.md), and [Orders domain](orders.md) for related behaviors.

## Assigned Item Status Field

Suggested statuses:

- Pending
- Approved
- Declined
- Revoked

Issued should not be a status. Issuing is represented by issued at.

## Download File Fields

Download file behavior is future work relative to `0027`.

Downloadable assigned items reference a file through `download_file_id` on the assigned item record. The referenced file must have kind `downloadable_item_file`. The file is event-scoped: its `workspace_id` and `event_id` match the assigned item's event. See the [Files domain](files.md).

The assigned item record does not store file URLs, MIME types, or storage keys. Those are looked up from the file record at read time.

The downloadable item file is generated lazily on first download. If `download_file_id` is empty when a download is requested, the server generates the file, creates the `downloadable_item_file` record, and sets `download_file_id`. Subsequent downloads reuse the same file.

## Future (Out of MVP)

Future credential integration may add:

- Credential id
- QR code value
- Barcode value
- Scan status
- External credential system id
- Credential issued at
- Credential revoked at

These are not required for MVP and should not be implemented without an explicit product decision.

## Important Behaviors

## Creating an Item

When creating an item:

- User must be authenticated.
- User must have active workspace membership.
- User must have access to the event.
- User must have item create permission.
- Event must belong to the active workspace.
- Name must be valid.
- In `0027`, downloadable behavior is not configured.
- Icon and color may be set.
- Event date scope may be selected.
- Activity should be recorded.

## Updating an Item

When updating an item:

- User must have item update permission.
- Item must belong to an accessible event.
- Updated fields must be validated.
- Event date scope must reference event dates from the same event.
- Future changes to downloadable behavior after assigned items exist should be
  restricted or handled carefully.
- Activity should be recorded.

## Assigning Items Internally

When assigning items internally:

- User must have item assign permission.
- Attendee must belong to an accessible event.
- Item must belong to the same event as the attendee.
- Requested quantity must be converted into individual assigned item rows.
- Event date scope must be respected: a non-date-specific item takes no date; a
  date-specific item requires one of its dates. Independently, any event date on an
  assigned item must be one of the **attendee's** selected dates (see [Attendees
  domain](attendees.md) §"Attendee Event Dates") — effectively the intersection of
  the item's dates and the attendee's dates.
- Status should be Pending or Approved based on product rules.
- Activity should be recorded.

Example:

Assigning 2 backstage wristbands creates:

- Assigned item row 1 for backstage wristband
- Assigned item row 2 for backstage wristband

The UI may display this as 2x Backstage wristband.

## Requesting Items Through Portal

When a portal user requests items:

- Portal token must be valid.
- Order must allow item requests.
- Attendee must belong to the order.
- Item must be allowed by the order.
- Allocation must be available.
- Event date scope must be respected.
- Requested quantity must be converted into individual assigned item rows.
- Status should be Pending or Approved based on order settings.
- Activity should be recorded.

## Grouping Assigned Items in UI

The UI may group assigned item rows by:

- Item
- Status
- Event date
- Issued state
- Order

Grouped UI should show counts such as:

- 2x Backstage wristband
- 3x Meal voucher for Show 1
- 1x Parking pass, issued
- 2x Meal voucher, pending

Grouping is only presentation. The backend source of truth remains individual assigned item rows.

## Approving Assigned Items

When approving assigned items:

- User must have item approve permission.
- Assigned items must belong to an accessible event.
- Assigned items should be Pending.
- Status should become Approved.
- Activity should be recorded.

Approval can happen per individual assigned item row or as a grouped bulk action.

## Declining Assigned Items

When declining assigned items:

- User must have item decline permission.
- Assigned items must belong to an accessible event.
- Assigned items should be Pending unless product rules allow otherwise.
- Status should become Declined.
- Activity should be recorded.

Declined items should not be issued or downloaded.

## Revoking Assigned Items

When revoking assigned items:

- User must have item revoke permission.
- Assigned items must belong to an accessible event.
- Assigned items should not already be issued.
- Status should become Revoked.
- Activity should be recorded.

Revoked items should not be issued or downloaded.

## Adjusting Approved Quantity

Reviewing a pending request and changing an already-approved quantity are the
two per-cell operations on an attendee's allocation matrix, where a cell is one
item for one event date (or the not-date-specific "event" column). Each is
composed by the client from the batch status/assign mutations; every mutation
in the composition is individually atomic, receipt-backed (`clientOperationId`),
and row-locked server-side, so a replay or race never double-applies a step.
The client selects which unit records each step targets; the server enforces
the state machine and the issued-copy locks below on every step.

Reviewing a pending request (partial grant): approve the first N pending unit
records (creation order) and decline the remainder, fully resolving the request
(see §"Pending Item").

Setting a cell's approved quantity reconciles the approved unit records to the
target:

- Increase: reuse existing non-approved records before creating new ones —
  oldest declined records first, then oldest revoked records, then create new
  approved records for any remaining shortfall. Reuse (reactivation) keeps the
  same record identity and any future per-unit credential (see §"Declined Item",
  §"Revoked Item").
- Decrease: revoke the oldest unissued approved records. Issued records are
  never revoked, declined, or removed.
- The approved quantity can never drop below the cell's issued count; a lower
  target is clamped to the issued count.

The reuse ordering (declined before revoked, oldest first) is defined in one
place server-side, so it can become credential-aware later — preferring records
that already carry a credential — without any change to the UI or the operation
contract.

## Issuing Non-Downloadable Items

When issuing a non-downloadable item:

- User must have item issue permission.
- Assigned item must belong to an accessible event.
- Item must not be downloadable.
- Assigned item must be Approved.
- Assigned item must not already be issued.
- Issued at should be set.
- Issued by actor should be recorded.
- Issue source should be recorded.
- Activity should be recorded.

## Downloading Downloadable Items

When downloading a downloadable item:

- Actor must have valid download access.
- Item must be downloadable.
- Assigned item must be Approved.
- Assigned item must not be Declined or Revoked.
- The downloadable item file is generated lazily on first download. If `download_file_id` is empty, generate the file, create the `downloadable_item_file` record, and set `download_file_id`. Subsequent downloads reuse the same file.
- First successful download sets `issued_at`, `issued_by_actor_type`, `issued_by_actor_id`, and `issue_source`.
- Activity is recorded for every download.

Internal users with `item.download` may trigger a download on behalf of an attendee. When an internal user triggers the download, `issue_source` is `internal`. Partner contact downloads through an order portal use `issue_source = "portal_download"`; downloads through an attendee briefing page use `issue_source = "briefing_page_download"`.

Repeated downloads:

- Repeated downloads are allowed.
- Repeated downloads do not re-issue the item.
- Each repeated download is recorded as activity (`assigned_item.downloaded`).
- Download count can be derived from activity or stored separately if needed.

## Preventing Duplicate Issuing

Before issuing or downloading:

- Assigned item must be checked for existing issued state.
- If already issued, the system should not create a duplicate issue event unless product rules allow reissue.
- UI should clearly show already issued items.

## Removing Assigned Items

When reducing assigned quantity in UI:

- The system should remove, revoke, or soft-delete individual assigned item rows according to product rules.
- Issued rows must not be removed silently.
- Pending or approved but unissued rows may be revoked or removed depending on history requirements.
- Activity should be recorded.

For MVP, revoking is usually safer than hard deletion once an assigned item has been visible in workflows.

## Item Scope and Event Dates

When an item is limited to event dates:

- Assignments should reference one of the allowed event dates where relevant.
- Order allocation should respect the same event date scope.
- Portal UI should show which dates the item applies to.
- Check-in should show the item’s related event date where useful.
- Reports should be able to summarize usage per event date.

If an item has no date scope, it is available for the whole event.

## Item Scope and Guestlists

When an item is limited to guestlists:

- Assignments should only be created for attendees in one of the allowed
  guestlists.
- Order allocation and portal UI should only expose the item where the order and
  attendee guestlist are allowed.
- Check-in and reports should preserve the item-to-guestlist relationship where
  useful.

If an item has no guestlist scope rows, it is available to all non-deleted
guestlists in the event.

## Item Quantity Limits

When an item has a finite quantity limit:

- Future assignment and allocation workflows should treat it as the maximum
  item-wide quantity available for the event unless a later spec explicitly
  supersedes this with per-date limits.
- `0027` stores and displays the limit but does not enforce used/remaining
  counts because assigned-item and order-allocation rows do not exist yet.

If an item's quantity limit is null, the item is unlimited.

## Item Allocation in Orders

Orders may allocate item quantities.

Allocation may apply to:

- Whole event item quantity
- Item quantity for a specific event date
- Item quantity across multiple event dates

Order allocation should count individual assigned item rows.

The UI may show grouped allocation counts.

## Download File Generation

For MVP, downloadable files may be generated using internal Runsheet logic.

The file should be unique per assigned item row where needed.

Future credential integration may generate or provide the QR code or barcode.

The MVP should not depend on an external credentials database.

## Security Rules

- Never return item data without verifying workspace membership or valid portal access.
- Never return assigned item data without verifying attendee access.
- Never allow items from one event to be assigned to attendees from another event.
- Never allow item event date scope to reference dates from another event.
- Never allow item guestlist targeting to reference guestlists from another
  event.
- Never allow portal users to request items outside their order allocation.
- Never allow portal users to download items outside their order or briefing access.
- Never issue declined or revoked items.
- Never silently remove issued items.
- Never treat UI grouped quantities as the source of truth.
- Never rely only on frontend validation.
- Item changes, approvals, revocations, downloads, and issuing should be auditable.

## Activity Log

Current `0027` item-definition activity entries:

- Item created
- Item updated
- Item archived
- Item restored
- Items reordered

Future assigned-item/download activity entries:

- Assigned item created
- Assigned item requested through portal
- Assigned item approved
- Assigned item declined
- Assigned item revoked
- Assigned item issued
- Downloadable item downloaded
- Download file generated
- Assigned item removed
- Assigned item quantity changed in UI

Activity should include:

- Actor
- Workspace
- Event
- Event date where applicable
- Item
- Assigned item where applicable
- Attendee where applicable
- Order where applicable
- Partner where applicable
- Action type
- Timestamp
- Relevant metadata

## Open Questions

- Future: Should non-downloadable issued items be reversible beyond the existing revoke-issued flow?
- Future: How should assigned-item/order-allocation workflows consume and
  enforce `0027` item-wide quantity limits, especially if per-date limits are
  introduced later?
- Future: Should future credentials integration own QR and barcode values fully?
- Future: Should scanned QR or barcode validation be part of a later credentials domain?
