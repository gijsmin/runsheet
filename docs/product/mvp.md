# MVP Scope

## Purpose

This document defines the initial product scope for Runsheet.

The MVP should support the full operational attendee management flow for an event: setup, partner orders, attendee collection, item allocation, approvals, personalized briefings, check-in, and basic reporting.

## Objective

The MVP should allow a workspace to manage event attendees with enough control and structure to replace spreadsheets, email threads, manual forms, and disconnected check-in lists.

The MVP is successful when an organizer can:

- Create an event.
- Configure guestlists.
- Configure custom fields per guestlist.
- Configure event items.
- Manage workspace partners.
- Send an order to a partner.
- Allow the partner to submit attendees through a secure portal.
- Allow the partner to request or assign items within the order allocation.
- Review pending attendees and item requests.
- Approve, decline, or request changes.
- Provide personalized briefing pages to attendees.
- Check attendees in.
- Issue items.
- View basic reports and activity history.

## Included in MVP

## Workspaces

The MVP includes basic workspace management.

Required capabilities:

- Create or join a workspace.
- View workspace members.
- Invite users to the workspace.
- Assign workspace-level roles.
- Manage workspace-level permissions through predefined roles.
- Switch between workspaces if the user belongs to multiple workspaces.

Roles and permissions are managed at workspace level.

Event-specific access in MVP is supported through event memberships that connect workspace members to either system event roles or custom event roles for the same event. Custom workspace roles and custom event roles are both part of MVP.

## Authentication

The MVP includes user authentication.

Required capabilities:

- User registration
- Login
- Logout
- Session handling
- Password reset
- Basic account settings

Authentication must support secure access to workspaces.

## Roles, Permissions, and Event Memberships

The MVP includes role-based authorization with workspace roles plus event memberships.

Required capabilities:

- Predefined system workspace roles
- Predefined system event roles
- Custom workspace role CRUD with curated permission sets
- Custom event role CRUD with event-scoped permission sets
- Permission-based backend authorization (workspace-scoped via workspace role; event-scoped via the union of workspace role and event memberships)
- Granting and revoking event memberships (a membership may reference a system event role or a custom event role for the same event)
- Permission checks for protected actions
- UI visibility based on permissions where useful

Required predefined workspace roles:

- Owner
- Admin
- Event Creator
- Guestlist Manager
- Check-in Staff
- Viewer

Required predefined system event roles:

- Event Manager
- Guestlist Manager
- Check-in Staff
- Viewer

Authorization rules in MVP:

- Workspace roles authorize workspace-scoped actions and may also carry workspace-wide event permissions. Owner and Admin carry the full operational event permission set, so they act on every event in the workspace through the workspace role alone.
- `event.create` is workspace-scoped because no target event exists when an event is being created. It sits on Owner, Admin, and Event Creator workspace roles.
- For event-scoped actions the backend unions the workspace role's permissions and the event membership role permissions for the target event. Workspace role event permissions therefore apply workspace-wide; event membership role permissions apply to one specific event.
- Workspace creation does not create an event membership. The Owner workspace role already grants workspace-wide operational event permissions.
- Invited members are assigned only a workspace role at accept time. Event memberships (each scoped to one event) are granted separately for members whose workspace role does not already cover the event-scoped action.

Permissions should cover at least:

- Workspace management
- Member management
- Role management
- Event creation
- Event membership management
- Event operations (via event memberships)
- Partner management
- Guestlist management
- Attendee management
- Order management
- Approval management
- Item management
- Template management
- Briefing management
- Check-in
- Reporting
- Activity viewing

Backend permission checks are mandatory. Backend permission checks must include workspace context and, for event-scoped actions, event context.

Frontend permission checks are not a security boundary.

## Events

The MVP includes event management.

Required capabilities:

- Create event
- Edit event details
- View event list
- View event overview
- Archive event
- Show event lifecycle state
- Create event dates
- Update event dates
- Remove event dates
- Support one or more event dates per event
- Name event dates
- Mark event dates as show days
- Show event schedule and location
- View operational event summary

Event lifecycle:

- `status` is stored on the event with values `draft`, `active`, `archived`.
- Schedule display states (upcoming, current, past) are derived from `event_dates` at read time when `status` is `active`.
- Draft and archived override the date-derived display state.
- Event timezone is required. Event image is optional.
- An event must have at least one event date before moving out of draft.

Events belong to a workspace.

## Guestlists

The MVP includes event-specific guestlists.

Required capabilities:

- Create guestlists within an event
- Edit guestlist details
- View guestlists in event navigation
- Place attendees in a guestlist
- Show attendee count per guestlist
- Configure guestlist-specific custom fields
- Configure sticky fields per guestlist and view

Default examples:

- Guests
- Crew
- Artists
- Press
- VIPs
- Sponsors
- Volunteers

## Custom Fields

The MVP includes custom fields for attendee data.

Required capabilities:

- Create custom fields for a guestlist
- Edit custom field configuration
- Mark fields as required
- Configure field type
- Configure field visibility
- Configure sticky fields for important views
- Store custom field values per attendee
- Validate required fields during attendee creation and portal submission

Supported field types for MVP:

- Text
- Long text
- Email
- Phone
- Number
- Date
- Select
- Multi-select
- Checkbox

Sticky field support should exist for:

- Attendee list
- Attendee detail view
- Attendee create drawer
- Attendee edit drawer
- Check-in view

## Attendees

The MVP includes attendee management.

Required capabilities:

- Create attendee manually
- Edit attendee
- Soft-delete attendee where allowed
- View attendee list
- Search attendees
- Filter attendees
- Group attendees by status
- View attendee detail panel or page
- Place attendee in a guestlist
- Fill identity fields
- Fill custom fields
- Add internal notes
- Add related attendees
- Assign items
- View approval status
- View check-in status
- View attendee activity

Core identity fields:

- Name (a single field, always required)
- Email (a core field, required only when the guestlist requires it)

Phone is not a core attendee field. When phone numbers are needed, configure a custom field of type `phone` on the relevant guestlist.

Attendees have a human-readable display ID rendered as `${guestlist.code_prefix}-${attendee.display_number}`, for example `CRW-42`. The `display_number` is stored on the attendee, increments per event, and is unique per event. The rendered string is not stored. See the [Attendees domain](../domains/attendees.md) and the [Guestlists domain](../domains/guestlists.md).

There is no attendee archive state. Soft-delete is the only removal mechanism in MVP, and it is allowed only for attendees with no meaningful history (no activity, no issued items, no order history, no check-in history). Attendees with history should be Declined instead.

Attendees belong to an event and guestlist.

## Partners

The MVP includes workspace-level partner management.

Required capabilities:

- Create partner
- Edit partner
- View partner list
- Add partner contacts
- Edit partner contacts
- Reuse partners across events
- Link partner to event orders

Partners belong to the workspace.

Partners do not belong directly to one event.

## Orders

The MVP includes partner orders.

Required capabilities:

- Create order for an event and partner
- Select partner contacts
- Configure order deadline
- Configure allowed guestlist or guestlists
- Configure attendee allocation
- Configure item allocation
- Configure approval behavior
- Send order email
- Generate secure order portal link
- Track order status
- View order overview
- View order attendees
- View order item requests
- View order activity
- Review partner order
- Approve order
- Decline order
- Request changes

MVP order statuses:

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

Orders also have a human-readable display code rendered as `ORD-${order.display_number}`, for example `ORD-42`. The `display_number` is stored on the order, increments per event, and is unique per event. The rendered string is not stored. See the [Orders domain](../domains/orders.md).

## Order Portal

The MVP includes an external partner order portal.

Required capabilities:

- Access portal through secure link
- Show event and order details
- Show deadline
- Show attendee allocation
- Show item allocation
- Add attendees
- Edit attendees where allowed
- Remove attendees where allowed
- Fill required custom fields
- Assign or request items within allocation
- Show approval status
- Submit order for review
- View changes requested by organizer
- Resubmit after changes where allowed

Portal users do not need full Runsheet accounts.

Portal access is scoped to one order.

For MVP, each order has one shared portal token. All selected partner contacts share the same portal link. Order Contact records track who received the invite email. Per-contact portal attribution is not part of MVP.

Order file uploads are not part of MVP.

## Items

The MVP includes event-specific items.

Required capabilities:

- Create event item
- Edit event item
- Configure item name and description
- Configure item category or type
- Configure item scope (whole event or one or more event dates)
- Reference event dates when scoping items
- Assign items to attendees
- Support item quantities
- Approve item requests
- Decline item requests
- Revoke item assignments where allowed
- Issue approved items during check-in
- Track issued quantity
- Show item usage and allocation

Item scopes:

- Whole event
- One or more event dates

Example items:

- VIP credential
- Parking pass
- Meal voucher
- Backstage wristband
- Accreditation badge

## Item Allocation

The MVP includes allocation of items to orders.

Required capabilities:

- Allocate item quantities to an order
- Track requested quantity
- Track approved quantity
- Track pending quantity
- Track remaining quantity
- Prevent requests above allocation unless explicitly allowed
- Apply approval behavior per order or item setting
- Show allocation summary on order detail

Example:

- 20 attendee slots allocated
- 10 VIP credentials allocated
- 8 parking passes allocated
- 60 meal vouchers allocated

## Approvals

The MVP includes approval workflows for attendees, item requests, and orders.

Required capabilities:

- Auto-approve based on order settings
- Manual review based on order settings
- Show pending attendees
- Show pending item requests
- Approve attendee
- Decline attendee
- Approve item request
- Decline item request
- Request changes on order
- Approve order
- Decline order
- Record approval activity

Approval should be visible in:

- Event overview
- Order detail
- Attendee list
- Attendee detail
- Item allocation overview
- Activity history

## Event Templates

The MVP includes event-level templates.

Templates belong to an event. Templates are not workspace-level records.

Templates have a type. MVP types:

- briefing_page
- order_page
- attendee_email
- order_email

Template content is stored as a strict, typed `TemplateDocument` (Tiptap is the dashboard editor runtime only).

Required capabilities:

- Configure briefing page templates (type `briefing_page`)
- Configure order page templates (type `order_page`)
- Configure attendee email templates (type `attendee_email`)
- Configure order email templates (type `order_email`)
- Use variables in templates

Template selection:

- A guestlist selects its briefing template through `briefing_template_id`.
- An order selects its portal and email templates by template id.
- Selectors must validate event ownership and type compatibility.

## Personalized Briefing Pages

The MVP includes personalized attendee briefing pages.

Briefing pages are rendered on demand from event templates of type `briefing_page`. There are no separate briefing page records in MVP.

Required capabilities:

- Render briefing page for attendee on demand
- Style briefing page using the selected event template
- Personalize content with attendee data
- Include event information
- Include guestlist-specific information
- Include item-specific information where relevant
- Provide secure briefing page access through a per-attendee briefing code
- Track basic access activity where useful

Selection and access:

- Guestlists select the briefing template through `briefing_template_id`.
- The selected template must belong to the same event and have type `briefing_page`.
- Each attendee receives a briefing code at attendee creation; the link containing the code resolves to that attendee.
- Implementations store `briefing_token_hash` on the attendee record. Raw briefing codes are not persisted.
- Rotating the briefing code invalidates previously issued links.
- Rendering decides whether the attendee is allowed to view the briefing page based on event, attendee, and product rules.

Briefing pages should support personalized operational information, such as:

- Arrival instructions
- Parking instructions
- Credential pickup instructions
- Schedule information
- Contact information
- Guestlist-specific notes
- Assigned item information

## Check-in

The MVP includes check-in.

Required capabilities:

- Open check-in interface per event
- Search attendees
- Filter attendees
- View sticky custom fields
- View attendee identity
- View guestlist
- View approval state
- View assigned items
- View pending items
- View approved items
- Check attendee in
- Undo check-in where allowed
- Issue approved items
- Track issued quantity
- Show already issued items
- Add extra items where allowed
- Record check-in activity

Check-in scope and behavior:

- Check-in has no stations in MVP.
- Check-in records can optionally reference an event date through `event_date_id`.
- If `now()` falls inside an event date window (between its `starts_at` and `ends_at`), the UI should preselect it. If multiple match, prefer the first show day. Events with a single event date can skip or hide the date selector.
- Pending attendees cannot be checked in. A user with approval permission must approve the attendee first, then check them in.
- Undo check-in is included in MVP. Undoing check-in does not automatically undo issued items.
- Searching by Attendee ID uses the rendered display ID (e.g. `CRW-42`). Lookup parses on the last hyphen and resolves the attendee by `(event_id, display_number)`. The prefix is informational.

The check-in interface should prioritize speed and clarity.

## Activity History

The MVP includes activity history.

Required capabilities:

- Record important operational actions
- Show activity per event
- Show activity per order
- Show activity per attendee
- Include actor where available
- Include timestamp
- Include relevant metadata

Activity examples (canonical activity type strings in parentheses, see [activity.md](../domains/activity.md)):

- Event created (`event.created`)
- Guestlist created (`guestlist.created`)
- Partner created (`partner.created`)
- Order sent (`order.invite_sent`)
- Portal opened (`order.portal_opened`)
- Order submitted (`order.submitted`)
- Attendee created (`attendee.created`)
- Attendee submitted (`attendee.submitted`)
- Attendee approved (`attendee.approved`)
- Attendee declined (`attendee.declined`)
- Item requested (`assigned_item.requested`)
- Item approved (`assigned_item.approved`)
- Item declined (`assigned_item.declined`)
- Item issued (`assigned_item.issued`)
- Attendee checked in (`checkin.performed`)
- Role changed (`workspace.member_role_changed`)

## Reports

The MVP includes basic reporting.

Required capabilities:

- Event attendee totals
- Guestlist attendee totals
- Order progress summary
- Approval summary
- Item allocation summary
- Item usage summary
- Check-in summary
- CSV export
- PDF export

Frontend chart rendering uses Recharts. PDF exports are generated from structured report data, not from the rendered Recharts components on screen.

Reports should support operational review before, during, and after the event.

## Files and Uploads

The MVP includes shared upload infrastructure for a small set of file kinds.

MVP file kinds:

- `workspace_logo`
- `event_image`
- `user_avatar`
- `template_media` (uploaded media embedded in `briefing_page`, `order_page`, `attendee_email`, and `order_email` templates)
- `downloadable_item_file` (downloadable assigned item files generated lazily on first download)

Linking foreign keys are referenced consistently with `*_file_id`:

- `workspaces.logo_file_id`
- `events.image_file_id`
- `users.avatar_file_id`
- `assigned_items.download_file_id` (kind `downloadable_item_file`)
- Template content references uploaded media inside the template content via `file_id` references; permanent URLs are not stored.

Files have an ownership scope: workspace-scoped (workspace logo), event-scoped (event image, template media, downloadable item file), or user-scoped (user avatar). User avatars are user-scoped and do not require a workspace. Records do not store image URLs, MIME types, or storage keys; those are looked up from the file record at read time. See the [Files domain](../domains/files.md).

Order file uploads are not part of MVP. Portal users do not upload files in MVP. Order attachments are reserved for a future version.

## Out of Scope for MVP

The following are not part of the MVP:

- Public ticket sales
- Payment processing for attendees
- Seat maps
- Full event scheduling
- Native mobile app
- Offline check-in
- QR code scanning
- Complex inventory management
- Supplier contract management
- Full CRM functionality
- Advanced marketing automation
- Advanced analytics
- White-label domains
- Multi-language portal support
- Custom workspace-level template library
- Partner user accounts
- Public event discovery pages
- Accounting or invoicing
- Complex workflow automation
- Recurring events
- Event cloning
- Bulk import from every possible external format
- Order file uploads and partner attachments
- Stored report exports as files

System event roles, custom event roles, and event memberships are all included in MVP. Workspaces and events can both define custom roles with curated permissions.

Some of these may be added later, but they should not block the first usable product.

## MVP Product Flows

## Flow 1: Event Setup

1. User creates an event.
2. User configures basic event details.
3. User creates guestlists.
4. User configures custom fields per guestlist.
5. User marks important fields as sticky.
6. User creates event items.
7. User configures event templates.
8. User grants event memberships to workspace members, selecting an event role (system or custom) for each.

## Flow 2: Partner Order Setup

1. User creates or selects a workspace partner.
2. User adds partner contact persons.
3. User creates an order for an event.
4. User selects the partner and contacts.
5. User configures attendee allocation.
6. User configures item allocation.
7. User configures approval behavior.
8. User sets a deadline.
9. User sends the order email.

## Flow 3: Partner Portal Submission

1. Partner contact receives email.
2. Partner contact opens secure portal link.
3. Partner contact views order details.
4. Partner contact adds attendees.
5. Partner contact completes required fields.
6. Partner contact assigns or requests items.
7. Partner contact submits order.
8. System applies auto-approval or marks items and attendees as pending review.

## Flow 4: Internal Review

1. Event manager opens order detail.
2. Event manager sees pending attendees and pending item requests.
3. Event manager reviews attendee data.
4. Event manager approves or declines attendees.
5. Event manager approves or declines item requests.
6. Event manager approves the order or requests changes.
7. Activity history is updated.

## Flow 5: Attendee Operations

1. User opens attendee list.
2. User searches, filters, sorts, or groups attendees.
3. User opens attendee detail.
4. User edits identity fields or custom fields.
5. User manages assigned items.
6. User adds notes or related attendees.
7. User reviews activity history.

## Flow 6: Personalized Briefing

1. Event team creates a briefing template as an event template of type `briefing_page`.
2. Guestlist is configured with `briefing_template_id` pointing at that template.
3. Attendee receives a briefing link containing the briefing code.
4. Attendee opens the briefing link.
5. System resolves the attendee from the briefing code and renders the selected guestlist template with allowed context.
6. System updates `briefing_last_opened_at` and increments `briefing_open_count`.
7. Access activity may be recorded.

## Flow 7: Check-in

1. Check-in staff opens event check-in.
2. Staff searches for attendee.
3. Staff verifies attendee identity and sticky fields.
4. Staff reviews assigned items.
5. Staff checks attendee in.
6. Staff issues approved items.
7. System records check-in and item issuing activity.

## MVP Quality Requirements

## Security

- Workspace data must be isolated.
- Portal access must be scoped to one order.
- Backend permission checks are required.
- Sensitive links must be hard to guess.
- Users must not access events outside their workspace.

## Reliability

- Check-in and item issuing must avoid duplicate or unsafe state changes.
- Approval actions must be auditable.
- Portal submissions must respect allocation and validation rules.
- Issued items must not be silently removed.

## Usability

- Event managers should see pending work clearly.
- Partner portal should be simple and focused.
- Check-in should be fast.
- Important attendee fields should be visible where needed.
- Empty, loading, and error states should be handled.

## Data Integrity

- Attendees must belong to one event.
- Attendees must be placed in a guestlist.
- Guestlist custom fields must validate according to configuration.
- Orders must belong to one event and one workspace partner.
- Items must belong to one event.
- Item assignments must be tied to attendees.
- Issued items must remain traceable.
- Activity history should preserve important state changes.

## Deletion Policy

Hard deletion is avoided for operational records with history. Soft deletion is used where removal is needed.

- Events should not be hard-deleted. If deletion exists, it is soft deletion.
- Attendees may be soft-deleted only when they have no meaningful history (no activity, no issued items, no order history, no check-in history). Attendees with meaningful history should be Declined instead of removed. There is no attendee archive state.
- Issued items must remain traceable and must not be silently removed.
- Partners used in historical orders should not be hard-deleted.
- Activity should not be hard-deleted in normal product usage.

## Success Criteria

The MVP is ready when a workspace can run a realistic event workflow from setup to check-in:

1. Create an event.
2. Configure guestlists and custom fields.
3. Configure items and event templates.
4. Create partners and contacts.
5. Send partner orders.
6. Receive partner submissions through the portal.
7. Review and approve attendees and item requests.
8. Manage attendees internally.
9. Provide personalized briefing pages.
10. Check attendees in.
11. Issue items.
12. Review activity and basic reports.
