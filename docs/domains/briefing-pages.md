# Domain: Briefing Pages

## Purpose

A briefing page is a personalized event page for an attendee.

Briefing pages give attendees access to relevant operational information before, during, or after an event. They can show event details, arrival instructions, assigned items, downloadable items, guestlist-specific information, partner/order context, and other personalized content.

Briefing pages belong to an event and are generated or rendered for attendees.

## Core Concepts

## Briefing Page

A briefing page is the attendee-facing page for event information.

Examples of briefing content:

- Event information
- Date and location details
- Arrival instructions
- Parking instructions
- Credential pickup instructions
- Guestlist-specific instructions
- Assigned item overview
- Downloadable tickets or vouchers
- Contact information
- Schedule or show day information
- Terms, rules, or event policies

## Personalized Briefing Page

A personalized briefing page is rendered for one attendee.

It may use:

- Event data
- Event dates
- Event template
- Guestlist data
- Attendee data
- Custom field values
- Assigned items
- Downloadable files
- Partner data
- Order data

The page should only expose information intended for that attendee.

## Briefing Template

A briefing template is an event template of type `briefing_page`.

Briefing templates use the generic event template model defined in [docs/domains/templates.md](templates.md).

Briefing templates belong to an event. They do not belong directly to the workspace.

A guestlist's briefing template is assigned through `template_assignments` (a guestlist-level `briefing_page` row), resolved at render time by `resolveTemplate`. The legacy `guestlists.briefing_template_id` column was removed in 0038A.

Template content is stored as a strict, versioned `TemplateDocument` (typed blocks), validated per type. The dashboard editor is a typed block-card editor; Tiptap is confined to the active rich-text section body and is not the stored model. A briefing document has an `event_header` system block, a `attendee_details` ("general information") system block, and editable `section` cards (each with a title, a show-title toggle, a rich-text body, and an optional section-level visibility rule). Static content, variables, and visibility rules live inside the typed document. See [docs/domains/templates.md](templates.md) and [docs/domains/template-rendering.md](template-rendering.md).

## Briefing Variable

A briefing variable is a placeholder that renders dynamic data.

Examples:

- Attendee name
- Event name
- Event dates
- Guestlist name
- Assigned items
- Downloadable item links
- Partner name
- Order name
- Custom field values

Variables should only render data that the attendee is allowed to see.

## Briefing Access

Briefing access controls who can open a briefing page.

Access may be granted through:

- A secure attendee-specific briefing link containing the briefing code
- A link sent by email
- A link shown in an order portal
- Internal preview by an authorized workspace user

Briefing access does not grant workspace access.

## Briefing Code

A briefing code is a secure attendee-level code that opens that attendee’s personalized briefing page.

A briefing code is scoped to one attendee in one event.

A briefing code is issued when the attendee is created.

A briefing code can be rotated. Rotating the code invalidates any previously issued briefing link.

A briefing code does not grant workspace access.

Briefing code is the product term. The attendee record stores `briefing_token_hash`. Raw briefing codes are generated server-side as exactly 24 base64url characters and shown or sent at most once. Raw codes are never persisted.

## Downloadable Item

A downloadable item is an assigned item that can produce a downloadable file.

Briefing pages may show downloadable files for approved downloadable assigned items.

Downloading a downloadable item counts as issuing that assigned item.

The detailed rules for downloadable items are described in the items domain.

## Event Dates

Briefing pages may show event dates.

Event dates can include named dates such as:

- Build-up
- Rehearsal
- Show 1
- Show 2
- Breakdown

Event dates can also indicate whether the date is a show day.

## Ownership and Boundaries

## Event Boundary

Briefing pages belong to an event.

A briefing template belongs to one event.

An attendee briefing page is rendered for an attendee in that event.

## Workspace Boundary

Briefing pages belong to a workspace indirectly through their event.

Internal users must have workspace membership and event access to manage or preview briefing pages.

## Attendee Boundary

A personalized briefing page is scoped to one attendee.

The page must not expose unrelated attendees unless product rules explicitly support related attendee visibility.

## Guestlist Boundary

Briefing content may differ by guestlist.

Examples:

- Crew sees call time and production instructions.
- Artists see hospitality and arrival instructions.
- Press sees accreditation instructions.
- Guests see arrival and parking information.

## Order Boundary

If the attendee came from an order, the briefing page may include partner or order-specific information where relevant.

Briefing page access should not expose the full order portal or other order attendees unless explicitly allowed.

## Item Boundary

Briefing pages may show assigned items for the attendee.

Only assigned items that the attendee is allowed to see should be shown.

Only approved downloadable assigned items should be downloadable unless product rules say otherwise.

## Portal Boundary

Order portal and attendee briefing page are separate access surfaces. In MVP, partner contacts cannot view attendee briefing pages from the order portal. Briefing access requires a valid attendee briefing code; portal tokens do not grant briefing access.

A portal link does not grant briefing access to any attendee, even attendees connected to the same order.

## Lifecycle

## Template Creation

Briefing templates are created as event templates of type `briefing_page`. The full template lifecycle, validation, and storage rules are described in [docs/domains/templates.md](templates.md).

## Template Update

Briefing templates are updated through the generic event template lifecycle in [docs/domains/templates.md](templates.md).

Updating a briefing template affects every guestlist whose briefing assignment points to that template.

## Guestlist Assignment

A guestlist's briefing template is assigned through a guestlist-level `briefing_page` row in `template_assignments` (managed via the template assignment API, gated by `event.templates.manage`).

The assigned template must belong to the same event and have type `briefing_page`. A guestlist may opt out with a `disabled` assignment. See [docs/domains/guestlists.md](guestlists.md) for guestlist-side rules.

## Briefing Code Issuance

A briefing code is issued when an attendee is created.

A new 24-character base64url raw code is generated server-side. The attendee record stores `briefing_token_hash`. The raw code is shown or sent at most once (typically in the briefing link). Raw codes are never persisted.

Rendering decides whether the attendee is allowed to view the briefing page. In MVP, pending attendees cannot access briefing pages — rendering refuses pending attendees. Declined attendees lose briefing access. Issuance of the code is independent of viewing eligibility; the code exists but rendering enforces the rules.

## Briefing Code Rotation

A briefing code can be rotated if needed.

Reasons:

- Link was shared with the wrong person
- Code may be compromised
- Attendee access should be reset
- Existing code should be invalidated

Rotating the briefing code generates a new raw code server-side, replaces the attendee's stored `briefing_token_hash`, and invalidates any previously issued briefing link. The new raw code is shown or sent at most once.

Briefing codes do not expire by time in MVP. Rotation is the only mechanism that invalidates an existing code.

## Briefing Page View

When a briefing page is opened, the system resolves the attendee from the briefing code, loads the guestlist, resolves the briefing template through `resolveTemplate` (guestlist assignment precedence), and renders the typed `TemplateDocument` with the allowed context. The full step-by-step is described under Rendering a Briefing Page below.

## Briefing Download

When a downloadable assigned item is downloaded from the briefing page:

- The briefing code must be valid.
- The assigned item must belong to the attendee.
- The assigned item must be approved.
- The item must be downloadable.
- The download marks the assigned item as issued.
- Activity should be recorded.

## Briefing Access Revocation

Briefing access can be revoked by rotating the attendee’s briefing code.

Rotation prevents future access through the previously issued link.

Existing activity history should remain visible internally.

## Invariants

- Every briefing template belongs to exactly one event.
- Every briefing template has type `briefing_page`.
- Every briefing page is rendered in the context of one event.
- Every personalized briefing page is scoped to one attendee.
- Briefing pages are rendered on demand. There is no `briefing_pages` table in MVP.
- There is no separate attendee briefing access record in MVP. Briefing access fields live on the attendee record.
- A guestlist's briefing assignment, if set, must reference a template from the same event with type `briefing_page` (enforced via `template_assignments`).
- A briefing code must not grant workspace access.
- A briefing code must not grant access to unrelated attendees.
- A briefing code must not grant access to unrelated orders.
- Briefing templates belong to events, not workspaces.
- Briefing pages should only expose attendee-visible data.
- Internal notes must not be shown on briefing pages by default.
- Pending attendees cannot access briefing pages in MVP.
- Declined attendees lose briefing access.
- Pending or declined items should not be downloadable unless product rules explicitly allow it.
- Downloading a downloadable assigned item counts as issuing it.
- Sending briefing pages by email is not MVP. Briefing codes and links exist; distribution to attendees is manual or a future capability.
- Briefing access and download actions should be auditable where useful.
- Briefing pages must respect event, attendee, item, and access state.
- Raw briefing codes are generated server-side as exactly 24 base64url characters and shown or sent at most once. The persisted field is `briefing_token_hash`. Raw codes are never written to activity metadata, exports, or logs.

## Permissions

Briefing management permissions are event-scoped.

Internal users can manage briefing pages if:

- The user is authenticated.
- The user has active workspace membership.
- The event belongs to the active workspace.
- The union of the user's workspace role permissions and the event membership role permissions for this event includes the required briefing permission.

Briefing code access is external access and does not use workspace roles.

## Suggested Briefing Permissions

- briefing.view
- briefing.preview
- briefing.manage
- briefing.templates.view
- briefing.templates.manage
- briefing.code.issue
- briefing.code.rotate
- briefing.activity.view

## Related Permissions

Briefing pages often interact with attendees, items, templates, activity, and reports.

Examples:

- attendee.view
- attendee.briefing.view
- attendee.briefing.manage
- item.view
- item.download
- event.templates.manage
- activity.view
- report.view

## Access Rules

An internal user can preview a briefing page if:

- The user has access to the event.
- The user has attendee view permission.
- The user has briefing preview permission.
- The attendee belongs to the event.

An internal user can manage briefing templates if:

- The user has access to the event.
- The user has briefing template management permission.

An attendee can access a briefing page if:

- The briefing code resolves to the attendee.
- The attendee belongs to the event.
- The attendee's guestlist has a usable briefing assignment (a guestlist-level `briefing_page` `template_assignments` row) pointing to a template in the same event with type `briefing_page`. The event-default slot is excluded for briefing by default (gated, OQ-A), so the guestlist must have a usable assignment.
- Briefing access is enabled.
- The attendee is not Pending (pending attendees cannot access briefing pages in MVP) and is not Declined.

A briefing page can show downloadable assigned items if:

- The assigned item belongs to the attendee.
- The item is downloadable.
- The assigned item is approved.
- The assigned item is not declined or revoked.
- Download access is allowed.

Attendees may access downloadable items before the event start date when the assigned item is Approved and access rules allow it. There is no MVP time gate that defers downloads until the event begins.

## Data Model Notes

## Template Record

Briefing templates use the generic event template model defined in [docs/domains/templates.md](templates.md).

Briefing page templates have type `briefing_page`. Their content is stored as a typed `TemplateDocument` (Tiptap is the editor runtime only).

There is no separate briefing template record in this domain.

## Guestlist Briefing Template Assignment

A guestlist's briefing template is a guestlist-level `briefing_page` row in `template_assignments` (the `guestlists.briefing_template_id` column was removed in 0038A).

The referenced template must:

- Belong to the same event as the guestlist
- Have type `briefing_page`
- Be active

Resolution precedence is guestlist → event-default → none, with the event-default slot excluded for briefing by default (gated, OQ-A). A guestlist may opt out via a `disabled` assignment. Assignments are the single source of truth — there is no `briefing_template_id` column and no compatibility fallback.

## Attendee Briefing Fields

Briefing access fields live directly on the attendee record. There is no separate attendee briefing access record in MVP.

Suggested fields on the attendee:

- `briefing_token_hash`
- `briefing_last_opened_at`
- `briefing_open_count`

Briefing code is the product term. The attendee record stores `briefing_token_hash`. Raw briefing codes are generated server-side as exactly 24 base64url characters and shown or sent at most once. Raw codes are never persisted.

`briefing_open_count` is incremented each time the attendee opens their briefing page.

`briefing_last_opened_at` is updated each time the attendee opens their briefing page.

## Important Behaviors

## Managing Briefing Templates

Briefing templates are created and updated through the generic event template lifecycle described in [docs/domains/templates.md](templates.md).

Use the template type `briefing_page` for briefing templates.

Briefing template management permission is required.

## Selecting a Briefing Template for a Guestlist

When a guestlist selects its briefing template:

- The user must have guestlist update permission.
- The selected template must belong to the same event as the guestlist.
- The selected template must have type `briefing_page`.
- The selected template must be active.

Guestlist-side rules are described in [docs/domains/guestlists.md](guestlists.md).

## Previewing a Briefing Page

When previewing a briefing page internally:

- User must have briefing preview permission.
- User must have access to the event.
- Attendee must belong to the event.
- Preview should make clear that it is an internal preview.
- Preview should use the same rendering rules as the real attendee page where possible.

## Issuing a Briefing Code

A briefing code is issued automatically when an attendee is created. There is no separate "issue briefing code" action in MVP; issuance is part of attendee creation.

When issuing a briefing code:

- Attendee must belong to the event.
- Raw code is generated server-side and must be cryptographically random and hard to guess.
- Raw code is shown or sent at most once.
- `briefing_token_hash` is stored on the attendee record. Raw codes are never persisted.
- Issuance activity should be recorded where useful.

## Rotating a Briefing Code

When rotating a briefing code:

- User must have briefing code rotation permission.
- Attendee must belong to an accessible event.
- The previous code must be invalidated by replacing the stored value (or hash) on the attendee.
- A new code should be generated securely.
- Activity should be recorded.

## Rendering a Briefing Page

When rendering a briefing page:

1. Resolve the attendee from the briefing code.
2. Reject unknown, expired, revoked, or mismatched codes according to product rules.
3. Load the attendee’s event.
4. Load the attendee’s guestlist.
5. Resolve the briefing template through `resolveTemplate` (guestlist `briefing_page` assignment; event-default excluded by default).
6. Verify the resolved template belongs to the same event and has type `briefing_page` (the resolver falls through archived/deleted/wrong-type/cross-event assignments).
7. Render the typed `TemplateDocument` with the allowed context — resolving variables from the allowed context and **evaluating** visibility rules (see [docs/domains/template-rendering.md](template-rendering.md)).
8. Allowed context may include event, event dates, guestlist, attendee, custom field values, assigned items, approved downloadable item links, partner, and order where allowed.
9. Resolve any template media `file_id` references inside the template content to derived URLs through the [Files domain](files.md). Each referenced file must have kind `template_media` and belong to the same event as the template; references that do not satisfy these rules are rejected. The event image, if shown, is resolved through `events.image_file_id`.
10. Update `briefing_last_opened_at` on the attendee.
11. Increment `briefing_open_count` on the attendee.
12. Record briefing opened activity where useful.

Do not expose internal notes by default. Do not expose unrelated attendee data by default. Do not store raw permanent file URLs in rendered source data; URLs are derived at render time and may be signed and time-bounded.

## Fallback When No Briefing Template Is Assigned

If `resolveTemplate` returns no usable template for the guestlist (no assignment, a `disabled` opt-out, or all candidates unusable):

- The system rejects rendering ("not published yet").
- The event-default slot is excluded for briefing by default (gated, OQ-A), so a guestlist-level `briefing_page` assignment is required for briefing links to be usable.

## Downloading an Item from Briefing

When downloading an item from a briefing page:

- Briefing code must be valid.
- Assigned item must belong to the attendee.
- Item must be downloadable.
- Assigned item must be approved.
- Assigned item must not already be revoked or declined.
- File should be generated or fetched.
- Download should mark the assigned item as issued.
- Activity should be recorded.

## Revoking Briefing Access

Briefing access is revoked by rotating the attendee’s briefing code.

When revoking access:

- User must have briefing code rotation permission.
- Attendee must belong to an accessible event.
- The previous code becomes unusable.
- Existing activity remains visible internally.
- Activity should be recorded.

## Briefing Pages and Orders

If an attendee came from an order:

- Briefing page may show order-relevant instructions.
- Briefing page may show partner-related information where useful.
- Briefing page should not expose the full order portal by default.
- Briefing page should not expose other order attendees unless explicitly supported.

## Briefing Pages and Guestlists

Guestlist can influence briefing content.

Examples:

- Crew guestlist sees crew call instructions.
- Artist guestlist sees hospitality instructions.
- Press guestlist sees accreditation instructions.
- VIP guestlist sees parking and lounge instructions.

For MVP, this may be handled through variables or conditional content in the event template.

## Briefing Pages and Event Dates

Briefing pages may show:

- All event dates
- Only show days
- Event dates relevant to assigned items
- Event dates relevant to the attendee’s guestlist or order

Show day information should come from event date records.

## Security Rules

- Never render a briefing page without a valid briefing code or internal preview permission.
- Never render a template from a different event than the attendee’s event.
- Never render a template whose type is not `briefing_page`.
- Never expose workspace-only data through a briefing code.
- Never expose unrelated attendees through a briefing code.
- Never expose internal notes by default.
- Never expose declined or revoked downloadable items.
- Never allow download of an item that does not belong to the attendee.
- Never treat briefing access as workspace membership.
- Never store raw briefing codes if implementation uses hashing.
- Rotate the briefing code to invalidate old links. Rotation replaces `briefing_token_hash` on the attendee record.
- Briefing code issuance, rotation, page views, and downloads should be auditable where useful.

## Activity Log

Suggested activity log entries:

- Briefing template created
- Briefing template updated
- Briefing template deleted
- Guestlist briefing template selected
- Briefing code issued
- Briefing code rotated
- Briefing page opened
- Briefing downloadable item downloaded
- Briefing access denied

Activity should include:

- Actor
- Workspace
- Event
- Attendee where applicable
- Guestlist where applicable
- Order where applicable
- Briefing template where applicable
- Assigned item where applicable
- Action type
- Timestamp
- Relevant metadata

## Open Questions

- Future: Should order-specific briefing templates be supported through a separate selector?
- Resolved: briefing templates support conditional (visibility-rule) blocks — authored in the editor and **evaluated at render time** (see [docs/domains/template-rendering.md](template-rendering.md)).
- Future: Should briefing pages support multiple languages?
- Future: Should briefing pages expose related attendees?
- Future: Should briefing pages be sent by email, instead of only generating links?
