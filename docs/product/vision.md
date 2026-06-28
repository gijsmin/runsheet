# Product Vision

## Summary

Runsheet is an attendee management platform for event operations.

It helps workspaces manage events, guestlists, attendees, partners, orders, item allocation, approvals, personalized briefing pages, check-in, reporting, and activity history from one workspace.

The platform is designed for events where attendee operations are too complex for spreadsheets, generic forms, email threads, and manual check-in lists.

## Positioning

Runsheet is not a ticketing platform, CRM, or generic event planning tool.

Runsheet focuses on the operational layer of attendee management:

- Who is coming
- Which guestlist they belong to
- Which information is required
- Which partner submitted them
- Which items they are allowed to receive
- Which requests need approval
- Which briefing page they should see
- Whether they are checked in
- Which items have been issued
- What changed, when, and by whom

## Problem

Event teams often manage attendees, guestlists, partners, access requests, item allocation, briefing information, and check-in across disconnected tools.

Common tools include spreadsheets, email, form builders, messaging apps, PDFs, and printed lists.

This creates operational problems:

- Guestlists are fragmented across different teams and partners.
- Attendee data is incomplete, inconsistent, or outdated.
- External partners submit attendees in different formats.
- Event managers have limited control over what partners may request.
- Item allocation is difficult to manage before and during the event.
- Approval status is unclear.
- Check-in staff do not always have reliable attendee and item information.
- Briefings are hard to personalize per attendee, guestlist, or order.
- It is unclear who changed or approved something.
- Reporting after the event is manual and error-prone.

## Product Goal

Runsheet should become the operational source of truth for attendee management at events.

The system should make it easy to:

- Create and manage events inside a workspace.
- Manage partners at workspace level.
- Organize attendees into event-specific guestlists.
- Configure guestlist-specific custom fields.
- Make important custom fields sticky in attendee views, edit drawers, create drawers, and check-in.
- Define event-specific items such as wristbands, credentials, parking passes, meal vouchers, and backstage access.
- Scope items to the whole event or to specific event dates.
- Assign multiple quantities of items to attendees.
- Create partner orders for an event.
- Allocate attendee capacity and item quantities to an order.
- Send a templated order email to partner contacts.
- Give partner contacts access to a secure order portal.
- Allow partners to manage their own attendees inside the portal.
- Allow partners to assign or request items within their allocation.
- Automatically approve or manually review submitted attendees and requested items based on order settings.
- Give event managers clear review queues for pending attendees, pending items, and pending orders.
- Create personalized briefing pages for attendees.
- Configure event-level templates for emails, briefing pages, and order portals.
- Support fast attendee search, check-in, and item issuing during live operations.
- Provide reports and activity history for operational control and post-event review.

## Core Product Model

### Workspace

A workspace is the top-level customer environment in Runsheet.

It owns:

- Users
- Workspace roles
- Permissions
- Events
- Partners
- Workspace settings
- Billing and subscription state
- Workspace-scoped files (workspace logo)

Roles and permissions are managed at workspace level.

User avatar files are user-scoped and are not workspace-owned. See [Files domain](../domains/files.md) and [Workspaces domain](../domains/workspaces.md).

A user can have a workspace role. The workspace role determines workspace-scoped permissions.

Event-specific access is supported through event memberships that stack event roles on top of the workspace role. Event memberships may reference a seeded system event role or a custom event role (`scope = 'event'`). Custom workspace roles and custom event roles are both part of MVP.

### Partner

A partner is an external party that works with the workspace.

Partners live in the workspace, not inside a single event.

Examples of partners:

- Artist
- Artist agency
- Crew company
- Bar supplier
- Sponsor
- Press agency
- Security company
- Hospitality partner
- Volunteer coordinator

A partner can be used across multiple events.

A partner can have one or more contact persons. These contacts can receive order emails and access secure order portals.

### Event

An event is the operational context where attendee management happens.

An event contains:

- Guestlists
- Attendees
- Items
- Orders
- Event templates
- Briefing pages
- Check-in data
- Reports
- Activity history

Templates belong to an event and have a type. MVP types: `briefing_page`, `order_page`, `attendee_email`, `order_email`. Template content is stored as a strict, typed `TemplateDocument` (Tiptap is the dashboard editor runtime only). Templates may include uploaded media; that media is referenced inside the template content by `file_id`, never by permanent URLs.

Event templates are used to style and personalize:

- Order emails
- Briefing pages
- Order portals

Runsheet uses a shared file model for uploaded assets: workspace logos, event images, user avatars, and template media. Records reference files through `*_file_id` foreign keys (for example `events.image_file_id`, `workspaces.logo_file_id`, `users.avatar_file_id`). Order file uploads are not part of MVP. See [Files domain](../domains/files.md), [Templates domain](../domains/templates.md), and [Events domain](../domains/events.md).

### Event Date

An event date is a scheduled time window connected to an event, with `starts_at` and `ends_at` timestamps. An event can have one or more event dates, and an event date can span any portion of a day or multiple calendar days.

Event dates can be named, such as Show 1, Show 2, Build-up, Rehearsal, or Crew day. Event dates can be marked as show days when they represent an actual public, program, or performance day.

Event dates are used for item availability, operational planning, check-in context, briefing pages, portals, and reports.

### Guestlist

A guestlist is an event-specific grouping of attendees.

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

Guestlists allow the event team to structure attendees by operational purpose.

Each guestlist can have its own configuration, including custom fields and which fields are most important in operational views.

### Attendee

An attendee is a person registered for an event.

An attendee belongs to an event and is placed in a guestlist.

The attendee identity is a single required `name` field plus an optional `email`. Email is required only when the attendee's guestlist requires it. Phone is not a core attendee field; when phone numbers are needed, they are configured as a custom field of type `phone` on the relevant guestlist.

Each attendee has a human-readable display ID rendered as `${guestlist.code_prefix}-${attendee.display_number}`, for example `CRW-42`.

An attendee can have:

- Identity information
- Guestlist-specific custom field values
- Assigned items
- Related attendees
- Internal notes
- Approval state
- Check-in state
- Personalized briefing page access
- Activity history

The attendee is the central operational record in the product.

See [Attendees domain](../domains/attendees.md).

### Custom Field

A custom field captures event-specific or guestlist-specific attendee data.

Examples:

- Company
- Role
- Arrival day
- License plate
- Dietary notes
- T-shirt size
- Emergency contact
- Booking reference
- Pronouns
- Transport details

Custom fields can be configured per guestlist.

Important custom fields can be made sticky in key views, such as:

- Attendee list
- Attendee detail view
- Attendee create drawer
- Attendee edit drawer
- Check-in interface

Sticky fields help users see and edit the most operationally relevant information without opening every detail.

### Item

An item is something that can be assigned, requested, approved, declined, revoked, or issued to an attendee.

Examples:

- VIP credential
- Parking pass
- Meal voucher
- Backstage wristband
- Accreditation badge
- Drink token
- Crew shirt

Items belong to an event.

Items can be scoped to:

- The whole event
- One or more event dates

Examples:

- VIP credential for the whole event
- Parking pass for the Show 1 event date
- Meal voucher for the Build-up, Show 1, and Show 2 event dates

An attendee can have multiple quantities of the same item. Each assigned item is stored as one individual row. The UI may group rows for display, but grouped quantities are not the source of truth.

Examples (UI-grouped display):

- 2x Parking pass
- 3x Meal voucher
- 1x Backstage wristband

Items are either downloadable or non-downloadable. Downloading a downloadable assigned item counts as issuing it.

Items are important before the event for planning and approvals, and during the event for issuing and operational control.

See [Items domain](../domains/items.md).

### Order

An order is a controlled event-specific request sent to a partner.

The organizer creates an order for a partner and configures what that partner may submit or request.

An order can define:

- Partner
- Contact persons
- Event
- Guestlist or allowed guestlists
- Attendee allocation
- Item allocation
- Deadline
- Portal access
- Approval behavior
- Order email template (event template of type order_email)
- Order portal template (event template of type order_page)

The partner contact receives an email and opens a secure personal portal link.

Inside the portal, the partner can manage attendees and assign or request items within the boundaries of the order.

### Order Portal

The order portal is the external partner-facing interface.

It allows partner contacts to manage their order without needing an internal Runsheet user account.

The portal should allow partners to:

- View the order details
- See the deadline
- Add attendees
- Edit submitted attendees where allowed
- Fill in required custom fields
- Assign or request items
- See approval state
- Submit the order for review
- Reopen or update the order when allowed

Portal access must be scoped to one order and secured through a unique link or token.

### Approval

Approval determines whether submitted attendees and item requests are accepted automatically or require manual review.

Approval behavior can be configured on the order.

Examples:

- Attendees are auto-approved.
- Attendees require manual review.
- Items are auto-approved.
- Specific items require manual review.
- The entire order requires manual review before becoming final.
- Changes after submission require review.

Approval queues should make pending work visible to event managers.

The event manager should be able to review:

- Pending attendees
- Pending item requests
- Pending order submissions
- Requested changes
- Declined requests

### Briefing Page

A briefing page is a dynamically rendered, attendee-facing page.

It can show relevant information based on the attendee, event, guestlist, assigned items, order, or partner context.

Briefing pages may include:

- Event information
- Arrival instructions
- Access instructions
- Parking information
- Credential pickup instructions
- Schedule information
- Guestlist-specific information
- Item-specific information
- Personalized fields
- Contact information

Briefing pages are rendered on demand from event templates of type `briefing_page`. There are no separate briefing page records. Each guestlist selects the briefing template its attendees use through `briefing_template_id`. Each attendee opens their briefing page through a per-attendee briefing code, issued at attendee creation. Implementations store `briefing_token_hash` on the attendee record.

See [Briefing Pages domain](../domains/briefing-pages.md).

### Check-in

Check-in is the live operational flow for verifying attendees and issuing items.

Check-in staff should be able to:

- Search attendees quickly
- Filter by guestlist, status, item, or other important fields
- View sticky custom fields
- Verify attendee details
- See assigned items
- See pending and approved items
- Check in the attendee
- Issue items
- See already issued items
- Add extra items when allowed
- Record operational changes

The check-in experience must be fast, clear, and reliable during live event pressure.

### Activity

Activity records important operational changes.

Examples:

- Partner created
- Order sent
- Portal opened
- Attendee submitted
- Attendee updated
- Attendee approved
- Attendee declined
- Item requested
- Item approved
- Item declined
- Item issued
- Order submitted
- Order approved
- Order changes requested
- User invited
- Role changed
- Event settings changed

Activity history should help the team understand what happened and who was responsible.

## Target Users

### Internal Users

Internal users belong to the workspace.

Examples:

- Owner
- Admin
- Event manager
- Guestlist manager
- Production manager
- Artist handler
- Crew coordinator
- Check-in staff
- Operations lead
- Viewer

Internal users are authorized through workspace-level roles and permissions for workspace-scoped actions.

Internal users may also receive event memberships granting event-scoped permissions on one specific event. The workspace creator's Owner workspace role already carries the full operational event permission set, so no event membership is created at bootstrap. Other internal users receive event memberships separately when their workspace role does not already cover the event-scoped action.

### External Partner Contacts

External partner contacts interact with Runsheet through order portals.

Examples:

- Artist manager
- Booking agency contact
- Crew supplier contact
- Bar company contact
- Sponsor contact
- Press contact
- Security company contact
- Volunteer coordinator

External partner contacts should only have access to the order portal they were invited to use.

They are not workspace members and they do not receive event memberships unless they are also invited as workspace members. They should not have general access to the workspace.

## Product Principles

### Attendee-centered operations

The attendee is the central operational record.

A user should quickly understand:

- Who the attendee is
- Which event they belong to
- Which guestlist they are on
- Which partner or order they came from
- Which information is missing
- Whether they are approved
- Which items they have
- Which items are pending
- Which items have been issued
- Whether they are checked in
- Which briefing page they should receive

### Controlled partner self-service

Partners should be able to manage their own attendees and item requests, but only within the boundaries configured by the organizer.

The organizer controls:

- Which partner receives access
- Which contacts receive the email
- Which event the order belongs to
- Which guestlists the partner can use
- How many attendees can be submitted
- Which fields are required
- Which items are available
- Which item quantities are allocated
- Which requests are auto-approved
- Which requests require review
- Whether changes are allowed after submission
- When the deadline closes

### Flexible guestlist configuration

Different guestlists require different attendee information.

A crew guestlist may need role, company, call time, shirt size, and emergency contact.

An artist guestlist may need agency, entourage role, arrival day, hotel, transport, and dietary notes.

A press guestlist may need publication, function, and accreditation type.

The product should support these differences without forcing every event into the same fixed data model.

### Clear allocation and approval

Orders should make allocation and approval state visible.

Users should clearly see:

- Total attendee allocation
- Submitted attendees
- Pending attendees
- Approved attendees
- Item allocation
- Requested items
- Pending item requests
- Approved items
- Remaining capacity
- Actions waiting for review

### Fast live operations

During check-in, users need speed and clarity.

The interface should prioritize:

- Fast search
- Clear attendee identity
- Guestlist visibility
- Sticky operational fields
- Clear item state
- Safe item issuing
- Immediate feedback
- Minimal unnecessary clicks

### Event-level presentation control

Events should control how their communication and external-facing pages look.

Event-level templates should allow the event team to style and personalize:

- Emails
- Partner order portals
- Attendee briefing pages

This keeps presentation flexible per event while keeping workspace-level data and roles stable.

### Permission safety

Authorization must be explicit and reliable.

Workspace roles authorize workspace-scoped actions. Event-specific access is supported through event memberships that stack event roles on top of the workspace role. Both custom workspace roles and custom event roles are part of MVP.

The system should support detailed permissions for actions such as:

- Managing events
- Managing partners
- Managing guestlists
- Managing attendees
- Managing orders
- Approving attendees
- Approving item requests
- Managing items
- Performing check-in
- Viewing reports
- Managing workspace members
- Managing roles and permissions
- Granting event memberships

Backend permission checks must always include workspace context. For event-scoped actions, backend permission checks must also include event context.

External portal access must be scoped to the specific order and must not grant workspace access. Portal users are not workspace members and do not receive event memberships.

### Auditability

Important changes should be recorded.

The system should preserve a clear operational trail for internal users and partner actions.

This is especially important for:

- Approval decisions
- Item allocation changes
- Item issuing
- Partner portal submissions
- Attendee changes
- Permission changes
- Order status changes

### Operational source of truth

Runsheet should replace scattered operational spreadsheets and disconnected forms.

The current state of an event should be visible in one place:

- Event status
- Guestlists
- Attendees
- Partners
- Orders
- Allocations
- Approvals
- Items
- Briefings
- Check-in
- Reports
- Activity

## What Runsheet Is Not

Runsheet is not primarily:

- A ticketing platform
- A public event discovery platform
- A venue booking system
- A project management tool
- A generic CRM
- A full accounting system
- A marketing automation platform

Runsheet may integrate with other systems over time, but its core value is attendee operations for events.

## Success Criteria

Runsheet is successful when an event team can:

- Set up an event with guestlists, custom fields, items, and templates.
- Manage workspace partners once and reuse them across events.
- Send controlled orders to partners for a specific event.
- Let partners submit attendees and item requests through a secure portal.
- Review and approve pending attendees and items.
- Keep attendee information accurate and operationally useful.
- Provide personalized briefing pages to attendees.
- Run check-in with confidence.
- Issue items accurately.
- Understand what changed through activity history.
- Report on attendance, approval state, item usage, and event operations.