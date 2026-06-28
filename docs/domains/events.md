# Domain: Events

## Purpose

An event is the main operational context in Runsheet.

It is where attendee management happens.

An event contains guestlists, attendees, custom fields, items, orders, event templates, briefing pages, check-in data, reports, and activity history.

Events belong to a workspace.

## Core Concepts

## Event

An event represents a production, festival, conference, show, dinner, launch, crew operation, or other real-world event where attendees must be managed.

Examples:

- Mainstage Fest 2026
- Amsterdam Tech Summit
- Partner Dinner Rotterdam
- Product Launch Night
- Summer Festival Crew Briefing

## Event Image

An event image is the visual identity for an event.

It can be used in internal event lists, event overview pages, order portals, emails, and personalized briefing pages.

The event image should be supported from the MVP.

Examples:

- Festival artwork
- Event logo
- Event key visual
- Generic generated event image
- Uploaded production image

## Event Date

An event date is a scheduled time window connected to an event. Each event date has a `starts_at` and `ends_at` timestamp and can span any portion of a day (for example 11:00–23:00 on 2026-05-04) or multiple calendar days (for example a build-up window that spans two days).

It may have a name, such as Show 1, Show 2, Build-up, Rehearsal, or Crew day.

It may be marked as a show day.

An event can have one or more event dates. Single-window events have one event date. Multi-window events have several.

Event dates are event-scoped. Every event date belongs to exactly one event.

## Show Day

A show day is an event date that represents an actual public, program, or performance day, as opposed to a setup, build-up, rehearsal, breakdown, or operational day.

Show day is a boolean flag on an event date.

Show days are used to distinguish program days from operational days in event lists, overview pages, briefing pages, portals, and reports.

## Event Schedule

The event schedule is the collection of event dates for an event.

The event schedule is the source of truth for when the event takes place.

The event schedule is important for:

- Event list sorting
- Schedule display states (Upcoming, Current, Past)
- Item availability and item scopes
- Order portals and order deadlines
- Briefing page content
- Check-in operations
- Reporting

## Event Location

The event location describes where the event takes place.

The MVP can support a simple text location.

Future versions may support structured venue data, addresses, maps, stages, areas, or check-in locations.

## Event Status

Event `status` is the stored lifecycle value on the event record.

MVP values:

- `draft`
- `active`
- `archived`

Schedule display states (upcoming, current, past) are derived from `event_dates` at read time when `status` is `active`. Draft and archived override the date-derived display state.

Events should not be hard-deleted in normal product usage. Hard delete is administrative cleanup only. If a delete is needed, it is represented by `deleted_at` and is separate from `status`.

## Event Template

An event template is an event-level reusable content and presentation record.

Event templates are defined in [docs/domains/templates.md](templates.md), which is the authoritative source for the template model.

Event templates belong to an event. They do not belong directly to the workspace.

Event templates have a type. MVP types:

- briefing_page
- order_page
- attendee_email
- order_email

Template content is stored as a strict, typed `TemplateDocument` (Tiptap is the dashboard editor runtime only). See [docs/domains/templates.md](templates.md).

A guestlist's briefing template is assigned through `template_assignments` (a guestlist-level `briefing_page` row). Orders select portal and email templates through their respective template ids. See [docs/domains/guestlists.md](guestlists.md) and [docs/domains/orders.md](orders.md) for selection rules.

## Event Member

An event member is a workspace member with one or more event memberships for the relevant event. A workspace member whose workspace role carries workspace-wide operational event permissions (such as Owner or Admin) is effectively an event member of every event in the workspace via the workspace role alone.

Event memberships connect a workspace member to an event role (system or custom) for a concrete event and are managed through `grantEventMembership` and `revokeEventMembership`. System event roles are global seeded roles; custom event roles are workspace-defined roles with `scope = 'event'`, `is_system = false`.

## System Event Role

A system event role is a seeded role used through event memberships. System event roles in MVP:

- Event Manager (`event_manager`)
- Guestlist Manager (`guestlist_manager`)
- Check-in Staff (`checkin_staff`)
- Viewer (`viewer`)

See [users-roles-and-permissions.md](users-roles-and-permissions.md) for the per-role permission sets. Custom event roles (`scope = 'event'`, `is_system = false`) are also part of MVP and are managed inside their workspace through the generic role-management mutations gated by `workspace.roles.*`.

## Ownership and Boundaries

## Workspace Boundary

An event belongs to exactly one workspace.

All event data is owned by the workspace through the event.

Workspace members can access an event only if they have a workspace membership in the event's workspace and the union of their workspace role permissions and the event membership role permissions for this event supplies the required event permission.

## Event Boundary

The event is the parent boundary for most operational data.

Event-owned data includes:

- Guestlists
- Event dates
- Attendees
- Guestlist custom fields
- Items
- Orders
- Event templates
- Briefing access metadata on attendees and dynamically rendered briefing pages
- Check-in records
- Reports
- Event activity

Briefing pages are rendered on demand from event templates of type `briefing_page`. There is no `briefing_pages` table in MVP.

## Partner Boundary

Partners belong to the workspace, not the event.

An event order references a workspace partner.

This allows a partner to be reused across multiple events.

## Portal Boundary

Portal users do not access the event as workspace members.

A partner contact using an order portal can only access the event information exposed through that specific order portal.

Portal access must not expose unrelated event data.

## Lifecycle

## Draft

Draft is a stored `status` value. Draft means the event is being prepared.

Typical draft behavior:

- Event details can be configured.
- Guestlists can be created.
- Custom fields can be configured.
- Items can be created.
- Event templates can be configured.
- Partners and orders can be prepared.
- Check-in is usually not operational yet.

An event must have at least one event date before it can transition out of draft into active.

## Active

Active is a stored `status` value. Active means the event has been moved out of draft and is treated as operational.

Schedule display states are derived from all `event_dates` (not only show days) while the event is `active`. Comparison uses absolute timestamps:

- Upcoming: `min(event_dates.starts_at) > now()`.
- Current: `min(event_dates.starts_at) <= now() <= max(event_dates.ends_at)`.
- Past: `max(event_dates.ends_at) < now()`.

`is_show_day` is a presentation and operational flag. It does not affect lifecycle boundary derivation.

Typical operational behavior depends on the derived schedule display state:

- Upcoming: attendee management, orders, portal submissions, approvals, and briefing pages.
- Current: check-in and item issuing become operationally important.
- Past: event data, reports, and activity remain visible; mutations may be restricted depending on product rules.

## Archived

Archived is a stored `status` value. Archived means the event is hidden from the main operational flow but retained for history.

Archived events should remain available for reporting and audit history.

Typical archived behavior:

- Event appears in archived filters.
- Event is not shown in default active operational lists.
- Mutations should be restricted.
- Event can potentially be restored if product rules allow it.

## Cancellation

Cancellation should not be a separate event `status` value in the MVP unless a clear product need appears.

For MVP, an event can be archived or marked inactive through status handling rather than introducing both cancelled and archived states.

If cancellation is introduced later, it should have a distinct operational meaning, such as communicating cancellation to partners or attendees.

## Deletion

Events should not be hard-deleted in normal product usage.

Reasons:

- Events contain operational history.
- Events contain attendee data.
- Events contain approval decisions.
- Events contain issued item history.
- Events contain partner order history.
- Events contain activity logs.

If event deletion is supported, it should be non-destructive (the row is preserved).

Deleted events should:

- Be hidden from normal event lists.
- Remain recoverable where allowed.
- Preserve referential integrity.
- Preserve audit and activity history.
- Not expose data to unauthorized users.

Soft-deleted events (`deleted_at IS NOT NULL`) keep reserving their `slug`: the row remains, so `(workspace_id, slug)` stays occupied. Slug-based lookup excludes soft-deleted rows — a soft-deleted slug resolves the same as a missing slug — so a soft-deleted event's slug cannot be reused while the row exists. A slug is freed only by hard delete (administrative cleanup, which removes the row).

## Invariants

- Every event belongs to exactly one workspace.
- Every event should have a name.
- Every event should support an event image from MVP.
- Event image is optional unless product design decides otherwise.
- Every event must have one or more event date records before it is considered operational.
- Every event date belongs to exactly one event.
- Event dates are event-scoped and inherit workspace ownership through the event.
- Event dates for the same event must not overlap in time. Two same-day activities should be modeled as a single event date with a descriptive name, or as adjacent non-overlapping event dates.
- Show day is a boolean flag on the event date.
- At least one show day is not required for MVP.
- Event `status` is stored and is one of `draft`, `active`, `archived`.
- Schedule display states (upcoming, current, past) are derived from `event_dates` when `status` is `active`.
- An event must have at least one event date before it can move out of draft.
- Event timezone is required.
- Event image is optional.
- Archived events are restorable where permissions allow.
- Events should not be hard-deleted in normal product usage. Hard delete is administrative cleanup only.
- Guestlists belong to one event.
- Attendees belong to one event.
- Items belong to one event.
- Orders belong to one event.
- Event templates belong to one event and have a type such as `briefing_page`, `order_page`, `attendee_email`, or `order_email`.
- Briefing pages are event-scoped and rendered on demand. There is no `briefing_pages` table in MVP.
- Check-in data is event-scoped.
- Reports are event-scoped.
- Event activity is event-scoped.
- Partner records are workspace-scoped, not event-scoped.
- Event memberships can only be granted to active workspace members in the same workspace.
- Event memberships with `event_id` set apply only to that event, which must belong to the same workspace as the member.
- `event_memberships.event_id` is required; every event membership applies to exactly one event. Workspace-wide event permissions live on the workspace role.
- Operational event permissions are granted through workspace roles (which apply workspace-wide) and through event memberships (which apply to one event). Owner and Admin workspace roles carry the full operational event permission set. `event.create` is workspace-scoped because no target event exists when creating.
- Portal contacts are not event members unless they also become workspace members.
- Portal access must be scoped through an order, not through general event access.
- All event queries must respect workspace membership and event access rules.

## Permissions

Operational event permissions come from workspace roles (workspace-wide) and event memberships (per-event). `event.create` is workspace-scoped and lives on workspace roles because creating an event has no target event yet. Role management uses `workspace.roles.*` (workspace-scoped) for both workspace and event custom roles.

## Suggested Event Permissions

- event.create (workspace-scoped — sits on workspace roles such as Event Creator)
- event.view (event-scoped via event memberships)
- event.update (event-scoped)
- event.archive (event-scoped)
- event.restore (event-scoped)
- event.delete (event-scoped)
- event.settings.manage (event-scoped)
- event.members.manage (event-scoped — gates `grantEventMembership` / `revokeEventMembership`)
- event.activity.view (event-scoped)

Event image permissions (`event.image.manage`) and event template/report permissions (`event.templates.manage`, `event.reports.view`) are introduced by their respective domain specs and are not part of `0001-core-foundation`.

Hard delete (`event.delete`) is not an MVP product permission. Hard delete is administrative cleanup only.

## Event-Scoped Operational Permissions

Many permissions from other domains are event-scoped because their target data belongs to an event.

Examples:

- guestlist.view
- guestlist.create
- guestlist.update
- guestlist.archive
- guestlist.custom_fields.manage
- attendee.view
- attendee.create
- attendee.update
- attendee.delete
- attendee.notes.manage
- attendee.related.manage
- item.view
- item.create
- item.update
- item.archive
- item.restore
- item.reorder
- order.view
- order.create
- order.update
- order.send
- order.approve
- checkin.view
- checkin.perform
- report.view
- activity.view

Hard delete (`*.delete`) is not an MVP product permission. Hard delete is administrative cleanup only.

## Access Rules

A user can access an event if:

- The user is authenticated.
- The user has an active workspace membership.
- The event belongs to that workspace.
- The union of the workspace role's permissions and the event membership role permissions for this event includes the required event permission.

The workspace creator receives operational event access through the Owner workspace role, which already carries the full set of operational event permissions. Other workspace members rely on their workspace role permissions (workspace-wide) plus any event memberships granted to them (event-specific).

## Data Model Notes

## Event Record

Suggested fields:

- `id`
- `workspace_id`
- `name`
- `slug`
- `description`
- `image_file_id`
- `location`
- `timezone`
- `status`
- `archived_at`
- `deleted_at`
- `created_by`
- `updated_by`
- `created_at`
- `updated_at`

`timezone` is required. `image_file_id` is optional.

`slug` is a text, workspace-unique, human-readable URL identifier for the event (used in dashboard routes such as `/:workspaceSlug/events/:slug`). The UUID `id` stays the canonical identifier and is the only key used for authorization, foreign keys, and lookups; the slug is for routing and readability only and is never an authorization input. Uniqueness is per `(workspace_id, slug)` — events are not globally unique, unlike workspaces. This mirrors the shipped workspace-slug pattern (`apps/api/src/modules/workspaces/workspace/slug.ts`) and the per-event guestlist-slug rules in [docs/domains/guestlists.md](guestlists.md). See [docs/ai/CONVENTIONS.md](../ai/CONVENTIONS.md) for the event-slug normalization and collision convention.

`status` is one of `draft`, `active`, `archived`. Schedule display states (upcoming, current, past) are derived from `event_dates` and are not stored.

`image_file_id` is a nullable foreign key to the files table (see [Files domain](files.md)). The event record does not store image URLs, MIME types, or dimensions; those are looked up from the file record. The referenced file must have kind `event_image`, `workspace_id` matching the event's workspace, and `event_id` matching the event.

The event record should not carry primary schedule fields directly. The event schedule is modeled separately as event date records (see Event Date Record).

## Event Image Fields

The event image is an uploaded file referenced from the event record through `image_file_id`. The event record does not store image URLs, MIME types, dimensions, or any other image-specific fields.

The referenced file must satisfy:

- `files.kind = "event_image"`
- `files.workspace_id = events.workspace_id`
- `files.event_id = events.id`

Image dimensions, MIME type, alt text, and the storage URL are looked up from the [Files domain](files.md) at read time.

Suggested behavior:

- Image is optional.
- Image can be uploaded during event creation or added later.
- Image is replaced by uploading a new file and updating `image_file_id`. The previous file may be deleted as a follow-up step.
- Removing the image clears `image_file_id` but does not delete the event.
- Image access must follow event access rules.
- The same image is rendered in event lists, event overview, order portals, order emails, and briefing pages.

## Event Date Record

Suggested MVP fields:

- Id
- Workspace id
- Event id
- Starts at (timestamptz)
- Ends at (timestamptz)
- Name
- Is show day
- Created by
- Updated by
- Created at
- Updated at

Rules:

- `starts_at` is required (timezone-aware timestamp).
- `ends_at` is required (timezone-aware timestamp) and must be strictly greater than `starts_at`.
- Event dates for the same event must not overlap in time. Two event dates overlap when one's `[starts_at, ends_at)` interval intersects the other's. (Adjacent windows that touch at exactly one instant — one's `ends_at` equals another's `starts_at` — do not overlap.)
- Name is optional.
- Is show day defaults to false.
- Every event date belongs to exactly one event.
- An event date cannot be removed while items (`item_dates`) or attendees (`attendee_dates`) reference it; the removal is blocked with the referencing item/attendee ids until those links are cleared. See [Items domain](items.md) and [Attendees domain](attendees.md).
- Event dates are sorted by `(starts_at, name)`.
- Workspace id is denormalized through the event for query efficiency and access checks; it must always match the event's workspace.
- Past, upcoming, and current display states are derived from the event schedule using absolute timestamps when the event `status` is `active`.

Event date `sort_order` is not part of MVP. Sorting by `(starts_at, name)` is sufficient. A manual `sort_order` field may be reintroduced if a real product need appears later.

## Event Status Field

MVP values for stored `status`:

- `draft`
- `active`
- `archived`

Schedule display states are derived from `event_dates` when `status` is `active`. Comparison uses absolute timestamps:

- Upcoming: `min(event_dates.starts_at) > now()`.
- Current: `min(event_dates.starts_at) <= now() <= max(event_dates.ends_at)`.
- Past: `max(event_dates.ends_at) < now()`.

Transitions:

- `draft → active`: requires at least one event date on the event.
- `active → archived`: archive action.
- `archived → active`: restore action where permissions allow.

Deletion is represented by `deleted_at` and is independent of `status`.

## Event Membership Record

Stored in `event_memberships`. Suggested fields:

- Id
- Workspace id (denormalized; matches both the workspace membership's workspace and the event's workspace)
- Event id (required; references one event)
- Workspace membership id
- Role id (references `roles.id`; must be a role with `scope = 'event'`)
- Created by (nullable; references `users.id`)
- Created at
- Updated at

No `deleted_at`. Revocation removes the row; activity captures history.

Rules:

- `event_memberships.event_id` is required. Every event membership applies to exactly one event.
- The referenced event must belong to the same workspace as the membership and must not be deleted.
- `role_id` must be a role with `scope = 'event'` (system or custom). Roles with `scope = 'workspace'` are rejected.
- Workspace membership must be active.
- Duplicate event memberships for the same `(workspace_membership_id, event_id, role_id)` are rejected. A member can hold multiple distinct event roles for the same event by referencing different `role_id`s.
- There are no all-events event memberships. Workspace-wide event permissions live on the workspace role.
- Grants and revocations are auditable.

## Important Behaviors

## Creating an Event

When creating an event:

- User must be authenticated.
- User must have active workspace membership.
- User must have permission to create events.
- Event must be created in the selected workspace.
- Event name must be valid.
- Event dates are managed as separate event date records. An event may be created without dates, but dates must be added before it can be operational.
- Event timezone should be set.
- When a workspace `default_timezone` exists, the future new-event form pre-fills it. The saved value on the event row is authoritative once persisted.
- Event image may be uploaded or selected.
- Event should start in Draft unless product rules say otherwise.
- Activity should be recorded.

## Updating an Event

When updating an event:

- User must have event update permission. Settings-surface writes also require
  `event.settings.manage`.
- User must have access to the event.
- Event must belong to the active workspace.
- Updated fields must be validated.
- Event dates are added, edited, and removed through their own operations on event date records, not through fields on the event itself.
- Event image updates must follow media rules.
- Activity should be recorded for important changes.

## Managing Event Image

When managing an event image:

- User must have permission to update the event or manage the event image.
- File upload, validation, and storage are handled through the [Files domain](files.md). The uploaded file is created with `kind = "event_image"`, the event's `workspace_id`, and the event's id as `event_id`.
- The event record's `image_file_id` is updated to point at the new file.
- The previous file may be deleted as a follow-up step.
- Image should be available for event list, portal, email, and briefing page presentation where needed; URLs are derived from the file record at read time.

## Managing Event Dates

When managing event dates:

- User must have permission to update the event. Settings-surface date changes
  also require `event.settings.manage`.
- User must have access to the event.
- Event must belong to the active workspace.
- Event dates can be created, updated, and removed. Sort order is not stored in MVP; event dates display sorted by `(starts_at, name)`.
- Updating an event date can change its `starts_at`, `ends_at`, `name`, and `is_show_day`.
- The last event date should not be removable while the event is operational.
- Each event date must belong to its parent event.
- Activity should be recorded for create, update, and remove of event dates.

## Archiving an Event

When archiving an event:

- User must have archive permission.
- Event must belong to the active workspace.
- Event should be hidden from default operational lists.
- Event data should remain available for reports and activity.
- Mutations should be restricted.
- Activity should be recorded.

## Restoring an Archived Event

Restoring an archived event transitions it back to `active`. This is supported in MVP.

- User must have `event.restore` permission.
- Event must have `status = "archived"` and `deleted_at IS NULL`. Deleted events are not restored through this action.
- On success, `status` becomes `active` and `archived_at` is cleared.
- Event should become visible in operational lists again.
- Activity should be recorded (`event.restored`).

## Deleting an Event

Deletion is gated by the `event.delete` permission, not restricted to workspace owners. Any role that holds `event.delete` may delete an event.

- User must have `event.delete` permission.
- Event must belong to the active workspace.
- Event should be hidden from normal lists.
- Event data should remain preserved.
- Related records should not be hard-deleted.
- Activity should be recorded.

`event.restore` (and the `restoreEvent` mutation) only transitions an archived event back to `active`. Deleted events are not restored through a product action in MVP; administrative restoration is a future capability. Once an event has `deleted_at` set, it is immutable from the product surface.

Deletion (which preserves the row) should be used instead of hard deletion.

## Listing Events

When listing events:

- Only events in the active workspace should be returned.
- Event access rules must be applied.
- Listing returns events where the union of the workspace role's permissions and the user's event memberships for that event includes `event.view`. A workspace role carrying `event.view` shows every event in the workspace; otherwise the list is restricted to events where the user holds an event membership.
- Archived events should be excluded from the default view unless requested.
- Deleted events should be excluded from normal results.
- Filters should support relevant event states.

Suggested filters:

- All
- Draft (`status = "draft"`)
- Upcoming (derived from `event_dates` when `status = "active"`)
- Current (derived from `event_dates` when `status = "active"`)
- Past (derived from `event_dates` when `status = "active"`)
- Archived (`status = "archived"`)

Event list rows should reflect the event schedule:

- Single-date events show one event date.
- Multi-date events show a date range or a date count.
- The first and last event date may be used to summarize the schedule.
- Show days may be visually distinguishable from non-show days where useful.

## Viewing an Event

When viewing an event:

- User must have event view permission.
- User must have access to the event.
- Event must belong to the active workspace.
- Event overview should show operational summaries.

Suggested overview summaries:

- Event schedule with all event dates, names, and show day indicators
- Total attendees
- Guestlist counts
- Order status
- Pending review count
- Item allocation and usage
- Check-in progress
- Recent activity

## Managing Event Memberships

When granting an event membership:

- User must have `event.members.manage` for the target scope.
- Target workspace membership must be active and in the same workspace.
- Role must be a role with `scope = 'event'` (system or custom).
- The event must belong to the same workspace and not be deleted.
- The event must not be archived; archived events are read-only for event memberships.
- Reject duplicates per the unique-constraint shapes.
- Grant should be recorded in activity history (`event.membership_granted`).

When revoking an event membership:

- User must have `event.members.manage` for the target scope.
- The event must not be archived; archived events are read-only for event memberships.
- The row is removed.
- Revocation should be recorded in activity history (`event.membership_revoked`).

To change a member's event role on a given scope, revoke and grant a new event membership. There is no update mutation in MVP. Because both halves of the change go through grant + revoke, archived events also block role changes — restore the event first.

Event memberships can be managed from:

- Event settings
- Workspace member detail
- Workspace member management
- Future event membership overview pages

## Event Status Calculation

The product uses a stored `status` with derived schedule display states:

- `status` is stored as `draft`, `active`, or `archived`.
- When `status` is `active`, the schedule display state (upcoming, current, past) is derived from `event_dates` at read time.
- When `status` is `draft` or `archived`, that status overrides the derived schedule display state for presentation.
- `deleted_at` is a separate marker and is independent of `status`.

Examples:

- Event with `status = "draft"` is displayed as Draft regardless of date.
- Event with `status = "archived"` is displayed as Archived regardless of date.
- Event with `status = "active"` is displayed as Upcoming, Current, or Past based on `now()` compared to `event_dates.starts_at` and `event_dates.ends_at`.

## Reports and Activity

Event reports and activity should remain available after the event becomes past or archived.

Archiving should not destroy historical data.

Deletion should hide the event from normal views but should not break audit history.

## Security Rules

- Never return event data without verifying workspace membership.
- Never return event data without applying event access rules.
- Never trust event id without verifying workspace ownership.
- Portal access must never be treated as internal event access.
- Event image access must follow event access rules.
- Deleted events should not appear in normal queries.
- Archived events should not be mutable unless explicitly allowed.
- Check-in staff should not automatically receive event settings access.
- Viewer access should not allow mutations.
- Event membership changes should be auditable.
- The event `slug` is a public identifier and is never an authorization input. Slug-based lookup must always be workspace-scoped and enforce `event.view`. Missing, forbidden, and soft-deleted events are indistinguishable to the caller (all return the same not-found result), so slug lookup never leaks that an event exists. This mirrors the workspace-slug precedent (`apps/api/src/modules/workspaces/workspace/slug.ts`) and the per-event guestlist-slug pattern in [docs/domains/guestlists.md](guestlists.md).

## Activity Log

Suggested activity log entries:

- Event created
- Event updated
- Event image added
- Event image changed
- Event image removed
- Event date added
- Event date updated
- Event date removed
- Event activated
- Event archived
- Event restored
- Event deleted
- Event membership granted
- Event membership revoked
- Event settings changed
- Event template changed

Activity should include:

- Actor
- Workspace
- Event
- Action type
- Timestamp
- Relevant metadata

## Open Questions

- Future: Should event memberships support guestlist-level restrictions?
- Future: Should check-in staff be assignable to specific check-in locations or entrances?
- Future: Should portal-visible event fields be configurable per order portal template?
