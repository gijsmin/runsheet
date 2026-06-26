# Domain: Templates

## Purpose

A template is an event-level reusable content and presentation record.

Templates drive briefing pages, order portals, attendee emails, and order emails. They define the content and visual presentation an event uses for those surfaces, and they are selected by the domain that uses them.

Templates use Tiptap JSON as the source content format.

Templates define presentation and content, not authorization. Access to a template's output is controlled by the domain that uses the template — guestlists for briefing pages, orders for order portals and order emails — not by the template itself.

## Core Concepts

## Template

A template is a reusable event-level content and presentation record.

A template belongs to one event and has a type.

A template defines what the rendered output looks like, but it does not decide who can see that output.

## Template Type

Template type determines where the template can be used.

MVP types:

- `briefing_page`
- `order_page`
- `attendee_email`
- `order_email`

A template of one type must not be selected for another purpose. A `briefing_page` template cannot be used where an `order_page`, `attendee_email`, or `order_email` template is required, and the same restriction applies to every other type.

Template type is immutable once the template is referenced by a guestlist or order. Changing the type of a referenced template is not allowed; create a new template instead.

## Template Content

Template content is stored as Tiptap JSON.

Tiptap JSON is the source of truth. Rendered HTML is output, not the source.

Content may contain text, headings, lists, links, images, variables, and other supported rich-text nodes.

Unsupported Tiptap nodes or marks should be rejected or sanitized according to rendering rules.

Implementations may render Tiptap JSON to HTML at view or send time, but must never round-trip user-edited HTML back into the stored content.

Conditional content **authoring** is in scope: a `conditional_content` block stores rule *definitions* (the visibility logic and its conditions) alongside editable child content. The conditions are **not evaluated** here — runtime evaluation of conditional content is deferred to the rendering specs. Until then, a stored conditional block records intended visibility but does not change what any viewer sees; differences in rendered output still come only from variable values and the allowed render context.

Example (illustrative, not exhaustive): a Tiptap document is an object with `type: "doc"` and a `content` array. Inline media uses a node like `type: "image"` (or a custom media node) with an attribute `file_id` referencing a `template_media` file. Variable placeholders use a custom inline node such as `type: "variable"` with an attribute `name` (for example `attendee.name`). Rendering resolves `file_id` references to derived URLs via the [Files domain](files.md) and resolves variable nodes against the allowed render context for the template type.

## Template Style Configuration

Style configuration controls visual presentation around the content.

In MVP, `style_configuration` is flexible structured JSON. There is no fixed schema. Renderers read the JSON and apply the keys they recognize.

Examples:

- Theme
- Accent color
- Logo or event image usage
- Layout options
- Button style
- Header style

Style configuration should not contain business rules.

## Template Variables

Template variables are placeholders inside Tiptap content that resolve dynamic data at render or send time.

Examples:

- Attendee name
- Event name
- Event dates
- Guestlist name
- Partner name
- Order deadline
- Assigned items
- Download links
- Custom field values

Variables must be validated against the template type and the allowed render context.

A `briefing_page` template should not reference order-only variables unless the briefing render context includes the order. An `order_email` template should not reference attendee-personal variables unless the email is personalized to a single attendee. An `order_page` template should not reference attendee-personal variables outside the portal's scope.

## Template Media

Templates may include uploaded media such as event banners, logos, or inline imagery referenced from the template body.

Template media files are managed through the [Files domain](files.md):

- Each media file has kind `template_media`.
- Each media file is event-scoped: `workspace_id` and `event_id` match the template's event.
- The Tiptap JSON references the media file by `file_id` (for example as a custom node attribute), never by a permanent URL.
- Rendering resolves each `file_id` to a derived URL appropriate for the surface — sanitized HTML for briefing pages and order portals, MIME-safe inline or signed URLs for order emails.
- Templates of any MVP type (`briefing_page`, `order_page`, `attendee_email`, `order_email`) may include template media.
- Email rendering may impose additional constraints (CID embedding, public-but-signed URLs for inline rendering). The template still references the file by id; the renderer chooses the URL form per surface.

Template media files cannot be referenced from a template in a different event or workspace. A template's Tiptap content cannot reference files of any other kind (`event_image`, `workspace_logo`, `user_avatar`) for inline media.

## Template Types

## Briefing Page Template

A briefing page template renders attendee-facing briefing pages.

A briefing page template is assigned to a guestlist through a guestlist-level `briefing_page` row in `template_assignments` (see [docs/domains/guestlists.md](guestlists.md)).

Allowed render context may include event, event dates, guestlist, attendee, custom field values, assigned items, approved downloadable item links, partner, and order where allowed.

## Order Page Template

An order page template (`order_page`) renders the partner-facing order portal.

An order page template is selected by an order.

An order page template may define or influence portal content and steps such as:

- Welcome
- Attendees
- Items
- Submit

## Attendee Email Template

An attendee email template (`attendee_email`) renders attendee-facing email content.

It is consumed by a future attendee-email flow; no runtime flow selects it in MVP, but it is fully authorable in the editor like the other types.

## Order Email Template

An order email template renders order invite emails sent to partner contacts.

An order email template is selected by an order.

An order email template should include event information, deadline information, instructions, and portal link variables.

## Ownership and Boundaries

## Event Boundary

A template belongs to exactly one event.

Templates cannot be shared across events in MVP.

Guestlists may only reference templates from the same event.

Orders may only reference templates from the same event.

## Workspace Boundary

A template belongs to a workspace indirectly through its event.

Workspace membership and event access determine whether an internal user can view or manage a template.

Templates are not workspace-level records.

## Type Boundary

A template must be used only for its matching type.

Selectors must validate event ownership and type compatibility before applying a template.

## Authorization Boundary

Templates do not grant access to anything.

The domain that uses a template controls who can view its rendered output.

## Lifecycle

## Template Creation

A template is created inside an event by a user with permission.

Required initial data:

- Event
- Type
- Name

Common additional data:

- Description
- Initial content
- Style configuration

## Template Update

A template can be updated by a user with permission.

Typical updates:

- Rename
- Edit content
- Edit style configuration
- Change status
- Mark as archived

## Template Status

Suggested statuses:

- Active
- Archived

Deletion should be represented separately from status.

## Template Archive and Soft Deletion

A template may be archived if it should no longer be selectable for new use but must remain available for existing references and historical data.

Deleted templates should not be selectable and should be hidden from default lists.

Existing guestlist or order references should be handled safely when a template is archived or deleted.

## Template Duplication

Template duplication or cloning may be supported as a future capability.

Cloning across events is not supported in MVP.

## Data Model Notes

## Template Record

Suggested fields:

- Id
- Workspace id
- Event id
- Type
- Name
- Description
- Content
- Style configuration
- Status
- Created at
- Updated at
- Deleted at

Clarifications:

- Content stores Tiptap JSON.
- Style configuration stores structured presentation settings.
- Workspace id may be stored directly for easier scoping, but event id is the ownership source.
- Type should be stable after creation once the template is in use.

## Important Behaviors

## Creating a Template

When creating a template:

- User must be authenticated.
- User must have active workspace membership.
- User must have access to the event.
- User must have template management permission.
- Template must belong to the selected event.
- Type must be a valid MVP type.
- Content must be valid Tiptap JSON.
- Activity should be recorded.

## Updating a Template

When updating a template:

- User must have template update permission.
- Template must belong to an event in the active workspace.
- Content must remain valid Tiptap JSON.
- Variables must be valid for the template type and allowed render context.
- Changing type after the template is in use should be blocked or restricted.
- Activity should be recorded for important changes.

## Selecting a Template

When a guestlist or order selects a template:

- The selector must verify event ownership.
- The selector must verify type compatibility.
- A guestlist's briefing `template_assignments` row must reference a template from the same event with type `briefing_page`.
- An order's portal template id must reference a template from the same event with type `order_page`.
- An order's email template id must reference a template from the same event with type `order_email`.

## Rendering a Template

When rendering a template:

- Load the template.
- Validate the render context.
- Resolve variables from the allowed context only.
- Resolve any template media `file_id` references to derived URLs through the [Files domain](files.md). The referenced file must have kind `template_media` and belong to the same event as the template; otherwise the reference is rejected.
- Render Tiptap JSON to the target output. Briefing pages and order portals render to sanitized HTML. Order emails render to MIME-safe HTML with a plain-text fallback.
- Sanitize output where needed.
- Do not expose data outside the current attendee, order, event, or portal scope.
- Do not embed raw permanent file URLs into stored content. URLs are derived only at render time.

## Previewing a Template

Render preview is **not** part of the product. The template editor is **edit-only**: it authors content structure and references and never renders resolved output. There is no "see how it will finally look" surface, no sample-context selectors, and no `template.previewed` activity.

Two editor aids are **not** content renders: a live style preview on the editing canvas (surfaces and colors applied via `--tpl-*` CSS variables) and a device/viewport width simulator. Both reflect editing state only — they do not resolve variables, conditions, or media.

Resolved rendering of template output is owned by the consuming specs (briefing pages, orders, attendee email), not by templates.

## Security Rules

- Never expose templates outside their event.
- Never allow guestlist or order selectors to reference templates from another event.
- Never allow a template of one type to be used for another type.
- Never render variables outside the allowed context.
- Never render unsafe Tiptap content without validation or sanitization.
- Never treat templates as access control.
- Never let a template reference template media files from another workspace or another event.
- Never store raw permanent file URLs inside Tiptap JSON; store `file_id` references and derive URLs at render time.
- Template changes should be auditable.

## Activity Log

Suggested activity log entries:

- Template created
- Template updated
- Template archived
- Template restored
- Template deleted
- Template duplicated
- Template media added
- Template media removed

Activity should include:

- Actor
- Workspace
- Event
- Template
- Action type
- Timestamp
- Relevant metadata

## Open Questions

- Future: Should templates support versioning?
- Future: Should templates be cloneable across events?
- Future: Should conditional content be evaluated at render time (runtime visibility), now that authoring of conditional-content rules is in scope?
- Future: Should `style_configuration` move from flexible JSON to a fixed schema?
- Future: Should order portal steps become configurable through template content or settings?
