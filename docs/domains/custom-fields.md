# Domain: Custom Fields

## Purpose

Custom fields allow an event team to collect guestlist-specific attendee information.

They make Runsheet flexible enough to support different attendee groups without forcing every guestlist into the same fixed data model.

Custom fields are configured per guestlist.

## Core Concepts

## Custom Field

A custom field is an additional attendee field configured for a guestlist.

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

Custom fields belong to a guestlist in the MVP.

## Custom Field Value

A custom field value is the value stored for an attendee for a specific custom field.

The value belongs to:

- Attendee
- Custom field
- Event
- Workspace indirectly through the event

Custom field values should be preserved even when an attendee moves to another guestlist.

If the attendee’s current guestlist does not include that custom field, the value is normally hidden but not deleted.

## Required Field

A required field is a custom field that must be completed when validation applies.

Required is a boolean property on the custom field.

Required does not imply sticky.

## Sticky Field

A sticky field is a custom field shown prominently in important operational views.

Sticky is a boolean property on the custom field.

Dashboard UI labels sticky fields as **Pinned**. `sticky` remains the
API/database field name.

Sticky does not imply required.

Sticky fields may be shown in places such as:

- Attendee list
- Attendee detail view
- Attendee create drawer
- Attendee edit drawer
- Check-in interface
- Order portal where applicable

## Field Type

Field type determines how a value is entered, validated, stored, and displayed.

Supported MVP field types:

- Text
- Long text
- Email
- Phone
- Number
- Date
- Select
- Multi-select
- Checkbox

Phone is available as a custom field type. Phone is not a core attendee field; configure a custom field of type `phone` on the relevant guestlist when phone numbers are needed. See [Attendees domain](attendees.md) for the attendee identity model.

## Field Key

A field key is a stable technical identifier for a custom field.

The key can be generated from the label.

Examples:

- Company becomes company
- Arrival Day becomes arrival_day
- License Plate becomes license_plate

Field keys should be unique within a guestlist.

Field keys are frozen after creation. Renaming the human-readable label is allowed and does not change the stored key. Changing the key would silently invalidate stored values, exports, and downstream integrations and is therefore not allowed.

Field keys are backend/internal identifiers. The MVP dashboard settings screen
must not show field keys in rows or add/edit forms. If generated key allocation
cannot find an available value because similar field names already exist, the
dashboard should present a product-facing duplicate field-name error rather
than exposing key terminology.

## Field Label

A field label is the human-readable name shown to users.

Examples:

- Company
- Arrival day
- License plate
- Dietary notes

Labels should be editable.

Changing a label should not change stored values.

Dashboard UI labels this as **Field name**.

## Field Options

Field options are allowed values for select and multi-select fields.

Examples:

- Arrival day: Friday, Saturday, Sunday
- T-shirt size: XS, S, M, L, XL
- Transport type: Own transport, Shuttle, Taxi, Tour bus

Options should have stable identifiers so that renaming an option does not break existing values.

Option identifiers are backend/internal values. The MVP dashboard options
editor shows option labels only and must not show stable option values.

## Ownership and Boundaries

## Guestlist Boundary

Custom fields belong to one guestlist in the MVP.

A custom field should only be visible for attendees whose current guestlist contains that field.

Values for fields from previous guestlists may still exist but should not be shown in normal guestlist-specific views.

## Event Boundary

A custom field belongs to an event indirectly through its guestlist.

Custom fields cannot be shared across events in the MVP.

## Workspace Boundary

A custom field belongs to a workspace indirectly through its event.

Workspace membership and event access rules determine whether a user can view or manage custom fields.

## Attendee Boundary

Custom field values belong to an attendee and a custom field.

An attendee can have values for fields that are not part of their current guestlist because they may have been moved from another guestlist.

These values should be preserved but hidden in normal views.

## Portal Boundary

Partner portal users can only see and edit custom fields allowed by the order and guestlist configuration.

Portal access must not expose internal-only fields unless product rules explicitly allow it.

## Lifecycle

## Custom Field Creation

A custom field is created inside a guestlist by a user with permission.

Required initial data:

- Label
- Type

Generated or configured data:

- Key
- Required
- Sticky
- Sort order

Optional data:

- Description or help text
- Options
- Default value
- Portal editable (API/database-supported, but hidden from the MVP dashboard settings screen)

## Custom Field Update

A custom field can be updated by a user with permission.

Typical updates:

- Change label
- Change description
- Change required boolean
- Change sticky boolean
- Change sort order
- Change options
- Change portal editability (where a portal-specific UI exposes it)

Field keys are frozen after creation and are not part of typical updates. Field type cannot be changed after values exist in MVP. If a different type is needed, create a new field.

## Custom Field Archiving

A custom field may be archived if it should no longer be shown or used for new attendee data, while preserving existing values.

Archiving should:

- Hide the field from default forms.
- Preserve existing values.
- Preserve historical activity.
- Avoid breaking existing attendees.

## Custom Field Deletion

Custom fields should not be hard-deleted if values exist.

If deletion is supported, it should be non-destructive (preserving the row) or archive behavior.

Deleting a field must not silently delete attendee values unless explicitly confirmed and allowed by product rules.

## Custom Field Value Creation

A value is created when an attendee is created or edited and a value is provided for a custom field.

Values may be created through:

- Internal attendee creation
- Internal attendee editing
- Partner portal submission
- Partner portal editing
- Import flows in the future

## Custom Field Value Update

A value is updated when an authorized actor edits the attendee data.

Updates should validate against the current field type and configuration.

Important updates should be recorded in activity history where useful.

## Invariants

- Every custom field belongs to exactly one guestlist in the MVP.
- Every custom field belongs to exactly one event indirectly through its guestlist.
- Every custom field belongs to exactly one workspace indirectly through its event.
- Every custom field must have a label.
- Every custom field must have a type.
- Every custom field should have a stable key.
- Field keys must be unique within a guestlist.
- Required is a boolean property on the custom field.
- Sticky is a boolean property on the custom field.
- Required does not imply sticky.
- Sticky does not imply required.
- Select and multi-select fields must have options.
- Options should have stable identifiers.
- Custom field values must be preserved when an attendee moves between guestlists.
- Values for fields not in the attendee’s current guestlist are hidden in normal views, not deleted.
- Portal users can only access fields allowed by the order and portal configuration.
- Custom field data must not leak across workspaces.
- Custom fields with existing values should not be hard-deleted.
- Changing field type after values exist should be restricted or explicitly migrated.

## Permissions

Custom field permissions are event-scoped through the guestlist.

A user can view or manage custom fields if:

- The user is authenticated.
- The user has active workspace membership.
- The guestlist belongs to an event in the active workspace.
- The union of the user's workspace role permissions and the event membership role permissions for this event includes the required custom field or guestlist permission.

## Suggested Custom Field Permissions

Spec `0026` uses guestlist-scoped custom-field definition permissions:

- guestlist.custom_fields.view
- guestlist.custom_fields.manage

Standalone `custom_field.*` permissions are reserved for future custom-field
value or cross-guestlist field-management work:

- custom_field.view
- custom_field.create
- custom_field.update
- custom_field.archive
- custom_field.restore
- custom_field.delete
- custom_field.values.view
- custom_field.values.update

Hard delete (`custom_field.delete`) is not an MVP product permission. Hard delete is administrative cleanup only.

## Related Permissions

Custom fields are often managed through guestlist permissions.

Examples:

- guestlist.view
- guestlist.update
- guestlist.custom_fields.view
- guestlist.custom_fields.manage
- attendee.view
- attendee.create
- attendee.update
- checkin.view
- order.view
- order.update

## Access Rules

A user can view custom fields if:

- The user can view the guestlist.
- The user can view attendees where field values are shown.
- The field is not hidden by product rules.

A user can manage custom field configuration if:

- The user has permission to manage guestlist custom fields.
- The guestlist belongs to an event the user can access.

A user can edit custom field values if:

- The user has attendee update permission.
- The field belongs to the attendee’s current guestlist, or the product explicitly allows editing preserved hidden values.
- The value passes validation.

A portal user can view or edit custom field values if:

- The portal token is valid.
- The order allows the guestlist.
- The field belongs to that guestlist.
- The field is visible or editable in the portal.
- The order state allows editing.
- The deadline rules allow editing.

## Data Model Notes

## Custom Field Record

Suggested MVP fields:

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
- `description`
- `options`
- `default_value`
- `portal_editable`
- `status`
- `created_by_user_id`
- `updated_by_user_id`
- `archived_at`
- `deleted_at`
- `created_at`
- `updated_at`

`workspace_id` and `event_id` may be stored directly for easier scoping, but `guestlist_id` remains the ownership source.

`internal_editable` is not modeled in MVP. Internal users edit fields based on permissions, not a per-field internal-editable boolean.

`placeholder` is not part of MVP. It may be reintroduced if a real product need appears.

`options` is stored inline as structured JSON on the custom field record for select and multi-select fields. A separate `field_options` table is not part of MVP.

`key` is frozen after creation. Renaming the label does not change the stored key.

`portal_editable` is stored for the API/database model. It controls whether a
partner contact may edit the field value in the order portal when a
portal-specific surface exposes that behavior. The MVP dashboard guestlist
settings screen must not expose portal-editable controls or row metadata.

## Custom Field Value Record

Suggested fields:

- Id
- Workspace id
- Event id
- Attendee id
- Custom field id
- Value
- Created by actor id
- Updated by actor id
- Created at
- Updated at

Value may be stored as JSON or typed fields depending on implementation.

The implementation should preserve enough type information to validate and render values correctly.

## Field Option Record

For MVP, options are stored inline as structured JSON on the custom field record.

Each option entry should include:

- A stable identifier (option value)
- A human-readable label
- An optional sort order

A separate `field_options` table is not part of MVP. It may be introduced later if needed.

Option values should remain stable even if labels change. Renaming an option label should not invalidate stored attendee values.

The MVP dashboard options editor shows the human-readable label only. Stable
option values remain hidden implementation details.

## Field Type Behavior

## Text

Used for short free-form values.

Examples:

- Company
- Role
- License plate

Validation:

- Optional max length
- Required check where applicable

## Long Text

Used for longer notes or descriptions.

Examples:

- Dietary notes
- Transport details
- Additional instructions

Validation:

- Optional max length
- Required check where applicable

## Email

Used for email addresses.

Validation:

- Must be a valid email format when provided
- Required check where applicable

## Phone

Used for phone numbers.

Validation:

- Should accept practical phone formats
- Strict international validation can be introduced later
- Required check where applicable

## Number

Used for numeric values.

Validation:

- Must be numeric
- Optional min and max can be added later
- Required check where applicable

## Date

Used for date values.

Validation:

- Must be a valid date
- Required check where applicable

## Select

Used when one value must be selected from a fixed list.

Validation:

- Value must match one active option
- Required check where applicable

## Multi-select

Used when multiple values can be selected from a fixed list.

Validation:

- Values must match active options
- Required check where applicable

## Checkbox

Used for boolean values.

Validation:

- Value should be true or false.
- Required means an explicit true or false value must exist. Required does not mean the value must be true; an explicit `false` satisfies the required check.

Required checkbox semantics: requiring a checkbox means a value (true or false) must be set, not that the checkbox must be ticked. Forms that need consent-style "must be checked" behavior should validate that explicitly in product logic, not through the `required` flag.

## Important Behaviors

## Creating a Custom Field

When creating a custom field:

- User must be authenticated.
- User must have active workspace membership.
- User must have event access.
- User must have permission to manage custom fields.
- Guestlist must belong to the active workspace through the event.
- Label must be valid.
- Type must be valid.
- Key must be generated or validated.
- Key must be unique within the guestlist.
- Required defaults to false unless specified.
- Sticky defaults to false unless specified.
- Sort order should be stable.
- Activity should be recorded.

## Updating a Custom Field

When updating a custom field:

- User must have custom field management permission.
- Field must belong to a guestlist in an accessible event.
- Label changes should not delete values and do not change the stored key.
- `Key` is frozen after creation; renaming the label does not change the key.
- Required changes should update validation behavior.
- Sticky changes should update presentation behavior.
- Option changes should preserve existing values where possible.
- Type changes should be restricted if values exist.
- Activity should be recorded.

## Marking a Field Required

When marking a field required:

- Existing attendees may become incomplete if no value exists.
- New attendee creation should enforce the field where validation applies.
- Portal submission should enforce the field where the field is visible and editable.
- Order submission may enforce completeness for submitted attendees.
- Reports and attendee lists may show missing required field indicators.

## Marking a Field Sticky

When marking a field sticky:

- The field should be shown prominently in attendee and check-in views.
- Sticky behavior should not change validation.
- Sticky behavior should not change permissions.
- Sticky behavior should not duplicate data.
- Sticky behavior should not expose the field to portal users unless portal visibility allows it.

## Changing Field Options

When changing select or multi-select options:

- Existing values should remain understandable.
- Renaming an option should preserve existing selections.
- Removing an option should not silently erase existing values.
- Archived options may remain visible on attendees that used them.
- New submissions should only use active options.

## Removing or Archiving a Custom Field

When removing a custom field:

- User must have permission.
- Existing values should be preserved unless explicitly deleted.
- Field should be hidden from normal forms.
- Historical data should remain available where needed.
- Activity should be recorded.

## Saving Custom Field Values

When saving values:

- Actor must be authorized.
- Attendee must belong to the active workspace through the event.
- Field must belong to the attendee’s current guestlist unless product rules allow preserved hidden fields to be edited.
- Value must match field type.
- Required fields must be present where validation applies.
- Activity should be recorded for important changes.

## Moving Attendees Between Guestlists

When an attendee moves to another guestlist:

- Existing custom field values must be preserved.
- Values for fields not present in the new guestlist are hidden in normal views.
- Values for fields present in the new guestlist remain visible.
- The new guestlist’s required fields apply.
- The attendee may become incomplete if required fields are missing.
- The system must not silently delete old values.

## Showing Sticky Fields

Sticky fields should be surfaced in key views.

Possible views:

- Attendee list
- Attendee detail
- Attendee create
- Attendee edit
- Check-in
- Order portal where applicable

Since sticky is a boolean in the MVP, the product decides per view whether sticky fields are shown.

There is no per-view sticky configuration in the MVP.

## Validation Rules

Validation depends on:

- Field type
- Required boolean
- Actor context
- Current guestlist
- Portal visibility and editability
- Order state
- Deadline rules

Validation should be consistent between internal forms and portal forms where the same field is editable.

## Security Rules

- Never return custom fields without verifying workspace membership or valid portal access.
- Never return custom field values without verifying attendee access.
- Never allow portal users to view or edit fields outside their order scope.
- Never trust custom field id without verifying guestlist, event, and workspace ownership.
- Never delete custom field values silently.
- Never expose hidden preserved values from previous guestlists in normal portal or attendee views.
- Never rely on frontend validation only.
- Custom field configuration changes should be auditable.
- Custom field value updates should be auditable where operationally relevant.

## Activity Log

Suggested activity log entries:

- Custom field created
- Custom field updated
- Custom field marked required
- Custom field unmarked required
- Custom field marked sticky
- Custom field unmarked sticky
- Custom field options updated
- Custom field archived
- Custom field restored
- Custom field deleted
- Custom field value updated
- Attendee missing required field detected

Activity should include:

- Actor
- Workspace
- Event
- Guestlist
- Custom field
- Attendee where applicable
- Action type
- Timestamp
- Relevant metadata

## Open Questions

- Future: Should custom fields become reusable across guestlists?
- Future: Should archived fields be visible in admin-only historical views?
- Future: Should preserved hidden values from previous guestlists be visible in an advanced history panel?
- Future: Should sticky fields appear in reports and exports?
- Future: Should custom field values support encryption for sensitive fields?
- Future: Should some fields require special sensitive-data permissions?
- Future: Should options support colors or metadata?
- Future: Should `placeholder` be reintroduced?
