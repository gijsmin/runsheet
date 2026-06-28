# Core Product Flows

## Purpose

This document describes the core flows in Runsheet.

These flows explain how workspaces, event teams, partners, attendees, and check-in staff interact with the product.

Use this document to align product decisions, specs, Linear issues, and implementation work.

## Flow 1: Workspace Setup

## Goal

Allow an internal user to create or join a workspace and get the correct access.

## Actors

- Workspace owner
- Admin
- Invited user

## Preconditions

- The user has an Runsheet account or has been invited.
- The workspace exists or will be created during onboarding.

## Steps

1. User creates an account or logs in.
2. User can upload a user avatar at any time. The avatar is a user-scoped file referenced from the user record through `avatar_file_id`. It is not tied to any workspace.
3. User creates a new workspace or accepts a workspace invitation.
4. The workspace creator can upload a workspace logo. The logo is workspace-scoped and referenced from the workspace record through `logo_file_id`.
5. User is added as a workspace member.
6. User receives a workspace-level role.
7. User can access the workspace based on permissions.

## Result

The user can access the workspace and perform actions allowed by their role.

## Important Rules

- Workspaces are the top-level data boundary.
- Users access a workspace through membership.
- Each new or invited member is assigned a workspace role.
- Roles and permissions are managed at workspace level.
- Event-specific access is supported through event memberships that connect workspace members to event roles (system or custom).
- Backend permission checks are required for protected actions.
- Users must not access events, partners, orders, or attendees outside their workspace.

## Flow 2: Event Setup

## Goal

Allow a workspace to configure an event before attendee operations start.

## Actors

- Owner
- Admin
- Event manager

## Preconditions

- User belongs to the workspace.
- User has permission to manage events.

## Steps

1. User creates an event.
2. User enters basic event details.
3. User can upload an event image. The event image is event-scoped and referenced from the event record through `image_file_id`.
4. User adds one or more event dates.
5. User can name event dates and mark dates as show days.
6. User configures event location, timezone, and status.
7. User creates guestlists.
8. User configures custom fields per guestlist.
9. User marks important custom fields as sticky for relevant views.
10. User creates event items.
11. User configures item scopes for the whole event or for specific event dates.
12. User configures event templates for emails, order portals, and briefing pages. Templates may include uploaded template media; media files are event-scoped and referenced from template content by `file_id`.
13. User grants event memberships to workspace members, selecting an event role (system or custom) for each.
14. User reviews event setup from the event overview.

## Result

The event is ready for attendee management, partner orders, briefing pages, and check-in.

## Important Rules

- Events belong to a workspace.
- Event templates belong to an event.
- Guestlists belong to an event.
- Items belong to an event.
- Event dates belong to an event.
- Events should have at least one event date before they are operational.
- Items can be scoped to the whole event or to one or more event dates.
- Custom fields are configured per guestlist.
- Sticky fields can differ per view.
- Event setup must be editable only by users with the correct permissions.
- Workspace members get operational event capabilities through their workspace role (workspace-wide event permissions) and through event memberships (one per event). Owner and Admin workspace roles carry the full operational event permission set. Other workspace members need event memberships for the events they should operate on. Event memberships reference a system event role (Event Manager, Guestlist Manager, Check-in Staff, Viewer) or a custom event role and apply to one specific event (`event_id` is required).

## Flow 3: Guestlist Configuration

## Goal

Allow the event team to structure attendees by operational purpose.

## Actors

- Event manager
- Guestlist manager
- Admin

## Preconditions

- Event exists.
- User has permission to manage guestlists.

## Steps

1. User creates a guestlist.
2. User gives the guestlist a name.
3. User configures guestlist-specific custom fields.
4. User marks required fields.
5. User configures which fields are sticky in attendee views.
6. User configures which fields are sticky in check-in.
7. User saves the guestlist configuration.
8. User can start adding attendees or allowing partners to submit attendees for that guestlist.

## Result

The guestlist is ready to receive attendees.

## Important Rules

- A guestlist belongs to one event.
- An attendee must be placed in a guestlist.
- Required custom fields must be validated where applicable.
- Sticky fields affect visibility and editing priority, not the underlying data model.
- Different guestlists may require different fields.

## Flow 4: Partner Setup

## Goal

Allow the workspace to manage reusable external partners.

## Actors

- Owner
- Admin
- Event manager
- Other workspace members with partner-management permission

## Preconditions

- User belongs to the workspace.
- User has permission to manage partners.

## Steps

1. User creates a partner.
2. User enters partner details.
3. User adds one or more partner contacts.
4. User saves the partner.
5. Partner can now be used in event orders.

## Result

The partner exists at workspace level and can be reused across events.

## Important Rules

- Partners belong to the workspace.
- Partners do not belong directly to an event.
- Partner contacts do not automatically get internal workspace access.
- Partner contacts can receive order emails and access order portals.

## Flow 5: Order Creation

## Goal

Allow the organizer to send a controlled event-specific request to a partner.

## Actors

- Event manager
- Admin
- Other workspace members with order-management permission

## Preconditions

- Event exists.
- Partner exists in the workspace.
- Partner has at least one contact person.
- Guestlists and items are configured where needed.
- User has permission to manage orders.

## Steps

1. User creates a new order inside an event.
2. User selects the partner.
3. User selects one or more partner contacts.
4. User selects allowed guestlist or guestlists.
5. User configures attendee allocation.
6. User configures item allocation.
7. User configures approval behavior.
8. User sets a deadline.
9. User selects or configures the order email template.
10. User selects or configures the order portal template.
11. User reviews the order.
12. User sends the order.

## Result

The selected partner contacts receive an order email with secure portal access.

## Important Rules

- An order belongs to one event.
- An order references one workspace-level partner.
- An order can have one or more partner contacts.
- An order defines what the partner can submit or request.
- Portal access must be scoped to the order.
- Sending an order should create activity history.

## Flow 6: Partner Portal Access

## Goal

Allow a partner contact to access the order portal securely.

## Actors

- Partner contact

## Preconditions

- Order has been sent.
- Partner contact has received a portal link.
- Portal link is valid and not expired or revoked.

## Steps

1. Partner contact opens the portal link from the order email.
2. System validates the portal token.
3. System loads the order portal.
4. Partner contact sees event details, order instructions, deadline, allocation, and current submission state.
5. System records portal access activity where applicable.

## Result

The partner contact can manage the order through the external portal.

## Important Rules

- Portal access does not require a full internal Runsheet account.
- Portal access must only expose data for the linked order.
- Portal access must not expose the internal workspace.
- Portal links must be hard to guess.
- Portal access can be revoked or expire depending on order settings.

## Flow 7: Partner Attendee Submission

## Goal

Allow a partner to submit attendees for an event within the order rules.

## Actors

- Partner contact

## Preconditions

- Partner contact has valid portal access.
- Order allows attendee submission.
- Deadline has not passed, or late editing is allowed.
- Attendee allocation has remaining capacity.

## Steps

1. Partner contact opens the order portal.
2. Partner contact views attendee allocation and remaining capacity.
3. Partner contact adds an attendee.
4. Partner contact enters the attendee name. Email is required only when the guestlist requires it. Phone numbers, when needed, are entered as a custom field of type `phone` configured on the guestlist.
5. Partner contact fills required guestlist custom fields.
6. Partner contact optionally fills additional allowed fields.
7. Partner contact assigns or requests allowed items.
8. System validates required fields and allocation.
9. Partner contact saves the attendee.
10. System applies auto-approval or marks the attendee as pending review based on order settings.

## Result

The attendee is created or updated in the event and connected to the order.

## Important Rules

- Submitted attendees belong to the event.
- Submitted attendees are placed in an allowed guestlist.
- Required fields must be validated.
- Partner contacts can only use fields and guestlists allowed by the order.
- Attendee allocation must be enforced.
- Activity history should record portal submissions.
- Approval state depends on order settings.

## Flow 8: Partner Item Request

## Goal

Allow a partner to assign or request items for attendees within the order allocation.

## Actors

- Partner contact

## Preconditions

- Partner contact has valid portal access.
- Order allows item requests.
- Items have been allocated to the order.
- Attendee exists in the order.
- Item allocation has remaining capacity.

## Steps

1. Partner contact opens an attendee in the portal.
2. Partner contact views available items.
3. Partner contact selects item quantities.
4. System checks item allocation and item scope.
5. Partner contact saves the item request.
6. System applies auto-approval or marks the item request as pending review based on order settings.
7. System updates order allocation counts.

## Result

The attendee has assigned or requested items connected to the order.

## Important Rules

- Item requests must respect order item allocation.
- Item quantities must not exceed allocation unless explicitly allowed.
- Item scope must remain visible where relevant.
- Approval behavior depends on order settings.
- Item changes should be recorded in activity history.
- Issued items must not be silently removed or overwritten.

## Flow 9: Order Submission

## Goal

Allow the partner to submit the order for organizer review.

## Actors

- Partner contact

## Preconditions

- Partner contact has valid portal access.
- Order is editable.
- Required attendee fields are complete.
- Submission is allowed by order settings.

## Steps

1. Partner contact reviews attendees and item requests.
2. System shows missing required information where applicable.
3. Partner contact submits the order.
4. System validates the full order.
5. System updates the order status.
6. System applies auto-approval where configured.
7. System marks remaining review items as pending where required.
8. System records order submission activity.

## Result

The order is submitted and ready for automatic processing or manual review.

## Important Rules

- Order submission should not bypass required field validation.
- Submission should not bypass allocation rules.
- The order status should clearly reflect whether review is required.
- Event managers should see pending actions after submission.

## Flow 10: Internal Order Review

## Goal

Allow event managers to review partner orders, attendees, and item requests.

## Actors

- Event manager
- Admin
- Other workspace members with approval permission

## Preconditions

- Order has submitted attendees, item requests, or changes.
- User has permission to review orders and approvals.

## Steps

1. User opens the order detail page.
2. User reviews order summary.
3. User sees pending attendee approvals.
4. User sees pending item approvals.
5. User opens attendee details where needed.
6. User approves or declines attendees.
7. User approves or declines item requests.
8. User can request changes on the order.
9. User can approve or decline the full order.
10. System records approval decisions in activity history.

## Result

Pending submissions are resolved and the order moves to the appropriate state.

## Important Rules

- Approval actions require permission.
- Approval decisions must be recorded.
- Declined requests should remain traceable.
- Requesting changes should make the required action clear to the partner.
- Approving an order should not approve invalid attendees or item requests unless explicitly designed to do so.

## Flow 11: Internal Attendee Management

## Goal

Allow internal users to manage attendees directly.

## Actors

- Event manager
- Guestlist manager
- Admin

## Preconditions

- Event exists.
- Guestlist exists.
- User has permission to manage attendees.

## Steps

1. User opens the attendee list.
2. User searches, filters, sorts, or groups attendees.
3. User creates a new attendee or opens an existing attendee.
4. User enters or edits identity fields.
5. User selects which event dates the attendee attends. Single-date events auto-assign their date; multi-date events require at least one. The item picker then shows only items available for the selected dates plus non-date-specific items.
6. User fills guestlist custom fields.
7. User views sticky fields.
8. User assigns or edits items.
9. User adds internal notes.
10. User adds related attendees where needed.
11. User saves changes.
12. System records important changes in activity history.

## Result

The attendee record is updated and operationally ready.

## Important Rules

- Attendees belong to one event.
- Attendees are placed in a guestlist.
- Guestlist-specific field validation must apply.
- Internal users may have broader capabilities than partner portal users, depending on permissions.
- Event-scoped permission checks must union the user's workspace role permissions with the event membership role permissions for the target event before checking access.
- Issued items must not be silently removed.
- Important changes should be auditable.

## Flow 12: Personalized Briefing Page

## Goal

Provide attendees with personalized event information.

## Actors

- Event manager
- Attendee
- Partner contact where applicable

## Preconditions

- Event exists.
- Attendee exists. A briefing code is issued at attendee creation, so the attendee already has a briefing code.
- Event has a template of type `briefing_page`.
- Guestlist has `briefing_template_id` set to that template.
- Attendee is allowed to view a briefing page according to product rules.

## Steps

1. Event team creates a briefing template as an event template of type `briefing_page`. Template content is a strict, typed `TemplateDocument` (Tiptap is the dashboard editor runtime only).
2. Guestlist is configured with `briefing_template_id` pointing at that template.
3. Attendee receives a briefing link containing the briefing code.
4. Attendee opens the briefing link.
5. System resolves the attendee from the briefing code (matching against `briefing_token_hash` on the attendee record).
6. System loads the attendee’s guestlist and the selected briefing template.
7. System validates that the template belongs to the same event and has type `briefing_page`.
8. Rendering decides whether the attendee is allowed to view the briefing page based on event, attendee, and product rules.
9. System renders the typed `TemplateDocument` with allowed context (resolving variables and evaluating visibility rules): event, event dates, guestlist, attendee, custom fields, assigned items, partner, and order where allowed.
10. System updates `briefing_last_opened_at` and increments `briefing_open_count`.
11. System records briefing opened activity where useful.

## Result

The attendee can view the operational information relevant to them. Briefing pages are rendered on demand; no per-attendee briefing page record is created.

## Important Rules

- Briefing pages belong to event presentation.
- Rotating the briefing code invalidates previously issued briefing links. Rotation replaces `briefing_token_hash` on the attendee record.
- Briefing access does not grant workspace access.
- Briefing rendering must not expose unrelated attendees, orders, partners, or internal notes by default.
- Personalization should use approved and safe data sources.
- The selected template must belong to the same event as the attendee and have type `briefing_page`.

## Flow 13: Check-in

## Goal

Allow staff to verify attendees and issue items during live event operations.

## Actors

- Check-in staff
- Event manager
- Admin

## Preconditions

- Event exists.
- Attendees exist.
- User has permission to perform check-in.
- Items are configured where applicable.

## Steps

1. Staff opens the check-in interface.
2. Staff optionally selects an event date. If `now()` falls inside an event date window (between its `starts_at` and `ends_at`), the UI preselects it. If multiple match, the first show day is preferred. Events with a single event date skip or hide the selector.
3. Staff searches for an attendee. Searching by Attendee ID uses the rendered display ID (for example `CRW-42`). See [Check-in domain](../domains/check-in.md) for the lookup rules.
4. Staff filters by guestlist, status, item, or other operational fields.
5. Staff opens the attendee record.
6. Staff verifies identity and sticky fields.
7. Staff reviews approval state. Pending attendees cannot be checked in. A user with approval permission must approve the attendee first.
8. Staff reviews assigned items.
9. Staff checks the attendee in.
10. Staff issues approved items.
11. Staff adds extra items where allowed.
12. System records check-in and item issuing activity.

Undo check-in is included in MVP. Undoing check-in does not automatically undo issued items.

Check-in has no stations in MVP.

## Result

The attendee is checked in and relevant items are issued.

## Important Rules

- Check-in must be fast and clear.
- Check-in requires permission.
- Check-in staff may only access events for which they have an event membership, unless their workspace role carries operational event permissions workspace-wide.
- Item issuing requires permission.
- Already issued items must remain visible.
- Issued items must not be duplicated accidentally.
- Extra items should require permission or explicit event rules.
- Check-in actions should be auditable.

## Flow 14: Reporting

## Goal

Allow users to understand event progress and operational outcomes.

## Actors

- Owner
- Admin
- Event manager
- Viewer where allowed

## Preconditions

- Event has operational data.
- User has permission to view reports.

## Steps

1. User opens event reports.
2. User views attendee totals.
3. User views guestlist totals.
4. User views order progress.
5. User views approval state.
6. User views item allocation and usage.
7. User views check-in totals.
8. User exports data where supported.

## Result

The user can understand event status before, during, and after operations.

## Important Rules

- Reports should respect permissions.
- Reports should not expose data outside the workspace.
- Reports should distinguish requested, approved, pending, issued, and declined states where relevant.
- Reports should be useful for both live operations and post-event review.

## Flow 15: Activity Review

## Goal

Allow users to understand what changed in the event.

## Actors

- Owner
- Admin
- Event manager
- Viewer where allowed

## Preconditions

- Activity has been recorded.
- User has permission to view activity.

## Steps

1. User opens activity view.
2. User filters activity by event, order, attendee, item, or actor where available.
3. User reviews timestamped actions.
4. User opens related records where needed.

## Result

The user can trace operational changes.

## Important Rules

- Important changes should be recorded.
- Activity should include actor, timestamp, action type, and relevant metadata.
- Partner portal actions should be distinguishable from internal user actions.
- Activity should be immutable where practical.
- Sensitive information should not be overexposed in activity metadata.

## Cross-Flow Rules

## Workspace Boundary

All data belongs to a workspace either directly or through an event.

Users must not access data outside workspaces they belong to.

## Permission Enforcement

Backend permission checks are mandatory for protected actions.

Roles and permissions are managed at workspace level for workspace-scoped actions. Event-scoped capabilities come from event memberships that stack event roles on top of the workspace role.

Backend permission checks always include workspace context. For event-scoped actions, backend permission checks also include event context.

Stacked-role rules:

- Workspace roles authorize workspace-scoped actions and may carry workspace-wide event permissions. Seeded Owner and Admin workspace roles carry the full operational event permission set; Event Creator carries `event.create` only; Guestlist Manager, Check-in Staff, and Viewer carry only `workspace.view`.
- `event.create` is workspace-scoped because no target event exists when an event is being created.
- For event-scoped checks the backend unions the workspace role's permissions and the event membership role permissions for the target event. Workspace role event permissions apply workspace-wide; event membership role permissions apply only to the assigned event.
- Workspace creation does not create an event membership. The Owner workspace role already carries the full operational event permission set, which is what gives the creator workspace-wide event access.
- Query filtering must respect both workspace role permissions and event memberships.

## Event Boundary

Guestlists, attendees, items, orders, templates, briefing pages, check-in data, reports, and activity belong to an event.

Partners belong to the workspace and can be reused across events.

## Portal Boundary

Portal users only access the order connected to their secure portal link.

Portal access does not grant internal workspace access.

## Allocation Integrity

Orders must respect attendee and item allocations.

The system should prevent or clearly flag over-allocation.

## Approval Integrity

Auto-approval and manual review must be explicit.

Pending work should be visible to event managers.

## Issuing Integrity

Issued items are operational facts.

Issued items must not be silently removed, overwritten, or duplicated.

## Auditability

Important actions should be recorded in activity history.

Activity should help explain who did what, when, and why where possible.
