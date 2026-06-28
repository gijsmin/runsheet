# Domain: Orders

## Purpose

An order is a controlled event-specific request sent from the organizer to a partner.

Orders let the event team delegate attendee collection and item requests to external partners while keeping control over allocation, approval, deadlines, portal access, and operational state.

Orders belong to an event and reference a workspace partner.

## Core Concepts

## Order

An order represents one controlled request from the organizer to one partner for one event.

Examples:

- Artist entourage order for an agency
- Crew accreditation order for a supplier
- Press guestlist order for a press agency
- Sponsor guest order for a sponsor
- Bar crew order for a hospitality company
- Volunteer list order for a coordinator

An order can allow the partner to:

- Add attendees
- Edit attendees
- Submit attendee details
- Request or assign items
- Upload files where allowed
- Submit the order for review
- Receive change requests
- Reopen and resubmit where allowed

## Partner

A partner is the external party connected to the order.

Partners belong to the workspace and can be reused across events.

An order references one partner.

## Partner Contact

A partner contact is a person connected to the partner.

Partner contacts can receive order emails and access the order portal.

An order can have one or more selected partner contacts.

A partner contact is not a workspace member by default.

## Order Portal

The order portal is the external partner-facing interface for one order.

The portal allows partner contacts to manage attendees and items within the rules configured by the organizer.

Portal access is scoped to the order.

## Portal Token

A portal token is a secure token that grants access to one order portal.

For MVP, there is one portal token per order. All selected partner contacts share the same portal link.

Portal tokens must not grant access to the internal workspace.

## Order Templates

Orders use generic event templates defined in [docs/domains/templates.md](templates.md). The order portal and the order email are both rendered from event templates of specific types.

The order portal uses a template of type `order_page`. The order email uses a template of type `order_email`.

Both templates must belong to the same event as the order.

Template content is stored as a strict, typed `TemplateDocument` (Tiptap is the dashboard editor runtime only). See [docs/domains/templates.md](templates.md).

## Order Portal Template

An order portal template controls the structure, content, and styling of the order portal.

It is an event template of type `order_page`.

In MVP, an order portal uses a fixed step set:

- Welcome
- Attendees
- Items
- Submit

Configurable portal steps are reserved for a future version.

## Order Email Template

An order email is sent to partner contacts.

It is rendered from an event template of type `order_email`.

It contains event information, order instructions, deadline information, and a portal link.

## Order Status

Order status describes the state of a partner order through its
lifecycle.

MVP statuses:

- Draft
- Sent
- Submitted
- Pending review
- Changes requested
- Approved
- Declined
- Locked
- Closed

Portal opened is not a stored status. It is derived from `portal_last_opened_at` on the order and from portal activity.

## Order Code

An order has a human-readable display code rendered as `ORD-${order.display_number}`.

Examples:

- `ORD-1`
- `ORD-42`
- `ORD-19283`

Rules:

- `display_number` is stored on the order.
- `display_number` increments per event.
- `display_number` is unique per event.
- There is no zero-padding and no fixed width.
- The rendered code is **not stored**. It is derived from `display_number` at read time.

## Draft

The order is being prepared internally.

The partner does not yet have portal access unless explicitly opened for testing.

## Sent

The order email has been sent to one or more partner contacts.

The portal is available if portal access is active.

## Submitted

The partner has submitted the order.

Submission means the partner considers the current attendees and item requests ready for review or processing.

## Pending Review

The order contains attendees, item requests, or changes that require manual review.

Pending review should be visible to event managers.

## Changes Requested

The event team has requested changes from the partner.

The portal may be reopened for editing depending on settings.

## Approved

The order has been approved by the event team.

Approval may approve the order as a workflow object, but attendee and item approval behavior should remain explicit and auditable.

## Declined

The order has been declined.

Declined orders should remain traceable for activity and reporting.

## Locked

The order is no longer editable by the partner.

Locking can happen manually or automatically after approval.

## Closed

The order is permanently closed for partner portal access.

Closed orders should remain visible internally for history.

Closing an order should not hard-delete data.

## Approval Mode

Approval mode determines how submissions from the partner are handled.

Suggested MVP approval modes:

- Auto-approval
- Manual review

## Auto-Approval

Auto-approval means submitted attendees and item requests are approved automatically if they pass validation and allocation rules.

Auto-approval does not bypass limits, required fields, event access, portal access, or item scope rules.

## Manual Review

Manual review means submitted attendees and item requests become pending until an authorized internal user approves or declines them.

Manual review should make pending work visible in the order overview, event overview, approval queues, attendee list, and item request views.

## Deadline

The deadline is the date or time by which the partner should submit the order.

Deadline behavior may control whether the partner can:

- Add attendees
- Edit attendees
- Request items
- Upload files
- Submit changes

## Attendee Allocation

Attendee allocation defines how many attendees the partner may submit through the order.

In MVP, attendee allocation is order-level only: `max_attendees` on the order. Per-guestlist attendee allocation is reserved for a future version.

Examples:

- Partner may submit up to 20 attendees in total.
- Partner may submit attendees into one or more allowed guestlists, but the total is bounded by `max_attendees`.

## Guestlist Access

An order can allow one or more guestlists.

Partner contacts can only submit attendees into guestlists allowed by the order.

Guestlist-specific required fields and custom fields apply in the portal.

## Item Allocation

Item allocation defines which items the partner may request or assign, and in what quantity.

Item allocation can apply to:

- Whole event items
- Items limited to specific event dates
- One item across multiple event dates
- Multiple item types in the same order

Examples:

- 20 VIP credentials for the whole event
- 8 parking passes for Show 1
- 60 meal vouchers across Show 1 and Show 2
- 10 backstage wristbands for the whole event

## Item Request

An item request is an assigned item created or requested through the order.

Assigned items are stored as individual rows in the items domain.

The order UI may group item requests by item, event date, status, attendee, or approval state.

## Request Above Allocation

Requests above allocation are not supported in MVP. The portal blocks submissions that exceed allocation. Allowing requests above allocation is reserved for a future version.

## Partner Edits After Submit

This setting controls whether the partner can change attendees or items after submitting the order.

If disabled, submitting the order locks partner editing until the event team reopens the portal or requests changes.

## Auto-Lock After Approval

This setting controls whether the order becomes locked automatically when fully approved.

When locked, the partner can view the portal where allowed but cannot edit attendees or items.

## File Uploads

Order file uploads are not part of MVP. Portal users do not upload files in MVP.

Future versions may support partner file uploads for documents such as riders, contracts, photos, passport scans, travel documents, and production documents. When that lands, it is expected to use the [Files domain](files.md) with a future `order_attachment` kind. Until that lands, no `allow_file_uploads` setting, no order file record, and no portal upload UI exist.

Order portal and order email templates may still include uploaded media through template media files. Template media is managed by the [Templates domain](templates.md) and the [Files domain](files.md), not by order upload. Internal users with template management permission upload that media; portal users do not.

## Required Attendee Fields

An order portal should display and enforce required attendee fields.

Required fields are based on:

- Name, which is always required
- Guestlist settings for core fields such as email
- Guestlist custom fields marked as required
- Order or portal-specific visibility rules where applicable

## Optional Attendee Fields

Optional attendee fields are fields the partner may complete but is not required to complete.

Optional fields can include core fields and custom fields allowed by the guestlist and portal configuration.

## Ownership and Boundaries

## Event Boundary

An order belongs to exactly one event.

The order can only create or manage attendees, item requests, files, and activity inside that event.

## Workspace Boundary

An order belongs to one workspace indirectly through its event.

The referenced partner must belong to the same workspace as the event.

## Partner Boundary

An order references one workspace partner.

Selected partner contacts must belong to that partner.

## Guestlist Boundary

An order can allow one or more guestlists from the same event.

The portal must not expose guestlists that are not allowed by the order.

## Attendee Boundary

Attendees created through an order belong to the order.

The order portal can only access attendees connected to that order.

Internal users can view order attendees if they have access to the event and the required permissions.

## Item Boundary

Item requests created through an order belong to attendees in that order.

Items must belong to the same event.

Date-scoped item allocation must reference event dates from the same event.

## Portal Boundary

Portal access is scoped to the order.

Portal users are not workspace members by default.

Portal users must not access unrelated orders, events, partners, attendees, items, reports, or activity.

## Template Boundary

Order emails and order portals use event templates defined in [docs/domains/templates.md](templates.md).

Order portals use templates of type `order_page`. Order emails use templates of type `order_email`.

Templates belong to the event, not the workspace. An order may only reference templates from the same event.

## Lifecycle

## Order Creation

An internal user creates an order inside an event.

Required data:

- Event
- Partner
- Partner contact or contacts
- Approval mode
- Deadline where applicable
- Attendee allocation
- Allowed guestlist or guestlists
- Item allocation where applicable
- Portal template (event template of type `order_page`)
- Order email template where applicable (event template of type `order_email`)

## Order Drafting

In Draft state, the internal user can configure the order before sending.

Typical draft actions:

- Select partner
- Select contacts
- Configure guestlists
- Configure attendee allocation
- Configure item allocation
- Configure approval mode
- Configure deadline
- Select portal template (type `order_page`)
- Select order email template (type `order_email`)
- Review order

## Sending Order

Sending an order sends an email to selected partner contacts and creates or activates portal access.

Sending should record:

- Recipient contacts
- Recipient email snapshot
- Sent time
- Portal token or tokens
- Email template used
- Sending actor

## Portal Opening

When a partner contact opens the portal:

- Portal token is validated.
- Order state is checked.
- Portal access is checked.
- Last opened time may be updated.
- Activity is recorded.

## Partner Editing

A partner can edit attendees and item requests while the order allows editing.

Editing depends on:

- Order status
- Deadline
- Partner edits after submit setting
- Lock state
- Allowed guestlists
- Allowed fields
- Attendee allocation
- Item allocation
- Approval mode

## Order Submission

The partner submits the order for review or processing.

Submission should validate:

- Required attendee fields
- Attendee allocation
- Item allocation
- Item date scope
- Guestlist access
- Order state
- Deadline rules

After submission:

- Auto-approved attendees and items become approved.
- Manually reviewed attendees and items become pending.
- The order status updates to Submitted or Pending review.
- Activity is recorded.

## Internal Review

An internal user reviews submitted attendees and item requests.

The review page should make visible:

- Pending attendees
- Pending item requests
- Requested quantities
- Approved quantities
- Declined requests
- Allocation usage
- Partner activity
- Portal status

## Requesting Changes

An internal user can request changes from the partner.

Requesting changes should:

- Record a message or reason where supported.
- Change the order state to Changes requested.
- Reopen portal editing if allowed.
- Notify partner contacts where supported.
- Record activity.

## Approving Order

An internal user can approve the order.

Approving the order should:

- Require order approval permission.
- Resolve or confirm pending attendee and item review depending on product rules.
- Mark the order as Approved.
- Optionally lock the order if auto-lock after approval is enabled.
- Record activity.

Approval behavior should be explicit. Approving the order must not accidentally approve invalid or out-of-allocation requests unless product rules intentionally allow it.

## Declining Order

An internal user can decline the order.

Declining the order should:

- Require permission.
- Mark the order as Declined.
- Preserve attendees, item requests, files, and activity for history.
- Restrict further partner editing unless reopened by an authorized user.
- Record activity.

## Locking Order

An order can be locked manually or automatically.

When locked:

- Partner editing is disabled.
- Partner viewing may still be allowed.
- Internal users may still manage the order if they have permission.
- Activity is recorded.

## Reopening Order

An order can be reopened if product rules allow it.

Reopening may be used after:

- Changes requested
- Manual lock
- Deadline extension
- Accidental submission
- Additional partner changes
- Approval, when further partner edits are needed

Reopening sets `portal_active` to true (subject to product rules). After reopen, partners may edit again where the portal editing rules and deadline allow it, even if `auto_lock_after_approval` previously locked the order.

Reopening should record activity.

## Closing Order

Closing an order disables portal access and permanently removes it from active partner workflows.

Closing sets `portal_active` to false. Closed orders do not allow portal viewing in MVP; partner contacts cannot open the portal once the order is closed. Internal users continue to see the order for reporting and activity history.

Closing should not delete the order.

## Invariants

- Every order belongs to exactly one event.
- Every order belongs to exactly one workspace indirectly through its event.
- Every order references exactly one workspace partner.
- Selected partner contacts must belong to the order partner.
- An order can allow one or more guestlists.
- Allowed guestlists must belong to the same event as the order.
- An order can have attendee allocation.
- An order can have item allocation.
- Item allocations must reference items from the same event.
- Date-scoped item allocations must reference event dates from the same event.
- Portal access must be scoped to one order.
- Portal users are not workspace members by default.
- Portal users can only manage attendees connected to their order.
- Portal users can only request or assign items allowed by their order.
- Name is always required for submitted attendees.
- Email is required only if the guestlist settings require it.
- Required custom fields are based on guestlist configuration.
- Approval mode must be explicit.
- Requests above allocation are blocked in MVP. The portal must prevent submissions that exceed allocation.
- Approving an order does not auto-approve pending attendees or pending item requests; each must be approved explicitly.
- Downloadable items assigned through an order still follow item download and issuing rules.
- Closing an order must not delete attendees, item requests, files, or activity.
- Order actions must be auditable.

## Permissions

Order permissions are event-scoped.

A user can view or manage orders if:

- The user is authenticated.
- The user has active workspace membership.
- The event belongs to the active workspace.
- The union of the user's workspace role permissions and the event membership role permissions for this event includes the required order permission.

## Suggested Order Permissions

- order.view
- order.create
- order.update
- order.send
- order.lock
- order.reopen
- order.close
- order.approve
- order.decline
- order.request_changes
- order.portal.view
- order.portal.manage
- order.portal.rotate_token
- order.portal.revoke
- order.activity.view

Future-only (not MVP):

- order.files.view
- order.files.manage

## Related Permissions

Order operations often interact with partners, attendees, items, approvals, templates, portal access, reports, and activity.

Examples:

- partner.view
- partner.contacts.view
- attendee.view
- attendee.create
- attendee.update
- attendee.approve
- attendee.decline
- item.view
- item.assign
- item.approve
- item.decline
- event.templates.manage
- approval.attendees.manage
- approval.items.manage
- report.view
- activity.view

## Access Rules

An internal user can view an order if:

- The order belongs to an event in the active workspace.
- The user has access to the event.
- The user has order view permission.

An internal user can create an order if:

- The user has access to the event.
- The user has order create permission.
- The partner belongs to the same workspace.
- Selected contacts belong to the partner.

An internal user can send an order if:

- The user has order send permission.
- The order is valid.
- The order has at least one selected partner contact.
- Portal access can be generated.
- Required templates are configured or defaults are available.

An internal user can approve or decline an order if:

- The user has the relevant approval permission.
- The order belongs to an accessible event.
- The order is in a reviewable state.

A portal user can access an order if:

- The portal token is valid.
- The order portal is active.
- The order is not closed.
- The token has not expired or been revoked.

A portal user can edit an order if:

- The portal token is valid.
- The order state allows editing.
- The deadline rules allow editing.
- The order is not locked.
- The requested action is allowed by order settings.

## Data Model Notes

## Order Record

Suggested fields:

- `id`
- `workspace_id`
- `event_id`
- `partner_id`
- `display_number`
- `status`
- `approval_mode`
- `deadline_at`
- `max_attendees`
- `allow_edits_after_submit`
- `auto_lock_after_approval`
- `portal_template_id`
- `email_template_id`
- `portal_active`
- `portal_last_opened_at`
- `submitted_at`
- `approved_at`
- `declined_at`
- `locked_at`
- `closed_at`
- `created_at`
- `updated_at`
- `deleted_at`

`workspace_id` may be stored directly for easier scoping, but `event_id` remains the ownership source.

`partner_id` must reference a partner in the same workspace.

`display_number` is allocated server-side at order creation. It is monotonic per event and unique per event. A unique index on `(event_id, display_number)` is required. The rendered order code (`ORD-${display_number}`) is derived at read time and is not stored.

`portal_template_id` must reference a template from the same event with type `order_page`. `email_template_id` must reference a template from the same event with type `order_email`. See [Templates domain](templates.md).

Requests above allocation are not supported in MVP. There is no `allow_requests_above_allocation` field in MVP; the portal blocks submissions that exceed allocation.

Order file uploads are not part of MVP. There is no `allow_file_uploads` field in MVP and no order file record in MVP.

## Order Contact Record

The Order Contact Record tracks which partner contacts were selected for the order and which received the invite email. It does not carry a portal token reference.

Suggested fields:

- Id
- Workspace id
- Event id
- Order id
- Partner contact id
- Recipient name
- Recipient email
- Is primary
- Invite sent at
- Created at
- Updated at

Recipient name and recipient email are snapshots used for historical clarity.

There is no per-contact `last_opened_at` in MVP because portal access is order-level. Portal-open timing is tracked on the order via `portal_last_opened_at`.

## Order Portal Token Record

For MVP, there is one portal token per order. All selected partner contacts share the same portal link.

Suggested fields:

- `id`
- `workspace_id`
- `event_id`
- `order_id`
- `token_hash`
- `revoked_at`
- `last_used_at`
- `created_at`
- `updated_at`

Raw portal tokens are generated server-side as exactly 24 base64url characters and shown or sent at most once (in the order invite email). Only the 24-character `token_hash` is persisted.

Portal action attribution is at the order level in MVP. Per-contact portal attribution (`actor_partner_contact_id`) is not part of MVP. The Order Contact Record below tracks who received the invite email but does not carry a per-contact token reference.

## Portal Token Lifecycle

- Created or activated when the order is sent. A new raw token is generated, the token hash is stored, and `portal_active` is set to true on the order.
- Closed: closing an order sets `portal_active` to false. The token is not revoked unless explicitly rotated or revoked.
- Reopened: reopening an order sets `portal_active` to true if product rules allow it.
- Revoked: revocation sets `revoked_at` on the token record and ends portal access. Activity is recorded as `order.portal_revoked`.
- Rotated: a new raw token is generated, the new hash replaces `token_hash`, and any previously issued portal link is invalidated. Activity is recorded as `order.portal_token_rotated`.

Raw portal tokens are never stored. They are never written to activity metadata, exports, or logs.

## Order Guestlist Access Record

Suggested fields:

- `id`
- `workspace_id`
- `event_id`
- `order_id`
- `guestlist_id`
- `created_at`
- `updated_at`

In MVP, this relation only records which guestlists the order allows; attendee allocation is order-level via `orders.max_attendees`. Per-guestlist attendee allocation (`max_attendees` on this relation) is reserved for a future version.

## Order Item Allocation Record

Suggested fields:

- `id`
- `workspace_id`
- `event_id`
- `order_id`
- `item_id`
- `event_date_id`
- `limit`
- `approval_mode`
- `created_at`
- `updated_at`

`event_date_id` is optional. When empty, the allocation applies to the item for the whole event or across the item's allowed scope.

`approval_mode` can override the order approval mode for a specific item allocation where product rules allow it.

## Order File Record

Order files are not part of MVP. No order file record exists in MVP. Future versions may introduce one alongside an `order_attachment` file kind if partner file uploads are added. See [Files domain](files.md).

## Order Status Field

Suggested statuses:

- Draft
- Sent
- Submitted
- Pending review
- Changes requested
- Approved
- Declined
- Locked
- Closed

Portal opened can be represented through portal activity and last opened fields instead of a primary order status.

## Approval Mode Field

Suggested values:

- Auto-approval
- Manual review

## Important Behaviors

## Creating an Order

When creating an order:

- User must be authenticated.
- User must have active workspace membership.
- User must have access to the event.
- User must have order create permission.
- Partner must belong to the same workspace.
- Selected contacts must belong to the partner.
- Allowed guestlists must belong to the event.
- Item allocations must reference items from the event.
- Event date allocations must reference event dates from the event.
- `display_number` is allocated server-side and is unique per event. The rendered code is `ORD-${display_number}`.
- Activity should be recorded.

## Updating Order Settings

When updating order settings:

- User must have order update permission.
- Order must belong to an accessible event.
- Changes must not invalidate existing submitted data without clear handling.
- Deadline changes should be recorded.
- Allocation changes should preserve or clearly flag existing over-allocation.
- Approval mode changes should not silently rewrite past approval decisions.
- Activity should be recorded.

## Sending an Order Invite

When sending an order invite:

- User must have order send permission.
- Order must be valid.
- At least one partner contact must be selected.
- The selected order email template must belong to the same event and have type `order_email`.
- The selected order portal template must belong to the same event and have type `order_page`.
- Portal token must be created or activated.
- Recipient snapshot must be stored.
- Invite sent time should be recorded.
- Activity should be recorded.

## Opening the Portal

When a partner opens the portal:

- Token must be validated.
- Order must not be closed.
- Portal must be active.
- Token must not be revoked or expired.
- Last opened time should be updated.
- Activity should be recorded.

## Submitting an Order

When submitting an order:

- Portal token must be valid.
- Order must allow submission.
- Order must not be locked or closed.
- Deadline rules must allow submission or late submission must be explicitly allowed.
- Required attendee fields must be complete.
- Attendee allocation must be valid.
- Item allocation must be valid or over-allocation must be handled according to settings.
- Approval mode should be applied.
- Order status should update.
- Activity should be recorded.

## Applying Approval Mode

When approval mode is auto-approval:

- Valid submitted attendees become Approved.
- Valid item requests become Approved.
- Invalid or over-allocation requests are blocked in MVP and do not enter the order.

When approval mode is manual review:

- Submitted attendees become Pending.
- Submitted item requests become Pending.
- Pending work should be visible to event managers.

Item allocation approval mode may override the order-level approval mode where configured.

## Reviewing Attendees

When reviewing attendees:

- User must have attendee approval permission or order approval permission according to product rules.
- Pending attendees should be shown clearly.
- User can approve or decline attendees.
- Activity should be recorded.

## Reviewing Item Requests

When reviewing item requests:

- User must have item approval permission or order approval permission according to product rules.
- Pending item requests should be grouped by item, event date, attendee, and status where useful.
- User can approve or decline individual requests.
- User can approve grouped pending requests.
- Activity should be recorded.

## Approving Pending Item Group

When approving a grouped item request:

- The system should approve the selected individual assigned item rows.
- The grouped UI is only presentation.
- Issued, declined, or revoked rows should not be affected unless product rules explicitly allow it.
- Activity should be recorded.

## Requesting Changes

When requesting changes:

- User must have order request changes permission.
- Order must be in a state where changes can be requested.
- Change requests are message-only in MVP. The reviewer supplies a single message; structured tasks are not part of MVP.
- Portal editing should be reopened where appropriate.
- Partner contacts should be notified where supported.
- Order status should become Changes requested.
- Activity should be recorded.

## Approving an Order

When approving an order:

- User must have order approve permission.
- Order must belong to an accessible event.
- Order status should become Approved.
- Auto lock after approval should be applied if enabled.
- Activity should be recorded.

Approving an order does not automatically approve pending attendees or pending item requests. Child approval remains explicit: each pending attendee and pending item request must be approved individually before the order is considered fully resolved. Approving the order is a workflow signal, not a cascade.

## Declining an Order

When declining an order:

- User must have order decline permission.
- Order must belong to an accessible event.
- Order status should become Declined.
- Portal editing should be disabled unless reopened later.
- Attendees and item requests should remain traceable.
- Activity should be recorded.

Declining an order does not cascade-decline pending attendees or pending item requests. Pending children keep their state for traceability. Explicit child decline (or approval) remains required.

## Locking an Order

When locking an order:

- User must have order lock permission.
- Partner editing should be disabled.
- Partner viewing may remain available.
- Activity should be recorded.

## Reopening an Order

When reopening an order:

- User must have order reopen permission.
- Order must not be closed.
- Portal access should become editable according to settings.
- Deadline may need to be extended.
- Activity should be recorded.

## Closing an Order

When closing an order:

- User must have order close permission.
- Portal access should be disabled.
- Partner editing should be disabled.
- Partner viewing may be disabled depending on product rules.
- Order should remain internally visible.
- Activity should be recorded.

Closing does not delete the order.

## Managing Attendee Allocation

When managing attendee allocation:

- User must have order update permission.
- Allocation can be set at order level or per guestlist.
- Reducing allocation below existing submitted attendees should be blocked or flagged.
- Requests above allocation should follow the order setting.
- Activity should be recorded.

## Managing Item Allocation

When managing item allocation:

- User must have order update permission.
- Item must belong to the same event.
- Event date id, if provided, must belong to the same event.
- Limit must be valid.
- Reducing allocation below existing requested or approved items should be blocked or flagged.
- Activity should be recorded.

## Uploading Files

Uploading files through the portal is not part of MVP. This behavior is reserved for a future version when order file uploads are introduced through the [Files domain](files.md) with an `order_attachment` kind.

## Order Overview

The order overview should summarize:

- Attendee allocation and usage
- Item allocation and usage
- Deadline
- Portal status
- Approval mode
- Pending review actions
- Recent attendees
- Recent activity

## Order Attendees Tab

The attendees tab should show attendees connected to the order.

Useful filters:

- All
- Pending
- Approved
- Declined

Useful row information:

- Name
- Email
- Status
- Assigned item summary
- Guestlist
- Last updated

## Order Items Tab

The items tab should show item requests and approval state.

Useful grouping:

- Item
- Event date
- Approval mode
- Pending requests
- Approved requests
- Requested quantity
- Allocation limit

The UI may show grouped counts, but the backend source of truth is individual assigned item rows.

## Order Portal Tab

The portal tab should show:

- Portal state
- Portal status
- Last opened time
- Invite sent time
- Portal link
- Actions to open portal, copy link, reopen portal, and send invite
- Selected portal template
- Enabled portal steps
- Required attendee fields
- Optional attendee fields

## Order Settings Tab

The settings tab should show:

- Approval mode
- Deadline
- Max attendees
- Partner edit permissions
- Auto-lock after approval
- Lock order action
- Request changes action
- Close order action
- File upload permission (future, when file uploads ship)

## Security Rules

- Never return order data without verifying workspace membership or valid portal access.
- Never return order data without verifying event access for internal users.
- Never allow portal users to access another order.
- Never allow an order to reference a partner from another workspace.
- Never allow selected contacts from a different partner unless explicitly supported by product rules.
- Never allow guestlists from another event.
- Never allow items from another event.
- Never allow event dates from another event.
- Never allow portal submissions after close.
- Never allow portal editing when order is locked.
- Never allow auto-approval to bypass allocation rules.
- Never allow requests above allocation to be auto-approved.
- Never treat grouped item counts as the source of truth.
- Never hard-delete partner order submission data.
- Order actions should be auditable.

## Activity Log

Suggested activity log entries (canonical strings in [activity.md](activity.md)):

- `order.created`
- `order.updated`
- `order.invite_sent`
- `order.portal_opened`
- `order.portal_reopened`
- `order.portal_token_rotated`
- `order.portal_revoked`
- `order.submitted`
- `order.approved`
- `order.declined`
- `order.changes_requested`
- `order.locked`
- `order.reopened`
- `order.closed`
- `order.deadline_changed`
- `order.approval_mode_changed`
- `order.attendee_allocation_changed`
- `order.item_allocation_changed`
- Partner attendee added (`attendee.submitted`)
- Partner attendee updated (`attendee.updated`)
- Partner item requested (`assigned_item.requested`)
- Partner item removed (`assigned_item.removed`)

Activity should include:

- Actor
- Workspace
- Event
- Order
- Partner
- Partner contact where applicable
- Attendee where applicable
- Item where applicable
- Event date where applicable
- Action type
- Timestamp
- Relevant metadata

## Open Questions

- Future: Should one order support multiple partner contacts with separate activity tracking and per-contact attribution?
- Future: Should change requests support structured tasks instead of a single message?
