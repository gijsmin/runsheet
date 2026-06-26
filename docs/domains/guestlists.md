# Domain: Guestlists

## Purpose

A guestlist is an event-specific group of attendees.

Guestlists are used to structure attendee operations inside an event. They determine how attendees are grouped, which custom fields are relevant, and which attendee fields are important in operational views.

Guestlists belong to an event.

## Core Concepts

## Guestlist

A guestlist groups attendees by operational purpose.

Examples:

- Guests
- Crew
- Artists
- Press
- VIPs
- Sponsors
- Volunteers
- Security
- Suppliers

A guestlist should help the event team quickly understand who an attendee is, why they are attending, and which operational rules apply.

## Guestlist Slug

A guestlist slug is a unique, URL-safe identifier for the guestlist within an event.

Guestlist names should be unique within an event and should generate a slug.

Examples:

- Guests becomes guests
- Artist Entourage becomes artist-entourage
- VIP Guests becomes vip-guests

The slug can be used for routing, filtering, imports, exports, and stable references where appropriate.

## Guestlist Code Prefix

A guestlist code prefix is the short, editable code used to render the rendered display IDs of attendees in the guestlist.

Dashboard UI labels this value **Display prefix**. `code_prefix` remains the
API/database field name.

Examples:

- Crew → `CRW`
- Guests → `GST`
- Artists → `ART`

Rules:

- `code_prefix` is editable per guestlist.
- `code_prefix` must be unique within the event. Two guestlists in the same event cannot share a prefix.
- Suggested constraints: 1 to 8 characters, letters and digits only, uppercased on save.
- On guestlist creation, the prefix can be auto-suggested from the guestlist name. The user can edit it.
- Changing a guestlist's `code_prefix` changes the rendered display ID of every attendee currently in that guestlist (because the rendered string is derived from `code_prefix` and `display_number`, not stored).

The rendered attendee display ID is `${guestlist.code_prefix}-${attendee.display_number}`. See [Attendees domain](attendees.md) for `display_number` rules and lookup behavior.

Example: an attendee with `display_number = 42` placed in a guestlist with `code_prefix = "CRW"` renders as `CRW-42`. If the Crew guestlist's `code_prefix` is later changed to `STAFF`, the same attendee renders as `STAFF-42`. If the attendee is moved into a Guests guestlist with `code_prefix = "GST"`, the attendee renders as `GST-42`. In all cases the stored `display_number` stays at 42 and remains unique per event.

## Guestlist Configuration

Guestlist configuration defines how attendees in the guestlist are managed.

Configuration may include:

- Guestlist name
- Guestlist slug
- Description
- Color (MVP, optional)
- Sort order
- Custom fields
- Default attendee state
- Briefing template selection
- Order portal availability
- Check-in visibility
- Reporting visibility

Color is the only MVP presentation field for guestlists. It does not affect permissions, validation, allocation, approval, or any other behavior.

## Custom Field

A custom field captures additional attendee data for a guestlist.

Custom fields are configured per guestlist.

Examples:

- Company
- Role
- Arrival day
- License plate
- Dietary notes
- T-shirt size
- Emergency contact
- Booking reference
- Transport details
- Hotel
- Call time
- Artist entourage role
- Publication

Custom fields are described in more detail in the custom fields domain.

## Required Custom Field

A required custom field is a custom field that must be completed where validation applies.

Required is a boolean property on the custom field.

Required fields may be enforced during:

- Internal attendee creation
- Internal attendee editing
- Partner portal attendee submission
- Order submission
- Other validation moments defined by product rules

## Sticky Custom Field

A sticky custom field is a custom field that is shown prominently in important operational views.

Sticky is a boolean property on the custom field.

Dashboard UI labels sticky fields as **Pinned**. `sticky` remains the
API/database field name.

Sticky fields help users see and edit the most important guestlist-specific information quickly.

Sticky fields may be shown in places such as:

- Attendee list
- Attendee detail view
- Attendee create drawer
- Attendee edit drawer
- Check-in interface
- Order portal where applicable

Sticky fields do not create duplicate data. They only affect presentation priority.

## Briefing Template Assignment

A guestlist's briefing template is assigned through `template_assignments` (a guestlist-level `briefing_page` row), not a column on the guestlist. The `guestlists.briefing_template_id` column was removed in 0038A; assignment management lives in the template assignment API (gated by `event.templates.manage`).

The assigned template must be an event template of type `briefing_page` and must belong to the same event as the guestlist.

Briefing resolution follows precedence **guestlist → event-default → none**. A guestlist may **opt out** with a `disabled` assignment (no template, no fall-through). For briefing, the **event-default slot is excluded by default** (gated; see OQ-A in spec 0038) — only the guestlist slot resolves today. See [docs/domains/briefing-pages.md](briefing-pages.md) for the rendering flow and [docs/domains/templates.md](templates.md) for the template model.

If a guestlist has no usable briefing assignment, briefing links are not usable (resolution returns none).

## Attendee

An attendee belongs to an event and is placed in a guestlist.

The attendee’s guestlist determines which custom fields are visible and relevant for that attendee.

An attendee may retain custom field values from a previous guestlist if moved.

## Guestlist Count

A guestlist count shows how many attendees are currently in the guestlist.

Guestlists do not have independent attendee limits in MVP. Attendee allocation is enforced at the order level. Independent per-guestlist attendee limits are a future capability.

Counts may be used in navigation, reports, filters, and event overview summaries.

Useful counts include:

- Total attendees
- Pending attendees
- Approved attendees
- Checked-in attendees
- Declined attendees
- Attendees with missing required fields

## Ownership and Boundaries

## Event Boundary

A guestlist belongs to exactly one event.

Guestlists cannot be shared across events.

If a similar guestlist is needed in another event, it should be created or copied for that event.

## Workspace Boundary

A guestlist belongs to a workspace indirectly through its event.

Workspace membership and event access rules determine whether a user can view or manage a guestlist.

## Attendee Boundary

Attendees belong to one event and are placed in one guestlist.

Moving an attendee to another guestlist changes which guestlist-specific custom fields are visible and relevant.

Moving an attendee does not delete existing custom field values. Values for fields that do not belong to the new guestlist are preserved but not shown in normal guestlist-specific views.

## Order Boundary

Orders can allow partner contacts to submit attendees into one or more guestlists.

The order defines which guestlists are available in the partner portal.

A partner contact must not be able to submit attendees to guestlists that are not allowed by the order.

## Portal Boundary

Guestlist information exposed in the order portal must be limited to what the order allows.

Portal users should only see guestlists, fields, and rules relevant to their order.

## Lifecycle

## Guestlist Creation

A guestlist is created inside an event by a user with permission.

Required initial data:

- Guestlist name

Generated data:

- Guestlist slug

Common additional data:

- Description
- Color
- Sort order
- Initial custom fields

## Guestlist Update

A guestlist can be updated by a user with permission.

Typical updates:

- Rename guestlist
- Regenerate or manually update slug where supported
- Change description
- Change color
- Change sort order
- Add custom fields
- Update custom fields
- Mark custom fields as required
- Mark custom fields as sticky/pinned
- Change visibility settings

Slug editing, when exposed in the dashboard, belongs in an advanced URL slug
flow rather than the primary details form.

## Guestlist Archiving

A guestlist may be archived if it should no longer be used for new attendees but must remain available for historical data.

Archiving should:

- Hide the guestlist from default selection lists.
- Preserve existing attendees.
- Preserve reports and activity.
- Prevent or warn on new attendee creation depending on product rules.

## Guestlist Deletion

Guestlists should not be hard-deleted if they contain attendees, orders, custom field values, or activity history.

If deletion is supported, it should be non-destructive (preserving the row) or only allowed when the guestlist has no dependent data.

A deleted or archived guestlist should not break attendee history.

## Invariants

- Every guestlist belongs to exactly one event.
- Every guestlist belongs to exactly one workspace indirectly through its event.
- Every attendee must be placed in a guestlist.
- A guestlist can have zero or more attendees.
- A guestlist can have zero or more custom fields.
- Custom fields belong to a guestlist unless a future shared field model is introduced.
- Required is a boolean property on a custom field.
- Sticky is a boolean property on a custom field.
- Guestlist names must be unique within an event.
- Guestlist slugs must be unique within an event.
- Guestlist `code_prefix` must be unique within an event.
- Guestlist `code_prefix` is editable per guestlist.
- Guestlist sort order should be stable.
- Guestlist data must not leak across workspaces.
- Portal users can only access guestlists allowed by their order.
- Moving an attendee between guestlists must preserve existing custom field values.
- Custom field values that do not belong to the attendee’s current guestlist are preserved but not visible in normal guestlist-specific views.
- Moving an attendee between guestlists must preserve `display_number`. Only the rendered display ID prefix changes.
- Guestlists with dependent data should not be hard-deleted.
- A guestlist's briefing assignment, if set, must reference a template that belongs to the same event and has type `briefing_page` (enforced via `template_assignments`).

## Permissions

Guestlist permissions are event-scoped.

A user can view or manage guestlists if:

- The user is authenticated.
- The user has active workspace membership.
- The event belongs to the active workspace.
- The union of the user's workspace role permissions and the event membership role permissions for this event includes the required guestlist permission.

## Suggested Guestlist Permissions

- guestlist.view
- guestlist.create
- guestlist.update
- guestlist.archive
- guestlist.restore
- guestlist.reorder
- guestlist.custom_fields.view
- guestlist.custom_fields.manage

Hard delete (`guestlist.delete`) is not an MVP product permission. Hard delete is administrative cleanup only.
Guestlist and custom-field definition activity visibility uses the existing
`event.activity.view` permission.

## Related Permissions

Guestlist operations often interact with attendee, order, and check-in permissions.

Examples:

- attendee.view
- attendee.create
- attendee.update
- attendee.delete
- order.view
- order.update
- checkin.view
- report.view
- activity.view

## Access Rules

A user can access a guestlist if:

- The guestlist belongs to an event in the active workspace.
- The union of the user's workspace role permissions and any event memberships they hold for that event includes `guestlist.view`.

A user can manage guestlist configuration if:

- The union of the user's workspace role permissions and any event memberships they hold for that event includes guestlist update or custom field management permission.

Check-in staff may be able to view guestlist names and attendee data needed for check-in without being able to manage guestlist configuration.

Portal users can access a guestlist only if:

- The order portal token is valid.
- The order belongs to the event.
- The order allows the guestlist.
- The requested action is allowed by the order settings.

## Data Model Notes

## Guestlist Record

Suggested fields:

- `id`
- `workspace_id`
- `event_id`
- `name`
- `slug`
- `code_prefix`
- `description`
- `color`
- `sort_order`
- `status`
- `created_by_user_id`
- `updated_by_user_id`
- `archived_at`
- `deleted_at`
- `created_at`
- `updated_at`

`workspace_id` may be stored directly for easier scoping, but `event_id` remains the ownership source.

`code_prefix` is editable per guestlist and must be unique within the event. See the Guestlist Code Prefix concept above.

`color` is the optional MVP presentation field and does not affect behavior.

Briefing template assignment is **not** a column on the guestlist. The `briefing_template_id` column was removed in 0038A; a guestlist's briefing template is a guestlist-level `briefing_page` row in `template_assignments` (see [Briefing Pages domain](briefing-pages.md)). An event-default slot exists in the model but is **excluded for briefing by default** (gated, OQ-A), so today briefing resolves only via the guestlist assignment.

## Guestlist Status Field

Suggested statuses:

- Active
- Archived

Deletion should be represented separately from status.

## Guestlist Name and Slug

Guestlist names must be unique within an event.

Guestlist slugs must be unique within an event.

Suggested rules:

- Generate slug from name by default.
- Keep slug lowercase.
- Replace spaces and unsupported characters with hyphens.
- Prevent duplicate slugs within the same event.
- Allow suffixing for conflicts only if duplicate names are allowed in a future version.
- Avoid changing slugs automatically after creation if they are used in URLs or saved views.
- If slug editing is supported, validate uniqueness inside the event.

## Guestlist Custom Field Relation

Custom fields are configured per guestlist.

In the MVP, custom fields can be guestlist-specific to reduce complexity.

Suggested custom field fields (see [Custom Fields domain](custom-fields.md) for the canonical record):

- `id`
- `workspace_id`
- `event_id`
- `guestlist_id`
- `label`
- `key`
- `type`
- `required`
- `sticky`
- `sort_order`
- `options`
- `portal_editable`
- `created_at`
- `updated_at`

Required and sticky are simple booleans. Dashboard UI uses "Pinned" for sticky.

A separate sticky-field placement model is not part of the guestlist model unless introduced later.

## Important Behaviors

## Creating a Guestlist

When creating a guestlist:

- User must be authenticated.
- User must have active workspace membership.
- User must have access to the event.
- User must have guestlist create permission.
- Event must belong to the active workspace.
- Guestlist name must be valid.
- Guestlist name must be unique within the event.
- Guestlist slug must be generated from the name.
- Guestlist slug must be unique within the event.
- Guestlist `code_prefix` should be auto-suggested from the guestlist name (uppercased letters from the slug, capped at the canonical 3-character length).
- Guestlist `code_prefix` must be unique within the event.
- Guestlist `code_prefix` must be exactly 3 characters, letters and digits only, uppercased on save.
- Guestlist should receive a stable sort order.
- Activity should be recorded.

## Updating a Guestlist

When updating a guestlist:

- User must have guestlist update permission.
- Guestlist must belong to an event in the active workspace.
- Updated fields must be validated.
- Name changes must preserve uniqueness within the event.
- Slug changes, if allowed, must preserve uniqueness within the event.
- `code_prefix` changes must preserve uniqueness within the event.
- The UI should warn the user that changing `code_prefix` changes the rendered display ID for every attendee currently in the guestlist (because the rendered string is derived, not stored).
- Activity should be recorded for important changes, including before/after `code_prefix` values where applicable.

## Configuring Custom Fields

When configuring custom fields:

- User must have guestlist custom field management permission.
- Guestlist must belong to an accessible event.
- Field labels, keys, and types must be valid.
- Required must be stored as a boolean.
- Sticky must be stored as a boolean.
- Required field changes should consider existing attendees.
- Removing fields should not silently destroy historical values unless explicitly confirmed.
- Activity should be recorded.

## Required Field Behavior

When a custom field is marked required:

- New attendee creation should validate the field where required by product rules.
- Partner portal submission should validate the field where the field is visible and required.
- Order submission may validate all required fields for submitted attendees.
- Existing attendees may become incomplete if the required field has no value.
- The system should make missing required fields visible where relevant.

## Sticky Field Behavior

When a custom field is marked sticky:

- The field should be promoted in important attendee views.
- The field should be available to check-in views where relevant.
- The field should remain part of the normal custom field data model.
- Sticky does not imply required.
- Required does not imply sticky.
- Sticky does not grant extra permissions.
- Sticky does not duplicate field values.

## Moving an Attendee Between Guestlists

When moving an attendee to another guestlist:

- User must have attendee update permission.
- Source and target guestlists must belong to the same event.
- The attendee’s guestlist reference changes to the target guestlist.
- Existing custom field values must be preserved.
- Custom field values for fields not present on the target guestlist should not be shown in normal attendee views.
- Custom field values for fields present on the target guestlist should remain visible.
- The target guestlist’s required fields should be validated according to product rules.
- The attendee may become incomplete if required target fields are missing.
- The system should not silently discard custom field values.
- The attendee's `display_number` stays the same. The rendered display ID prefix changes to follow the target guestlist's `code_prefix`.
- Activity should record the rendered before/after display IDs for clarity.

This allows users to move attendees between guestlists without losing data.

## Archiving a Guestlist

When archiving a guestlist:

- User must have guestlist archive permission.
- Guestlist must belong to an accessible event.
- Existing attendees should remain visible.
- The guestlist should be hidden from default creation or portal selection flows.
- Orders using the guestlist should be handled safely.
- Activity should be recorded.

## Listing Guestlists

When listing guestlists:

- Only guestlists in accessible events should be returned.
- Archived guestlists should be excluded from default lists unless requested.
- Sort order should be stable.
- Names and slugs should be unique within the event.
- Counts should be calculated or cached consistently.

## Guestlist Counts

Guestlist counts should be accurate and scoped to the event.

Counts may include:

- Total attendees
- Pending review
- Approved
- Checked in
- Declined
- Missing required fields

Counts should respect permissions where data visibility differs.

## Guestlists in Navigation

Guestlists may appear under the attendee section in event navigation.

Navigation should show:

- Guestlist name
- Attendee count
- Active selection state
- Optional archived state

## Guestlists in Orders

When an order allows guestlist selection:

- Only allowed guestlists should be shown in the portal.
- Guestlist-specific custom fields should be shown when adding attendees.
- Required fields should be enforced.
- Sticky fields may influence portal layout where applicable.
- Order allocation should still control attendee count and item requests.

## Guestlists in Check-in

Check-in should use guestlists for filtering and context.

Check-in staff should be able to:

- Filter attendees by guestlist.
- See guestlist name on attendee records.
- See sticky custom fields configured on the guestlist.
- Understand whether attendee information is complete enough for check-in.

Check-in staff should not be able to edit guestlist configuration unless they also have the relevant permissions.

## Security Rules

- Never return guestlist data without verifying workspace membership.
- Never return guestlist data without verifying event access.
- Never allow guestlists from one event to be used in another event.
- Never allow duplicate guestlist names within the same event.
- Never allow duplicate guestlist slugs within the same event.
- Never allow portal users to submit attendees to guestlists not allowed by the order.
- Never trust guestlist id without verifying event and workspace ownership.
- Never remove guestlist custom field values silently.
- Guestlist configuration changes should be auditable.
- Check-in visibility does not imply configuration permission.

## Activity Log

Suggested activity log entries:

- Guestlist created
- Guestlist updated
- Guestlist archived
- Guestlist restored
- Custom field created
- Custom field updated
- Custom field archived
- Custom field restored
- Attendee moved between guestlists

Activity should include:

- Actor
- Workspace
- Event
- Guestlist
- Related attendee where applicable
- Action type
- Timestamp
- Relevant metadata

## Open Questions

- Future: Should custom fields become reusable across guestlists?
- Future: Should sticky custom fields support per-view placement?
- Future: Should sticky fields appear in reports and exports?
- Future: Should check-in staff be restrictable to specific guestlists?
- Future: Should event memberships support guestlist-scoped narrowing, or is event-level access enough?
