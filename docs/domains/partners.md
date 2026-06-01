# Domain: Partners

## Purpose

A partner is an external party that works with a workspace.

Partners are managed at workspace level and can be reused across multiple events.

Partners are used to create event-specific orders. Through orders, partner contacts can receive emails, access order portals, submit attendees, and request or assign items within the limits configured by the event team.

## Core Concepts

## Partner

A partner represents an external organization, company, agency, group, or person that collaborates with the workspace.

Examples:

- Artist
- Artist agency
- Crew company
- Bar supplier
- Sponsor
- Press agency
- Security company
- Hospitality partner
- Volunteer coordinator
- Production supplier

Partners belong to a workspace, not to an event.

This allows the same partner to be used across multiple events.

## Partner Contact

A partner contact is a person connected to a partner.

Partner contacts can receive order emails and access order portals.

Examples:

- Artist manager
- Booking agent
- Crew coordinator
- Bar manager
- Sponsor contact
- Press coordinator
- Security lead
- Hospitality contact

A partner can have one or more contacts.

A partner contact does not automatically become a workspace member.

## Partner Type

Partner type describes what kind of partner it is.

In MVP, partner type is a fixed enum. Workspace-configurable partner types are a future capability.

MVP values:

- Artist
- Agency
- Crew company
- Supplier
- Sponsor
- Press
- Security
- Hospitality
- Volunteer organization
- Other

Partner type can be used for filtering, reporting, and default behavior.

## Partner Status

Partner status describes whether the partner is currently usable.

MVP statuses:

- Active
- Archived

Inactive is not part of MVP. It may be reintroduced as a third state in a future version if there is a real product need.

## Active

The partner can be used in new orders.

## Archived

The partner is hidden from default lists but preserved for historical event and order data.

## Ownership and Boundaries

## Workspace Boundary

A partner belongs to exactly one workspace.

Partner data must not be visible outside that workspace.

Partner contacts belong to a partner and inherit the partner workspace boundary.

## Event Boundary

Partners do not belong to events.

An event order references a workspace partner.

This lets a partner be reused across multiple events while keeping each order event-specific.

## Order Boundary

A partner can be linked to many orders.

Each order belongs to one event and references one partner.

A partner contact can be selected as a recipient for an order.

For MVP, each order has one shared portal token. All selected partner contacts share the same portal link. Per-contact portal attribution is not part of MVP. See [Orders domain](orders.md) for the order portal token model and recipient tracking.

Portal access is scoped to the specific order, not to the full partner or workspace.

## Portal Boundary

Partner contacts using portal links are external actors.

They are not workspace members unless explicitly invited as workspace users.

Portal access is controlled by the order portal token and order settings.

Portal access must not expose unrelated workspace, partner, event, or order data.

## Lifecycle

## Partner Creation

A partner is created in the workspace by an internal user with permission.

Required initial data:

- Partner name

Common additional data:

- Partner type
- Email domain
- Website
- Phone
- Notes
- Billing or administrative reference
- Primary contact

## Partner Update

A partner can be updated by an internal user with permission.

Typical updates:

- Rename partner
- Change partner type
- Update contact information
- Add notes
- Add or remove contacts
- Change status

## Partner Contact Creation

A partner contact is created under a partner.

Common data:

- First name
- Last name
- Email
- Phone
- Job title or role
- Notes

A partner contact can be used as an order recipient.

## Partner Contact Update

A partner contact can be updated by an internal user with permission.

Changing contact details should not break historical order activity.

Orders that already used a contact should preserve enough historical information to explain who received the order.

## Partner Archiving

A partner can be archived when it should no longer be used in normal workflows.

Archiving should:

- Hide the partner from default partner selection.
- Preserve existing orders.
- Preserve historical activity.
- Preserve contact history where possible.

Archived partners should not be hard-deleted in normal product usage.

## Partner Deletion

Partners should not be hard-deleted in normal product usage if they have been used in orders or activity history.

If deletion is supported, it should be non-destructive (the row is preserved).

Deletion should:

- Hide the partner from normal lists.
- Preserve referential integrity.
- Preserve historical event and order data.
- Preserve activity history.

## Invariants

- Every partner belongs to exactly one workspace.
- Partner contacts belong to exactly one partner.
- A partner can be reused across multiple events.
- A partner does not belong directly to an event.
- An order belongs to one event and references one partner.
- A partner contact can receive order emails.
- A partner contact can access an order portal only through a valid portal link.
- A partner contact is not a workspace member by default.
- Portal access must not grant workspace access.
- Partner data must not leak across workspaces.
- Archived partners must remain available for historical orders.
- Partners used in orders should not be hard-deleted.
- Partner contact history should remain understandable even if contact details change later.
- Partner actions performed through a portal should be recorded against the order and partner contact where possible.

## Permissions

Partner permissions are granted through workspace roles and, where applicable, event memberships for event-scoped order actions.

Partners themselves are workspace-scoped.

## Suggested Partner Permissions

- partner.view
- partner.create
- partner.update
- partner.archive
- partner.restore
- partner.delete
- partner.contacts.view
- partner.contacts.create
- partner.contacts.update
- partner.contacts.archive
- partner.activity.view

Hard delete (`partner.delete`, `partner.contacts.delete`) is not an MVP product permission. Hard delete is administrative cleanup only.

## Related Event-Scoped Permissions

Creating or managing an order for a partner is event-scoped and should use order permissions.

Examples:

- order.view
- order.create
- order.update
- order.send
- order.approve
- order.request_changes
- order.activity.view

## Access Rules

A user can view or manage partners if:

- The user is authenticated.
- The user has an active workspace membership.
- The partner belongs to the active workspace.
- The user has the required partner permission.

A user can use a partner in an event order if:

- The user has access to the event.
- The user has permission to create or update orders.
- The partner belongs to the same workspace as the event.
- The partner is selectable according to partner status rules.

## Data Model Notes

## Partner Record

Suggested fields:

- `id`
- `workspace_id`
- `name`
- `type`
- `status`
- `website`
- `email_domain`
- `phone`
- `notes`
- `created_by_user_id`
- `updated_by_user_id`
- `archived_at`
- `deleted_at`
- `created_at`
- `updated_at`

## Partner Contact Record

Suggested fields:

- `id`
- `workspace_id`
- `partner_id`
- `first_name`
- `last_name`
- `email`
- `phone`
- `role`
- `notes`
- `is_primary`
- `status`
- `created_by_user_id`
- `updated_by_user_id`
- `archived_at`
- `deleted_at`
- `created_at`
- `updated_at`

`workspace_id` may be stored directly on partner contacts for easier scoping, but `partner_id` remains the source of ownership.

Contact `status` values in MVP are Active and Archived only.

## Partner Type Field

Partner type may be a predefined enum or configurable later.

Suggested MVP values:

- Artist
- Agency
- Crew company
- Supplier
- Sponsor
- Press
- Security
- Hospitality
- Volunteer organization
- Other

## Partner Status Field

MVP statuses:

- Active
- Archived

Inactive is not part of MVP.

Deletion should be represented separately from status.

## Historical Snapshot Notes

Orders should preserve enough recipient information to remain understandable even if a partner contact changes later.

For example, an order email recipient snapshot may include:

- Partner contact id
- Recipient name at send time
- Recipient email at send time
- Sent at
- Portal token id

This prevents historical order views from becoming confusing when contact details change.

## Important Behaviors

## Creating a Partner

When creating a partner:

- User must be authenticated.
- User must have active workspace membership.
- User must have permission to create partners.
- Partner must be created in the active workspace.
- Partner name must be valid.
- Duplicate detection may warn on similar names.
- Activity should be recorded.

## Updating a Partner

When updating a partner:

- User must have partner update permission.
- Partner must belong to the active workspace.
- Updated fields must be validated.
- Activity should be recorded for important changes.

## Creating a Partner Contact

When creating a partner contact:

- User must have permission to create partner contacts.
- Partner must belong to the active workspace.
- Email should be valid if provided.
- Contact should be connected to the partner.
- Activity should be recorded.

## Updating a Partner Contact

When updating a partner contact:

- User must have permission to update partner contacts.
- Contact must belong to a partner in the active workspace.
- Updated fields must be validated.
- Existing order history should remain understandable.
- Activity should be recorded for important changes.

Changing a partner contact's email address does not invalidate existing order portal tokens. Portal tokens are order-scoped (see [Orders domain](orders.md)), not contact-scoped. To revoke partner access, rotate or revoke the order portal token explicitly.

## Selecting a Partner for an Order

When selecting a partner for an order:

- User must have order create or order update permission.
- User must have access to the event.
- Event must belong to the active workspace.
- Partner must belong to the same workspace.
- Partner should be active unless product rules allow inactive or archived partners.
- At least one partner contact should be selected before sending an order.

## Sending an Order to Partner Contacts

When sending an order:

- Order must belong to an event in the same workspace as the partner.
- Selected contacts must belong to the selected partner.
- Recipient snapshots should be stored.
- Portal links should be generated per contact or per recipient depending on product rules.
- Order email should use the selected event template.
- Activity should be recorded.

## Archiving a Partner

When archiving a partner:

- User must have partner archive permission.
- Partner must belong to the active workspace.
- Partner should be hidden from default partner lists.
- Existing orders must remain valid.
- Existing activity must remain readable.
- Activity should be recorded.

## Restoring a Partner

When restoring a partner:

- User must have partner restore permission.
- Partner must belong to the active workspace.
- Partner should become visible in normal partner lists again.
- Activity should be recorded.

## Deleting a Partner

If deletion is supported (the row is preserved, not hard-deleted):

- User must have partner soft delete permission.
- Partner must belong to the active workspace.
- Partner should be hidden from normal lists.
- Existing orders and activity must remain historically valid.
- Related contacts should either be hidden or marked as unavailable according to product rules.
- Activity should be recorded.

Partners used in historical orders should not be hard-deleted.

## Searching and Filtering Partners

Partner lists should support:

- Search by name
- Search by contact name
- Search by contact email
- Filter by type
- Filter by status
- Filter by archived state

## Reusing Partners Across Events

A partner can be selected for orders in multiple events.

The partner record should not be duplicated per event.

Event-specific information belongs to the order, not the partner.

Examples of event-specific order information:

- Attendee allocation
- Item allocation
- Deadline
- Approval behavior
- Portal link
- Order status
- Event-specific notes
- Submitted attendees

## Security Rules

- Never return partner data without verifying workspace membership.
- Never return partner data from another workspace.
- Never allow a partner from one workspace to be used in an event from another workspace.
- Never allow a contact from one partner to receive an order for another partner unless explicitly moved or selected through valid rules.
- Portal access must not expose the full partner record unless allowed by the order portal design.
- Portal access must not expose unrelated partner contacts.
- Partner contact emails should be treated carefully because they are used for external access.
- Partner and contact changes should be auditable.

## Activity Log

Suggested activity log entries:

- Partner created
- Partner updated
- Partner archived
- Partner restored
- Partner deleted
- Partner contact created
- Partner contact updated
- Partner contact archived
- Partner contact removed
- Partner selected for order
- Order sent to partner contact
- Portal opened by partner contact

Activity should include:

- Actor
- Workspace
- Partner
- Partner contact where applicable
- Related event where applicable
- Related order where applicable
- Action type
- Timestamp
- Relevant metadata

## Open Questions

- Future: Should partner type become configurable per workspace?
- Future: Should partners support tags?
- Future: Should archived partners still appear in order filters for historical events?
- Future: Should partners get their own login accounts, or remain portal-only?