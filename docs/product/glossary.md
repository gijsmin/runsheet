# Product Glossary

## Purpose

This glossary defines the core language used throughout Runsheet.

Use these terms consistently in product documentation, specs, Linear issues, UI copy, database models, API names, and implementation discussions.

## Workspace

A workspace is the top-level customer environment in Runsheet.

It owns users, workspace roles, permissions, events, partners, settings, and billing.

Workspaces are the top-level boundary for access control and data ownership.

See [Workspaces domain](../domains/workspaces.md).

## User

A user is a person who can log in to Runsheet.

A user can belong to one or more workspaces.

A user receives access through a workspace membership and a workspace-level role.

## Actor

An actor is the entity that performed an action.

Actor types in MVP:

- Internal user (workspace member)
- Partner contact (acting through a portal token)
- System (automated behavior)

See [Activity domain](../domains/activity.md).

## Workspace Membership

A workspace membership connects a user to a workspace.

The membership determines whether the user has access to the workspace and which workspace-level role applies.

## Workspace Role

A workspace role is a named set of permissions managed within a workspace.

Workspace roles define workspace-scoped permissions and may also carry workspace-wide event permissions. The seeded Owner and Admin workspace roles carry the full operational event permission set, so members in those roles can act on every event in the workspace through the workspace role alone. `event.create` is workspace-scoped because no target event exists when an event is being created.

Examples:

- Owner
- Admin
- Event creator
- Guestlist manager
- Check-in staff
- Viewer

Event roles in Runsheet are seeded system event roles or custom event roles assigned through event memberships. Both are part of MVP.

## Permission

A permission is a specific capability granted through a workspace role.

Permissions determine whether a user can perform actions such as managing events, managing partners, approving requests, performing check-in, or managing workspace members.

Permissions are evaluated in workspace context. For event-scoped actions, permissions are evaluated in workspace and event context.

Permissions are enforced by the backend.

Frontend permission checks may improve the user experience, but they are not a security boundary.

## Event Membership

An event membership connects a workspace member to an event role for exactly one event. `event_id` is required. Event memberships add event-scoped capabilities on top of the workspace role.

There are no all-events event memberships. Workspace-wide event permissions belong on the workspace role.

In MVP, event memberships reference either a seeded system event role (Event Manager, Guestlist Manager, Check-in Staff, Viewer) or a custom event role (`scope = 'event'`, `is_system = false`).

## System Event Role

A system event role is a seeded role used through event memberships. System event roles in MVP:

- Event Manager
- Guestlist Manager
- Check-in Staff
- Viewer

See [users-roles-and-permissions.md](../domains/users-roles-and-permissions.md) for the per-role permission sets.

## Custom Event Role

A custom event role is a role with `scope = 'event'`, `is_system = false`. Custom event roles are workspace-defined reusable role definitions that let workspaces define event-scoped permission sets beyond the seeded system event roles. They are managed inside the workspace through generic role-management mutations gated by `workspace.roles.*`. Custom event roles may only carry event-scoped permission keys and can be assigned to event memberships for any event in the workspace.

## Event Member

An event member is a workspace member with one or more event memberships for the relevant event. A workspace member whose workspace role carries workspace-wide operational event permissions (such as Owner or Admin) is effectively an event member of every event in the workspace via the workspace role alone.

## Portal Access

Portal access is the external partner-facing access used by partner contacts to manage an order.

Portal access is scoped to a single order portal token.

Portal users are not workspace members by default.

Portal access does not grant event memberships. A portal contact must be invited as a workspace member before they can receive an event membership.

## Event

An event is the operational context where attendee management happens.

An event contains guestlists, attendees, items, orders, event templates, briefing pages, check-in data, reports, and activity history.

An event belongs to one workspace.

## Active event

For billing usage display, an active event is an event whose stored
status is not `archived` and which has not been deleted. This pricing
metric is distinct from the stored event lifecycle status value
`active`.

## Event Date

An event date is a scheduled time window connected to an event, with `starts_at` and `ends_at` timestamps. It may have a name, such as Show 1 or Build-up, and can be marked as a show day. An event date can span any portion of a day (for example 11:00–23:00 on 2026-05-04) or multiple calendar days.

An event can have one or more event dates. Single-window events have one event date. Multi-window events have several.

## Show Day

A show day is an event date that represents an actual public, program, or performance day, as opposed to a setup, build-up, rehearsal, breakdown, or operational day.

Show day is a boolean flag on an event date.

## Event Schedule

An event schedule is the collection of event dates for an event.

The event schedule is used for item availability, operational planning, check-in context, briefing pages, portals, and reports.

## Event Template

An event template is an event-level reusable content and presentation record.

A template has a type. MVP types: `briefing_page`, `order_page`, `attendee_email`, `order_email`.

Template content is stored as a strict, typed `TemplateDocument` (Tiptap is the dashboard editor runtime only).

Templates belong to events, not workspaces.

Templates are selected by the domain that uses them: a guestlist selects a `briefing_page` template through `briefing_template_id`; an order selects `order_page` and `order_email` templates.

See [Templates domain](../domains/templates.md).

## Tiptap Content

The strict, typed `TemplateDocument` is the source-of-truth representation for template content in Runsheet. Tiptap is the dashboard editor runtime and adapter layer only; raw Tiptap JSON is never persisted.

Templates store a typed `TemplateDocument`. Rendered HTML is output, not source.

User-edited HTML must never be round-tripped back into stored content.

See [Templates domain](../domains/templates.md).

## File

A file is an uploaded or generated binary asset with an ownership scope.

Files can be:

- Workspace-scoped (used for workspace logos)
- Event-scoped (used for event images, template media, and downloadable item files)
- User-scoped (used for user avatars)

MVP file kinds: `workspace_logo`, `event_image`, `user_avatar`, `template_media`, `downloadable_item_file`.

Future file kinds: `order_attachment`, `report_export`. Order attachments and order uploads are not part of MVP.

Other records reference a file through a dedicated foreign key (`events.image_file_id`, `workspaces.logo_file_id`, `users.avatar_file_id`, `assigned_items.download_file_id`). Template content references uploaded media through `file_id` references. Records do not store file URLs, MIME types, or storage keys; those are looked up from the file record, and URLs are derived at read time.

See [Files domain](../domains/files.md).

## File Kind

A file kind describes the operational role of a file and constrains its ownership scope.

MVP kinds: `workspace_logo`, `event_image`, `user_avatar`, `template_media`, `downloadable_item_file`.

The kind must match the kind expected by the linking slot.

## File Ownership Scope

File ownership scope is one of workspace-scoped, event-scoped, or user-scoped. The scope drives access checks and isolation. It is determined by the file kind.

## Storage Key

A storage key is the location of a file in the underlying storage system. Storage keys are server-side only and must never be returned to clients. URLs are derived at read time from the file record.

## Downloadable Item File

A downloadable item file is a generated file referenced from a downloadable assigned item via `download_file_id`. It is an event-scoped file with kind `downloadable_item_file`. The file is generated lazily on first download. Repeated downloads are allowed and recorded as activity but do not re-issue the item.

See [Files domain](../domains/files.md) and [Items domain](../domains/items.md).

## Template Media

Template media is the set of uploaded files referenced from inside template content.

Briefing page, order portal, and order email templates may include uploaded media (banners, logos, inline imagery). Template content stores `file_id` references to template media files; rendering resolves those references to derived URLs appropriate for the surface.

Template media files have kind `template_media` and are event-scoped: they belong to the same workspace and event as the template. A template cannot reference media files from another event or workspace.

See [Templates domain](../domains/templates.md) and [Files domain](../domains/files.md).

## Guestlist

A guestlist is an event-specific group of attendees.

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

A guestlist can have its own custom fields and operational configuration.

For billing limits, guestlists per event is measured on the largest
active event in the workspace.

## Attendee

An attendee is a person registered for an event.

An attendee belongs to one event and is placed in a guestlist.

An attendee can have custom field values, assigned items, related attendees, notes, approval state, check-in state, personalized briefing page access, and activity history.

For billing limits, attendees per event is measured on the largest
active event in the workspace.

## Partner

A partner is a workspace-level entity (an agency, vendor, supplier,
or similar external collaborator) configured per workspace. Partners
themselves are not a billed metric in MVP — the workspace-user limit
covers internal seats, not partner records.

## Partner order

A partner order is a per-event request/submission sent to a partner —
for example a guestlist allocation, a hospitality request, a
credential request, or a similar event-operation submission. The
plan-catalog field that meters this is `partnerOrdersPerEvent`. The
legacy field name `submittedOrdersPerEvent` and the alternative term
"order workflow" are deprecated and must not be used in new copy,
code, or schemas.

For billing limits, partner orders per event is measured on the
largest active event in the workspace.

## Workspace / account

Workspace / account is the billing owner entity. A workspace has
exactly one billing plan and subscription state.

## Attendee Identity

Attendee identity refers to the basic information used to identify a person.

Core attendee identity fields:

- Name (a single field, always required)
- Email (a core field, required only when the attendee's guestlist requires it)

Phone is not a core attendee field. Use a custom field of type `phone` when phone numbers are needed.

Identity fields are different from custom fields because they are part of the core attendee model.

See [Attendees domain](../domains/attendees.md).

## Attendee Display ID

An attendee display ID is the human-readable identifier rendered for an attendee.

It is rendered as `${guestlist.code_prefix}-${attendee.display_number}`, for example `CRW-42`, `GST-1`, `ART-19283`.

The number increments per event, not per guestlist. The number is unique per event. There is no zero-padding and no fixed width.

When an attendee moves between guestlists, the rendered prefix changes (it follows the new guestlist), but the number stays the same.

The rendered string is not stored. It is derived from `display_number` on the attendee and `code_prefix` on the current guestlist.

See [Attendees domain](../domains/attendees.md) and [Guestlists domain](../domains/guestlists.md).

## Display Number

A display number is a monotonic integer stored on records that have a rendered display code. It increments per parent and is unique per parent.

Examples:

- Attendees: `display_number` is unique per event. Combined with the guestlist's `code_prefix`, it renders as `CRW-42`.
- Orders: `display_number` is unique per event. It renders as `ORD-42`.

Display numbers are stored. Rendered display strings are derived at read time and never stored.

## Guestlist Code Prefix

A guestlist code prefix is the short, editable code used to render attendee display IDs.

The prefix is configured per guestlist and must be unique within an event.

Suggested constraints: 1 to 8 characters, letters and digits only, uppercased on save.

Examples:

- Crew → `CRW`
- Guests → `GST`
- Artists → `ART`

The prefix can be auto-suggested from the guestlist name on creation but is editable. Editing the prefix changes the rendered display IDs of every attendee currently in the guestlist.

See [Guestlists domain](../domains/guestlists.md).

## Slug

A slug is a URL-safe identifier for a record.

Slugs are lowercase, contain letters, digits, and hyphens, and are generated from a human-readable name. Slugs are usually unique within a scope (the workspace, the event, or globally), depending on the record.

## Workspace Slug

A workspace slug is a globally unique, URL-safe identifier for the workspace. It is generated from the workspace name and editable by an authorized user. It may be used in user-facing URLs and admin views.

See [Workspaces domain](../domains/workspaces.md).

## Guestlist Slug

A guestlist slug is a URL-safe identifier for the guestlist within an event. Guestlist slugs are unique within their event.

See [Guestlists domain](../domains/guestlists.md).

## Custom Field

A custom field is an event-specific or guestlist-specific field used to capture additional attendee information.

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

Custom fields allow each guestlist to collect the information it needs.

## Sticky Field

A sticky field is a custom field marked as important in a specific operational view.

Sticky fields can be shown prominently in places such as:

- Attendee list
- Attendee detail view
- Attendee create drawer
- Attendee edit drawer
- Check-in interface

Sticky fields help users access the most relevant attendee data quickly.

## Item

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

Spec `0027` implements item definitions only. Assigned, requested, approved,
declined, revoked, issued, and downloadable item behavior are future workflow
layers built on top of those definitions.

## Item Quantity Limit

An item quantity limit is an optional item-definition field that caps the
item-wide quantity available for the event.

`null` means unlimited. A finite value is a positive integer. In `0027`, this
limit is stored and displayed as availability metadata only; assignment,
allocation, issuing, redemption, and used/remaining counts are future workflow
layers.

## Item Scope

Item scope defines when an item is valid.

An item can be scoped to:

- The whole event
- One or more event dates

Examples:

- VIP credential for the whole event
- Parking pass for the Show 1 event date
- Meal voucher for the Show 1 and Show 2 event dates

## Item Guestlist Targeting

Item guestlist targeting defines which guestlists an item is available to.

If no guestlists are selected, the item applies to all non-deleted guestlists in
the event. If one or more guestlists are selected, the item applies only to
those guestlists.

## Assigned Item

An assigned item is an item connected to an attendee.

Assigned items may have a quantity.

Examples:

- 1x VIP credential
- 2x Parking pass
- 3x Meal voucher

Assigned items may be pending, approved, declined, revoked, or issued depending on the workflow.

## Assigned Item Row

Assigned items are stored as individual rows in the MVP. One assigned item row represents one assigned unit. The UI may group rows by item, status, or event date, but the source of truth is the individual row.

See [Items domain](../domains/items.md).

## Requested Item

A requested item is an item a partner or internal user has asked to assign to an attendee, but which may still need approval.

Requested items are especially relevant in order portals.

## Approved Item

An approved item is an assigned item that has been accepted and can be issued where applicable.

Approval may happen automatically or through manual review.

## Issued Item

An issued item is an approved item that has been handed out or otherwise fulfilled during operations.

Issued items are operational facts and should not be silently removed.

Examples:

- A wristband handed out at check-in
- A parking pass downloaded or issued
- A meal voucher issued to an attendee

For downloadable items, downloading the file counts as issuing.

See [Items domain](../domains/items.md).

## Issued Via Download

Issued via download describes the rule that downloading a downloadable assigned item counts as issuing that item.

The first successful download sets the issuing fields on the assigned item row. Repeated downloads do not re-issue the item.

This applies to downloads from order portals and from briefing pages.

See [Items domain](../domains/items.md) and [Briefing Pages domain](../domains/briefing-pages.md).

## Extra Item

An extra item is an item added during check-in or another internal operational flow outside the original allocation.

Extra items should be controlled by permissions and event rules.

## Partner

A partner is an external party that works with the workspace.

Partners live at workspace level and can be reused across events.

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

## Partner Contact

A partner contact is a person connected to a partner.

Partner contacts can receive order emails and access order portals.

A partner contact does not automatically have access to the internal workspace.

## Order

An order is a controlled event-specific request sent from the organizer to a partner.

The order defines what the partner may submit or request for that event.

An order can include attendee allocation, item allocation, approval settings, deadline, contact persons, and portal access.

See [Orders domain](../domains/orders.md).

## Order Code

An order code is the human-readable identifier rendered for an order.

It is rendered as `ORD-${order.display_number}`, for example `ORD-1`, `ORD-42`, `ORD-19283`.

The number increments per event and is unique per event. There is no zero-padding and no fixed width.

The rendered string is not stored. It is derived from `display_number` on the order.

See [Orders domain](../domains/orders.md).

## Allocation

An allocation defines the capacity or quantity granted to an order.

Allocations can apply to:

- Attendee count
- Item quantities
- Specific items
- Guestlists
- Specific event dates

Examples:

- Partner may submit up to 20 attendees
- Partner may request up to 10 VIP credentials
- Partner may request 8 parking passes for the Show 1 event date
- Partner may request 60 meal vouchers for the Show 1 and Show 2 event dates

## Item Allocation

Item allocation is the allocation of item quantities to an order. In MVP, item allocation can be set per event date. See [Orders domain](../domains/orders.md).

## Order Portal

The order portal is the external partner-facing interface for managing an order.

A partner contact accesses the portal through a secure personal link.

The portal lets the partner contact submit attendees, complete required fields, assign or request items, view approval state, and submit the order for review.

## Portal Link

A portal link is a secure unique link that gives access to a specific order portal.

The link is personal to the recipient or contact where possible.

Portal links must be scoped to the order and must not grant broader workspace access.

## Order Email

An order email is the email sent to partner contacts.

It usually contains the portal link, event information, deadline, and instructions.

It is rendered from an event template of type `order_email`.

## Deadline

A deadline is the date or time after which an order portal may become restricted.

Depending on settings, after the deadline partners may no longer be able to submit new attendees, edit existing attendees, or request items.

## Approval

Approval is the process of accepting or rejecting submitted attendees, requested items, or order changes.

Approval can be automatic or manual depending on the order settings.

## Auto-Approval

Auto-approval means submitted attendees or requested items are approved immediately without manual review.

Auto-approval should still respect order allocation, permissions, and validation rules.

## Manual Review

Manual review means submitted attendees or requested items enter a pending state until an event manager approves or declines them.

Manual review is used when the organizer wants control before requests become final.

## Pending Review

Pending review is the state where an attendee, item request, or order is waiting for a decision.

Pending review should be visible to event managers.

## Declined

Declined means a submitted attendee or requested item was rejected.

Declined requests should remain visible for history and reporting unless intentionally removed according to product rules.

## Revoked

Revoked means something that was previously assigned or approved has been withdrawn.

Revocation differs from decline because it usually happens after an item or attendee was already accepted or assigned.

Issued items should not be revoked silently.

## Briefing Page

A briefing page is a dynamically rendered, attendee-facing page.

It uses an event template of type `briefing_page`. The template is selected through the attendee’s guestlist by `briefing_template_id`.

It can show attendee-specific, guestlist-specific, item-specific, order-specific, or partner-specific information.

A briefing page is not stored as a record per attendee. It is rendered on demand.

## Briefing Code

A briefing code is a secure attendee-level code used to open a personalized briefing page.

It is scoped to one attendee in one event.

A briefing code is issued when the attendee is created. The raw code is generated server-side and shown or sent at most once.

It can be rotated to invalidate previously issued briefing links.

The attendee record stores `briefing_token_hash`. Raw codes are never persisted.

See [Briefing Pages domain](../domains/briefing-pages.md).

## Briefing Token Hash

`briefing_token_hash` is the persisted hash of an attendee's briefing code. It lives on the attendee record. Raw briefing codes are never persisted; only the hash is stored. Rotation replaces the hash and invalidates previously issued links.

In product language, prefer "briefing code". In data model language, use `briefing_token_hash`.

See [Briefing Pages domain](../domains/briefing-pages.md) and [Attendees domain](../domains/attendees.md).

## Check-in

Check-in is the live operational process of verifying attendees and issuing items.

Check-in staff search for attendees, view important attendee information, check attendees in, and issue approved items.

See [Check-in domain](../domains/check-in.md).

## Check-in Record

A check-in record represents one check-in action for an attendee.

It captures who checked the attendee in, when, the related event date when applicable, and whether the check-in was undone.

The current check-in state is derived from the latest non-undone check-in record per attendee. For MVP, only one active check-in record exists per attendee at a time.

See [Check-in domain](../domains/check-in.md).

## Check-in State

Check-in state indicates whether an attendee has been checked in.

This may include:

- Not checked in
- Checked in
- Check-in timestamp
- Check-in user

Check-in state is derived from check-in records, not stored on the attendee record. Check-in does not have stations in MVP.

## Activity

Activity is a record of an important operational action.

Examples:

- Order sent
- Portal opened
- Attendee submitted
- Attendee approved
- Item requested
- Item issued
- Event settings changed
- User role changed

Activity helps users understand what changed, when, and by whom.

## Activity Type

An activity type is the stable machine-readable identifier for an activity log entry (for example `order.invite_sent`, `attendee.approved`, `checkin.performed`). Activity types are canonical in [Activity domain](../domains/activity.md). Other docs may mention activity log entries for context; if they disagree with the activity domain, the activity domain wins.

## Report

A report is a summary or export of operational event data.

Reports may include:

- Attendee totals
- Guestlist totals
- Approval state
- Order progress
- Item allocation and usage
- Check-in totals
- Activity history

## Remark

A remark (formerly "internal note") is internal-only text on an attendee, visible only to internal workspace users with the right permissions (`attendee.remarks.view` / `attendee.remarks.manage`).

Remarks are not visible to partner contacts or attendees unless explicitly supported by a future feature.

## Attendee Event Dates

The set of event dates an attendee is expected or allowed to participate in
(`attendee_dates`). Single-date events auto-assign their date; multi-date events
require at least one selected date. Item availability for an attendee follows the
selected dates: a non-date-specific item is always available; a date-specific item
is available only when one of its dates is in the attendee's selection. An attendee
is still one record — dates are a set, not duplicated attendee rows.

## Related Attendee

A related attendee is a relationship between two attendees.

Examples:

- Plus-one
- Assistant
- Driver
- Artist entourage member
- Parent contact
- Group lead

Related attendees help users understand operational context between people.

## Event Manager

An event manager is an internal user responsible for configuring and operating an event.

The exact capabilities of an event manager are determined by workspace-level roles and permissions.

## Check-in Staff

Check-in staff are internal users responsible for live attendee verification and item issuing.

The exact capabilities of check-in staff are determined by workspace-level roles and permissions.

## Organizer

The organizer is the workspace or internal team running the event.

The organizer configures events, guestlists, partners, orders, templates, approvals, and check-in.

## Soft Delete

Soft delete is a removal action that hides a record from default queries while preserving the row for audit, recovery, and referential integrity. The delete marker is `deleted_at`. Restore is provided where supported.

## Hard Delete

Hard delete removes a record from storage permanently. Hard delete is administrative cleanup only and is not exposed as a normal product permission in MVP. Most domains use soft delete or an explicit operational state (such as Declined for attendees) instead.

## Billing & plan

Billing & plan is the workspace-settings section at `/$workspaceSlug/settings/billing` that displays the current plan, usage, payment status, and billing actions. Implementation is locked by [docs/specs/0020-billing-and-subscription-mvp.md](../specs/0020-billing-and-subscription-mvp.md). The sidebar entry uses the i18n key `billing.nav.billingAndPlan`.

## Plans & pricing

Plans & pricing is the page within billing settings that compares available plans and lets the workspace owner change the current plan. It lives at `/$workspaceSlug/settings/billing/upgrade` (the internal route slug stays `upgrade` for path stability). The user-facing page header reads `Plans & pricing` (i18n key `billing.nav.plansAndPricing`). There is **no public `/pricing` page in MVP**; the unauthenticated marketing variant in `docs/designs/billing/plans-pricing.html` is reference / future-marketing only.

## Workspace user (pricing term)

A workspace user is any user who holds an active workspace membership in any role (Owner, Admin, custom). Used as a pricing / limit metric — Free is limited to 1 workspace user, Pro is limited to 10 workspace users, and Scale / Enterprise are unlimited. The census formula is `count(workspace_memberships WHERE status = 'active')`. This is distinct from the Admin **role** (a specific system role); the pricing-metric term counts every active member regardless of role.

## Admin user (pricing term)

Legacy synonym for "Workspace user (pricing term)". Older 0022 doc references used "admin user" to describe the same census, but new docs should use "workspace user". The two terms refer to the same `count(workspace_memberships WHERE status = 'active')` formula. Do not introduce "admin user" as a pricing term in new docs.

## Canonical Terminology

Always use the canonical term in product copy, UI strings, specs, and code identifiers:

- Use workspace, not organization or tenant.
- Use partner contact for portal actors, not user or external user.
- Use attendee, not guest or registrant, except when describing a guestlist named "Guests".
- Use briefing code in product language; use `briefing_token_hash` in data model language.
- Use `status` for the stored event lifecycle field; the derived schedule display states are upcoming, current, and past.
- Use display ID (rendered) and display_number (stored); rendered codes are not stored.
