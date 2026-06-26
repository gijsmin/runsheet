# Domain: Activity

This document is the canonical authority for activity type strings. Other docs may mention activity log entries for context; in case of disagreement, this document wins.

## Purpose

Activity records important operational actions in Runsheet.

Activity helps users understand what happened, when it happened, who did it, and which event, attendee, order, item, partner, or workspace record was affected.

Activity is used for operational traceability, auditability, troubleshooting, reporting, and collaboration.

## Core Concepts

## Activity Log Entry

An activity log entry is one recorded action.

Examples:

- Event created
- Guestlist updated
- Partner created
- Order invite sent
- Portal opened
- Attendee submitted
- Attendee approved
- Item requested
- Item issued
- Attendee checked in
- Check-in undone
- Report exported
- Role changed

## Actor

The actor is the entity that performed the action.

Actor types may include:

- Internal user
- Partner contact
- System

## Internal User Actor

An internal user actor is a workspace member using the internal Runsheet application.

Examples:

- Event manager approving an attendee
- Check-in staff checking in an attendee
- Admin updating an order
- Owner changing a member role

## Partner Contact Actor (future)

Reserved for a future order-portal spec. MVP does not record partner-contact actor activity: the schema enum is `["user", "system"]` only, there is no `actor_partner_contact_id` column on `activity_log`, and no MVP code emits this actor type.

Once the order portal ships, a partner contact actor will represent an external user acting through that portal — for example opening the portal, submitting attendees, requesting items, or uploading files. A partner contact is not a workspace member by default.

## System Actor

A system actor represents automated behavior.

Examples:

- Auto-approving submitted attendees
- Auto-approving item requests
- Auto-locking an order after approval
- Marking a downloadable item as issued after download
- Deriving status transitions where applicable

## Activity Type

Activity type identifies what happened.

Activity types should be stable machine-readable keys.

Examples:

- event.created
- guestlist.updated
- order.invite_sent
- order.portal_opened
- attendee.created
- attendee.approved
- assigned_item.requested
- assigned_item.issued
- checkin.performed
- report.exported

## Activity Summary

Activity summary is the human-readable text shown in the UI.

Examples:

- Lina Brandt submitted partner order for review
- Jonas checked in Lina Brandt
- 4 VIP credentials requested via partner portal
- Meal voucher marked as issued
- Order approved by Jonas Marik

In MVP, the summary is stored on the activity record at write time. Storing the summary preserves historical context even if related names change later.

## Activity Metadata

Activity metadata stores structured details about the action.

Examples:

- Changed fields
- Previous values
- New values
- Counts
- Item quantities
- Approval mode
- Order status
- Event date
- Export format
- Failure reason

Metadata should be structured and limited to what is useful.

Sensitive values should not be overexposed.

## Activity Target

The activity target is the primary record affected by the action.

Examples:

- Workspace
- Event
- Guestlist
- Attendee
- Partner
- Partner contact
- Order
- Item
- Assigned item
- Template
- Report export

## Related Records

Related records provide context around the activity log entry.

Examples:

- An attendee approval may relate to attendee, order, partner, and guestlist.
- An item issue may relate to assigned item, item, attendee, event date, and check-in.
- A portal open may relate to order, partner, and partner contact.
- A role change may relate to workspace member, role, and actor.

## Activity Feed

An activity feed is a chronological list of activity log entries.

Activity feeds may exist at different scopes:

- Workspace activity
- Event activity
- Order activity
- Attendee activity
- Partner activity
- Item activity
- Check-in activity

## Audit Trail

An audit trail is the historical record of important actions.

Activity is not necessarily a complete legal audit log, but it should preserve enough operational history to explain key changes.

## Ownership and Boundaries

## Workspace Boundary

All activity belongs to a workspace either directly or indirectly through related records.

Workspace-level activity includes:

- Workspace settings changes
- Member invitations
- Role changes
- Partner changes
- Event creation

## Event Boundary

Most operational activity belongs to an event.

Event-level activity includes:

- Guestlist changes
- Attendee changes
- Order activity
- Item activity
- Check-in activity
- Report exports

## Partner Boundary

Partner activity may be workspace-scoped or event-scoped depending on the action.

Examples:

- Partner created is workspace-scoped.
- Partner selected for order is event-scoped.
- Partner portal opened is order-scoped and event-scoped.

## Portal Boundary

Portal activity is scoped to the order.

Partner contact actors using the portal must not gain access to workspace activity feeds.

Portal activity can be visible internally to authorized users.

## Attendee Boundary

Attendee activity is scoped to the attendee and event.

Attendee activity should help explain changes to identity, custom fields, status, items, briefing access, check-in, and related attendees.

## Item Boundary

Item activity can be scoped to:

- Item definition
- Assigned item row
- Attendee
- Order
- Event date
- Check-in

Because assigned items are stored as individual rows, item activity should preserve individual assigned item context where useful.

## Report Boundary

Report export activity belongs to the event and workspace.

Report exports should record enough context to explain what was exported without exposing sensitive data unnecessarily.

## Lifecycle

## Activity Creation

Activity is created when an important action occurs.

Activity should be created by the same domain service or handler that performs the action.

Activity should not be added only in the frontend.

## Activity Display

Activity can be displayed in feeds.

Common feeds:

- Recent event activity
- Order activity tab
- Attendee activity tab
- Partner activity view
- Workspace activity view
- Report export activity

## Activity Filtering

Users may filter activity by:

- Actor
- Activity type
- Event
- Event date
- Guestlist
- Attendee
- Order
- Partner
- Item
- Time range

## Activity Retention

Activity should be retained for operational history.

For MVP, activity can be retained indefinitely unless retention policies are introduced later.

## Activity Deletion

Activity should not be hard-deleted in normal product usage.

If deletion is required for privacy or compliance reasons, it should be handled through a deliberate administrative or data retention process.

## Invariants

- Every activity log entry belongs to one workspace.
- Event-scoped activity must belong to one event.
- Activity should have an actor unless it is clearly system-generated.
- Activity should have a stable activity type.
- Activity should have a timestamp.
- Activity should reference the primary target where possible.
- Activity metadata should be structured.
- Activity should not store raw access tokens, briefing codes, portal tokens, or token hashes.
- Activity should not expose sensitive data unnecessarily.
- Portal activity must be scoped to the order.
- Partner contacts are external actors, not workspace members by default.
- Activity should not be used as the source of truth for current state.
- Activity explains state changes, but domain records remain the source of truth.
- Activity should not be hard-deleted in normal product usage.
- Activity creation should be backend-controlled.
- Activity data must not leak across workspaces or events.

## Permissions

Activity permissions are scoped by the feed being viewed.

A user can view activity if:

- The user is authenticated.
- The user has active workspace membership.
- The relevant record belongs to the active workspace.
- For event-scoped activity, the union of the user's workspace role permissions and the event membership role permissions for the relevant event includes the required activity-view permission.

## Suggested Activity Permissions

- activity.view
- activity.export
- workspace.activity.view
- event.activity.view
- order.activity.view
- attendee.activity.view
- partner.activity.view
- item.activity.view (future item-specific activity feeds only; `0027`
  item-definition activity remains event-scoped through `event.activity.view`)
- checkin.activity.view
- report.activity.view

## Related Permissions

Activity often references records from other domains.

Examples:

- workspace.view
- event.view
- attendee.view
- order.view
- partner.view
- item.view
- checkin.view
- report.view

A user should not be able to view activity for a record they cannot access.

## Access Rules

A user can view workspace activity if:

- The user has active workspace membership.
- The user has workspace activity view permission.

A user can view event activity if:

- The user has event access.
- The user has event activity view permission.

A user can view order activity if:

- The user has access to the event.
- The user has order view permission.
- The user has order activity view permission.

A user can view attendee activity if:

- The user has access to the event.
- The user has attendee view permission.
- The user has attendee activity view permission.

`0027` item-definition activity is event-scoped and is visible through the
event activity feed rule above (`event.activity.view`). No `item.activity.view`
permission exists in `0027`.

A future item-specific or assigned-item activity feed may require:

- The user has access to the event.
- The user has item view permission.
- The user has item activity view permission.

A user can view partner activity if:

- The partner belongs to the workspace.
- The user has partner view permission.
- The user has partner activity view permission.

A user can export activity if:

- The user can view the activity.
- The user has activity export permission.

Portal users should not access internal activity feeds unless a specific portal-visible activity view is introduced later.

## Data Model Notes

## Activity Log Record

Suggested fields:

- Id
- Workspace id
- Event id
- Actor type
- Actor user id
- Actor label
- Type
- Summary
- Target type
- Target id
- Metadata
- Created at

Event id is optional for workspace-level activity.

Actor user id is used when the actor is an internal user.

Actor label can preserve historical display names, especially if users or contacts are later removed or renamed.

Future field: `actor_partner_contact_id` is reserved for the future order-portal spec when partner contacts become a recognized actor type. Not present in the MVP schema.

## Related Record References

For MVP, related context is captured in structured metadata JSON on the activity record. There is no separate `activity_related_records` relation table in MVP.

Future versions may introduce a `(activity_id, related_type, related_id)` relation table if filtering requirements grow beyond what metadata can cover.

Related types referenced from metadata may include:

- Workspace
- Event
- Event date
- Guestlist
- Attendee
- Partner
- Partner contact
- Order
- Item
- Assigned item
- Template
- Report export
- User
- Workspace member

## Activity Metadata

Metadata should be structured JSON.

Metadata may include:

- Previous status
- New status
- Changed fields
- Count
- Quantity
- Event date id
- Guestlist id
- Order id
- Partner id
- Item id
- Assigned item ids
- Export format
- Report type
- Error reason

Metadata should not include:

- Raw portal tokens
- Raw briefing codes
- Token hashes
- Passwords
- Sensitive secrets
- Large file contents
- Unnecessary personal data

## Actor Type Field

MVP actor types (persisted as the `activity_actor_type` Postgres enum):

- User
- System

Future actor types:

- Partner contact (reserved for the future order-portal spec; not in the MVP enum)

## Activity Type Field

Activity type should be a stable string.

Use dot-separated naming.

Examples:

- workspace.created
- workspace.updated — field-delta metadata may include
  `logo_file_id`, `default_timezone`, `default_locale`, and
  `start_of_week` keys when those workspace fields change.
- workspace.member_invited
- workspace.member_role_changed
- event.created
- event.activated
- event.updated
- guestlist.created
- guestlist.updated
- partner.created
- partner.updated
- order.created
- order.invite_sent
- order.portal_opened
- order.submitted
- order.approved
- attendee.created
- attendee.updated
- attendee.approved
- assigned_item.requested
- assigned_item.approved
- assigned_item.issued
- checkin.performed
- report.exported

## Important Behaviors

## Recording Activity

When recording activity:

- The action should already be authorized.
- The activity should be created by backend logic.
- Workspace id should always be set.
- Event id should be set for event-scoped activity.
- Actor should be captured.
- Activity type should be stable.
- Metadata should be limited and structured.
- Activity creation should not expose secrets.
- Activity creation should not block critical user flows if non-critical, but failures should be observable.

Activity is append-only in MVP. There is no update API for activity log entries. Existing rows are immutable. Corrections or follow-ups are recorded as new activity log entries.

## Generating Summary Text

Summary text is composed from:

- Activity type
- Actor
- Target
- Metadata

In MVP, the summary is composed at write time and stored on the activity record. This preserves enough historical context to remain understandable after related names change.

## Preserving Actor Labels

Actor labels should preserve human-readable context.

Examples:

- A removed workspace member should still appear as the person who made the change.
- A renamed partner contact should still be understandable in old portal activity.
- A system action should clearly show that it was automated.

## Recording Field Changes

For important updates, metadata may include changed fields.

Examples:

- Event date changed
- Guestlist name changed
- Order deadline changed
- Approval mode changed
- Attendee status changed
- Item status changed
- Role changed

Avoid storing sensitive previous values unless necessary.

## Recording Portal Activity (future)

Reserved for the future order-portal spec. MVP records no partner-contact or portal activity; the sketch below is forward-looking design only.

Once the portal ships, portal activity should record:

- Partner contact where known
- Order
- Partner
- Event
- Action type
- Timestamp
- Relevant metadata

Examples include portal opened, attendee added, attendee updated, item requested, order submitted, and file uploaded. Portal activity should be visible internally to authorized users.

## Recording System Activity

System activity should record automated state changes.

Examples:

- Attendee auto-approved
- Item auto-approved
- Order auto-locked
- Downloadable item marked issued after download

System activity should make clear that no internal user manually performed the action.

## Displaying Activity Feeds

Activity feeds should be chronological, usually newest first.

Each feed item should show:

- Action summary
- Actor
- Timestamp
- Related record links where useful
- Important metadata where useful

Activity should be grouped or filtered where feeds become large.

## Filtering Activity

Filtering should only return activity the user is allowed to see.

Filters should respect:

- Workspace membership
- Event access
- Record-level permissions
- Activity permissions

## Exporting Activity

Activity export belongs to the Reports surface in MVP. There is no separate inline activity export action outside of reports.

Export should include:

- Timestamp
- Actor
- Activity type
- Summary
- Related records
- Metadata where allowed

Activity exports must never include raw briefing codes, raw portal tokens, token hashes, passwords, or other secrets.

See [Reports domain](reports.md) for export behavior and permissions.

## Activity and Current State

Activity is historical context.

Current state should come from domain records.

Examples:

- Current attendee status comes from attendee record.
- Current item issued state comes from assigned item record.
- Current order status comes from order record.
- Activity explains how those states changed.

## Security Rules

- Never return activity without verifying workspace membership.
- Never return event activity without verifying event access.
- Never return activity for records the user cannot access.
- Never store or expose raw portal tokens.
- Never store or expose raw briefing codes.
- Never store or expose token hashes (`briefing_token_hash`, portal `token_hash`).
- Never store or expose passwords or secrets.
- Never store or expose raw file URLs or raw storage keys; activity references files by `file_id`.
- Never store large sensitive payloads in metadata.
- Never rely on frontend filtering for activity security.
- Never allow portal users to access internal activity feeds by default.
- Activity creation should be backend-controlled.
- Activity should be immutable where practical.
- Sensitive metadata should be minimized.

See related domains for activity context: [Workspaces](workspaces.md), [Events](events.md), [Guestlists](guestlists.md), [Attendees](attendees.md), [Partners](partners.md), [Orders](orders.md), [Items](items.md), [Templates](templates.md), [Briefing Pages](briefing-pages.md), [Check-in](check-in.md), [Reports](reports.md), [Files](files.md), [Users, Roles, and Permissions](users-roles-and-permissions.md).

## Activity Type Catalog

## Workspace Activity

Suggested activity types:

- workspace.created
- workspace.updated
- workspace.member_invited
- workspace.invitation_revoked
- workspace.member_joined
- workspace.member_removed
- workspace.member_left — recorded by `leaveWorkspace`. Target type:
  `workspace_member` (the leaving membership; row remains with
  `status='removed'`). Metadata:
  `{ cascaded_event_memberships: <int> }`. See
  [docs/specs/0014-member-self-leave-and-ownership-transfer.md](../specs/0014-member-self-leave-and-ownership-transfer.md).
- workspace.member_role_changed
- workspace.ownership_transferred — recorded by
  `transferWorkspaceOwnership`. Target type: `workspace` (unique
  among `workspace.member_*` types in targeting the workspace, not a
  membership row, because two memberships are affected at once).
  Metadata: `{ from_membership_id, to_membership_id, demoted_to_role_id }`.
  The mutation also writes two underlying
  `workspace.member_role_changed` rows (one per affected membership)
  for per-member activity tab accuracy; see
  [docs/specs/0014-member-self-leave-and-ownership-transfer.md](../specs/0014-member-self-leave-and-ownership-transfer.md).
- workspace.deactivated — recorded by `deactivateWorkspace`. Target
  type: `workspace`. Metadata: `{}`. No workspace data is removed.
- workspace.restored — recorded by `restoreWorkspace`. Target type:
  `workspace`. Metadata:
  `{ previously_deactivated_at: string, previously_deactivated_by: uuid | null }`.
- billing.subscription_started — recorded when Stripe confirms a new
  paid subscription. Target type: `workspace`. Metadata includes
  `{ plan_key, billing_interval, current_period_end }` and must not
  include Stripe IDs, invoice URLs, Checkout URLs, Portal URLs, card
  data, amounts, or sensitive payment metadata.
- billing.subscription_canceled — recorded when a subscription is
  scheduled for cancellation or confirmed canceled, depending on the
  0020 flow. Target type: `workspace`. Metadata includes
  `{ plan_key, billing_interval, effective_at }` and must not include
  sensitive payment metadata.
- billing.subscription_reactivated — recorded when a cancel-at-period-end
  subscription is reactivated. Target type: `workspace`. Metadata
  includes `{ plan_key, billing_interval }`.
- billing.plan_changed — recorded when a plan change is requested or
  applied per 0020 semantics. Target type: `workspace`. Metadata:
  `{ from_plan_key, to_plan_key, from_interval, to_interval, effective_at }`.
- role.created
- role.updated
- role.deleted
- role.restored
- role.permissions_changed

Payment events such as `invoice.payment_succeeded`,
`invoice.payment_failed`, and webhook-processing outcomes are
structured-log only. They do not appear in the activity type catalog.

Role activity types are generic and include `scope` in metadata. Role removal in MVP uses delete/restore, implemented as a soft delete: `deleteRole` sets `roles.deleted_at` and never hard-deletes the row. Hard deletion of a role is not a product action and has no canonical MVP activity type.

## Event Activity

Suggested activity types:

- event.created
- event.updated
- event.image_added
- event.image_changed
- event.image_removed
- event.date_created
- event.date_updated
- event.date_removed
- event.archived
- event.restored
- event.deleted
- event.membership_granted
- event.membership_revoked

## Template Activity

Spec `0031` records template lifecycle activity; spec `0038A` records template **assignment** activity.

- template.created
- template.updated
- template.archived
- template.restored
- template.deleted
- template.media_added
- template.media_removed
- template.duplicated
- template.assignment_set — recorded when a template assignment is set, or a slot
  is marked `disabled`. Target type `event` (or `guestlist` for a guestlist-level
  slot). Metadata: `{ template_type, guestlist_id?, segment_id?, mode, template_id? }`
  (no secrets; `template_id` is null when `mode='disabled'`).
- template.assignment_cleared — recorded when a template assignment is removed.
  Target type `event`/`guestlist`. Metadata: `{ template_type, guestlist_id?, segment_id? }`.

## Guestlist and Custom Field Activity

Spec `0026` records lifecycle/configuration activity for guestlists and
guestlist-scoped custom-field definitions.

- guestlist.created
- guestlist.updated
- guestlist.archived
- guestlist.restored
- guestlist.reordered
- custom_field.created
- custom_field.updated
- custom_field.archived
- custom_field.restored
- custom_field.reordered

Reorder metadata stores the resulting ordered id list as `ordered_ids`.

Future specs may add hard-delete, per-field property-change, attendee-value, or
attendee move activity types when those product actions are implemented.

- guestlist.deleted
- custom_field.marked_required
- custom_field.unmarked_required
- custom_field.marked_sticky
- custom_field.unmarked_sticky
- custom_field.options_updated
- custom_field.deleted

## Partner Activity (future)

Reserved for future partner / partner-contact specs. None recorded in MVP.

- partner.created
- partner.updated
- partner.archived
- partner.restored
- partner.deleted
- partner_contact.created
- partner_contact.updated
- partner_contact.archived
- partner_contact.removed

## Order Activity (future)

Reserved for future order / order-portal specs. None recorded in MVP.

- order.created
- order.updated
- order.invite_sent
- order.portal_opened
- order.portal_reopened
- order.portal_token_rotated
- order.portal_revoked
- order.submitted
- order.approved
- order.declined
- order.changes_requested
- order.locked
- order.reopened
- order.closed
- order.deadline_changed
- order.approval_mode_changed
- order.attendee_allocation_changed
- order.item_allocation_changed
- order.file_uploaded
- order.file_removed

## Attendee Activity (future)

Reserved for future attendee specs. None recorded in MVP.

- attendee.created
- attendee.submitted
- attendee.updated
- attendee.moved_guestlist
- attendee.dates_updated
- attendee.approved
- attendee.declined
- attendee.deleted
- attendee.restored
- attendee.remark_added
- attendee.remark_updated
- attendee.related_added
- attendee.related_removed
- attendee.custom_field_value_updated
- attendee.briefing_opened
- attendee.briefing_code_rotated

### Attendee field-change auditing (0029, amended 2026-06-04)

Attendee field changes record before/after VALUES, gated by a per-field policy
and server-side read redaction (this supersedes the earlier "values are never
recorded" guidance for attendee fields):

- `attendee.updated` records core fields as
  `{ name: { old_display_value, new_display_value }, email: { … } }`. Core values
  are visible to anyone with `attendee.activity.view`; not redacted.
- `attendee.custom_field_value_updated` records
  `{ audit: { field_id, field_label, field_type, audit_visibility, change_kind,
  old_display_value?, new_display_value? } }`. The
  `custom_fields.activity_audit_visibility` policy decides what is stored:
  `none` (no row), `field_only` (no values), `field_and_values` (display-safe
  values; default). Display values use option **labels** (never ids),
  `Yes`/`No` for checkbox, the stable `YYYY-MM-DD` for date.
- **Read redaction:** every feed (attendee, workspace, member) strips custom-field
  display values (leaving the field identity + `values_redacted: true`) unless the
  viewer has `guestlist.custom_fields.view` on the row's event. Note `body` is
  never audited; the metadata denylist remains the secret-key backstop.
- `attendee.dates_updated` (0036) records the attendee's event-date set change as
  `{ event_dates: { from: [...ids], to: [...ids] } }` with sorted, deduped id lists.
  Event-date ids are non-secret per-event references (like guestlist ids), not redacted.

## Item Activity

Item-definition activity introduced by `0027`:

- item.created
- item.updated
- item.archived
- item.restored
- item.reordered

Required `0027` metadata:

- `item.created`: target type `item`, target id = item id, summary = item name,
  no required metadata.
- `item.updated`: target type `item`, target id = item id, summary = item name.
  Do not store raw free-text `name` or `description` values in metadata; record
  those changes as `{ name: { changed: true } }` and
  `{ description: { changed: true } }`. Safe bounded fields use
  `{ field: { from, to } }` for `category`, `applies_to_mode`, `color`, and
  `icon`. `quantity_limit` changes use
  `{ quantity_limit: { from, to } }`, where `null` means unlimited. Date-link
  changes use
  `{ added: [eventDateIds], removed: [eventDateIds] }` at the top level.
  Guestlist-target changes use
  `{ guestlists: { added: [guestlistIds], removed: [guestlistIds] } }`.
- `item.archived` / `item.restored`: target type `item`, target id = item id,
  summary = item name, no required metadata.
- `item.reordered`: target type `event`, target id = event id, summary
  `Items reordered`, metadata `{ ordered_ids: [itemIds] }`.

Reserved for future assigned-item/download specs:

- assigned_item.created
- assigned_item.requested
- assigned_item.approved
- assigned_item.declined
- assigned_item.revoked
- assigned_item.issued
- assigned_item.issue_undone
- assigned_item.downloaded
- assigned_item.download_file_generated
- assigned_item.removed

## Check-in Activity (future)

Reserved for a future check-in spec. None recorded in MVP.

- checkin.opened
- checkin.performed
- checkin.undone
- checkin.date_selected
- checkin.access_denied
- checkin.search_performed

## Report Activity (future)

Reserved for a future reports spec. None recorded in MVP.

- report.csv_exported
- report.pdf_exported
- report.export_failed
- report.access_denied

When reports ship, views are not expected to be recorded as activity — only exports.

## File Activity

Suggested activity types:

- file.uploaded
- file.linked
- file.replaced
- file.unlinked
- file.deleted
- file.restored (future only; no 0004 restore mutation)
- file.downloaded (future)
- file.access_denied (future)

In the 0004 files/media slice, generic file activity is recorded only for
workspace/event-scoped files. User-avatar file activity is deferred until the
activity model supports workspace-less rows or a workspace-less activity
surface.

Activity should include:

- Actor
- Workspace where applicable
- Event where applicable
- User where the file is user-scoped
- File id
- Linking record id where applicable
- Action type
- Timestamp
- Relevant metadata

Activity must not include raw file URLs, raw storage keys, or any other sensitive payload. See [Files domain](files.md).

## Open Questions

- Future: Should portal users see a limited portal activity timeline?
- Future: Should activity support comments or discussion?
- Future: Should activity support notifications?
- Future: Should activity feed grouping be handled by backend or frontend?
- Future: Should sensitive metadata redaction be enforced through typed activity schemas?
- Future: Should check-in searches be recorded as activity (`checkin.search_performed`)?
