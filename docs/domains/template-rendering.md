# Domain: Template Rendering

Specifies how a typed `TemplateDocument` becomes real output: the shared rendering pipeline, variable resolution by context, visibility-rule evaluation, hybrid action-URL injection, media resolution, the per-surface output, and preview behavior. The template hub is [docs/domains/templates.md](templates.md); the block model is [docs/domains/template-blocks.md](template-blocks.md). The built reference implementation is the external briefing page ([0037](../specs/0037-external-briefing-page.md)).

## Purpose

Templates store **structure and references**; rendering turns that into output for a specific viewer. Rendering is owned by the consuming surface (briefing pages, the partner order worksheet, emails), but every surface uses **one shared pipeline shape** so behavior is consistent: validate → resolve template → load bounded context → build a typed render model (resolve variables, evaluate visibility, resolve media, inject server-managed actions, apply style) → emit per-surface output.

Rendering never trusts the stored document blindly: required blocks and capabilities are validated, variables resolve **only** against the allowed context for the type, and visibility rules are **evaluated** server-side. Rendered HTML is output only and is never written back into stored content.

## Surfaces and Contexts

| Type | Surface | Context | Output |
|---|---|---|---|
| `briefing_page` | page (external attendee page) | attendee | typed render model → sanitized page (no raw HTML injection) |
| `attendee_email` | email | attendee | MIME-safe HTML + plain-text |
| `order_page` | external worksheet / portal | partner order | typed render model around the system-managed worksheet |
| `order_email` | email | partner order | MIME-safe HTML + plain-text |

The **context** bounds what data is loaded and which variables may resolve. Attendee context loads attendee/guestlist/event/custom-field/assigned-item data. Partner order context loads order/partner/event data. A renderer must never load or expose data outside the current attendee, order, event, or portal scope.

## The Shared Pipeline

The built briefing pipeline (`apps/api/src/modules/briefing/render/*`) is the reference. The resolved render model it produces is defined once in the shared **`@runsheet/template-renderer`** package and consumed by every renderer — `apps/external` (public page), the dashboard preview, and the `attendee_email` HTML/text serializer — so the surfaces cannot drift. The root export is model + pure presentation helpers; `@runsheet/template-renderer/react` owns the shared React renderer for external and dashboard preview. The generalized stages:

1. **Resolve the template for the viewer.** Use the assignment resolver where applicable (briefing: guestlist precedence via `template_assignments`; orders: the order's `order_page`/`order_email` template id). If no usable template resolves, return a not-published/unavailable state — never partial output.
2. **Validate the document for its type.** Re-run `validateTemplateContent` including **required-block presence** and capability integrity. A document missing a required system/hybrid block does not render; the surface returns an unavailable state (and the issue is surfaced internally), rather than emitting a broken page/email.
3. **Load the bounded context.** Load only the data the type's context allows (attendee data bag, or partner-order data bag). Nothing outside scope.
4. **Build the typed render model.** Walk the `BlockNode` tree and produce a typed render model (no HTML string concatenation, no `dangerouslySetInnerHTML`):
   - **Resolve variables** (below).
   - **Resolve sections** — a `section` renders its `title` only when `showTitle` is true (the title is otherwise an editor-only label), then its body; a section with a `visibility` rule is evaluated (below) and the whole section is dropped when it does not apply.
   - **Evaluate visibility rules** (below) — drop sections/blocks whose conditions are false.
   - **Expand data-driven/system blocks** — fill the system blocks (e.g. `event_header`, attendee details, assigned items, partner order header) from the bounded context. These never fetch beyond scope.
   - **Inject hybrid action URLs** (below) — server-managed targets for action blocks.
   - **Resolve media** — map each `template_media` `file_id` to a derived, surface-appropriate URL via the [Files domain](files.md); reject references of the wrong kind/event/workspace.
   - **Apply style** — apply the typed `TemplateStyleConfiguration` (surfaces, colors, width, radius, spacing).
5. **Emit per-surface output.** Pages/portals render the typed model to a sanitized page; emails render to MIME-safe HTML + a plain-text fallback.

### Render states

Following the briefing model, rendering returns a typed state, not exceptions, so external surfaces stay enumeration-safe:

- `ok` + render model.
- `no_template` — no template published/assigned for the viewer.
- `unavailable` — gated/misconfigured/invalid (generic; no enumeration signal). A document failing required-block validation maps here.
- (HTTP-level) `rate_limited` on the public endpoints.

## Variable Resolution

Variables are inline `{scope,key}` references. Resolution is bounded by the template type's `allowedVariables`:

- A variable not allowed for the type, or with no data source in the current context, resolves to an **empty string** — never an error and never a leak.
- Resolution reads only the bounded context bag (e.g. attendee `fullName`/`firstName`/`lastName`/`email`, `event.name`, `guestlist.name`, `attendee.customField.*`, `assignedItems.count` for attendee context; `order.*`/`partner.*`/`event.*` for partner order context).
- Derived values follow the built rules (e.g. `attendee.firstName` splits `fullName`; multi-value custom fields join to a comma-separated string).

Attendee-context variables (`attendee.*`, `attendee.customField.*`, `assignedItems.*`, `guestlist.*`, `event.*`) are **built** and resolved today for briefing. Partner-order-context variables (`order.*`, `partner.*`) are a **forward-seam**: `partner.*` data exists (Partners [0030](../specs/0030-workspace-partners-and-partner-contacts.md)) but `order.*` is exercised end-to-end only once Orders ship ([0032](../specs/0032-partner-orders-and-internal-review.md)).

## Visibility-Rule Evaluation

Visibility rules are stored as definitions and **evaluated at render time** (this corrects the earlier "conditions are never evaluated" framing — evaluation is built for briefing in `apps/api/src/modules/briefing/render/evaluate-condition.ts`). A rule lives on a `section` (`section.attrs.visibility`); the legacy `conditional_content` block carries the same shape.

- A rule has `mode` (`show`/`hide`), `logic` (`all`/`any`), and a list of `conditions` (`{source, field, operator, value}`).
- The conditions evaluate to a boolean via `logic`; **`mode: "show"`** (default) keeps the section when true; **`mode: "hide"`** keeps the section when **false** (the section is hidden from the matching audience and shown to everyone else).
- Evaluation is bounded by the type's `allowedVisibilityRules`. Built sources/operators (attendee context): `attendee.status`/`source` (equals/not_equals), `guestlist.id` (equals/not_equals), `attendee.customField.*` (exists/not_exists/equals/not_equals/includes/not_includes), `assignedItems` (has/has_any/has_all/does_not_have).
- A section whose rule resolves to "hidden" is **omitted** from the render model (not hidden client-side).
- Unknown/stale references evaluate to false (then `mode` is applied), never an error.

Visibility rules apply mainly to **page/briefing** sections. Email and order surfaces restrict or disallow visibility rules by definition (`allowedVisibilityRules`), so the editor does not offer them where they don't apply.

## Hybrid Action-URL Injection

Hybrid action blocks (attendee email action button, order email open-worksheet button, order page submit action) never carry a user-editable target. At render time the pipeline injects the **server-managed** action URL for the viewer:

- The attendee email action button resolves to the correct attendee action URL (e.g. the attendee's briefing link / confirmation / ticket download) for that attendee.
- The order email open-worksheet button resolves to the order's portal link (e.g. `/o/{token}`; the canonical portal route is owned by Orders) for that order.
- The order page submit action targets the worksheet's server-side submit handler.

The stored block contributes only its label and presentation (within capability). The action target comes from the surface, scoped to the viewer, and is never taken from template content. Action URLs and tokens are never written into stored content or activity metadata.

## Media Resolution

Each `template_media` `file_id` resolves to a **stable public URL** via the [Files domain](files.md) — `template_media` is a public-safe kind, so the URL never expires and emailed/embedded images keep loading after delivery (no signed or time-bounded URLs). The referenced file must have kind `template_media` and belong to the same event as the template; otherwise the reference is rejected. Stored content holds only `file_id`s — never URLs or storage keys.

## Preview

Preview renders the **real result** for a selected subject through the **same render path** as production (not a separate mock renderer). Preview is an internal, authorized action and is clearly marked as a preview.

- **Preview as attendee** (`briefing_page`, `attendee_email`): the member selects a real attendee; the pipeline renders the template against that attendee's bounded context. For briefing this is the internal preview already in scope for [0037](../specs/0037-external-briefing-page.md); for attendee email it lands with the attendee-email render path.
- **Preview as partner order** (`order_page`, `order_email`): the member selects a real partner order; the pipeline renders against that order's bounded context. **Future-seam** — available once order rendering exists (Orders [0032](../specs/0032-partner-orders-and-internal-review.md)/[0033](../specs/0033-external-order-portal.md)).

Preview reuses the production validation, variable resolution, visibility evaluation, media resolution, and action injection, so what a member previews is what the recipient receives. Preview must respect the same scope boundaries (no data outside the selected subject) and the same "unavailable" states (e.g. a document missing a required block previews as unavailable, surfacing the validation error to the member).

> This reintroduces preview as a first-class capability. The earlier docs removed render preview from the product (2026-06-22) on the basis that the editor was edit-only; that decision is **superseded** now that a real render pipeline exists. The live style/width preview on the editing canvas (CSS `--tpl-*` variables) remains a separate authoring aid that does **not** resolve variables/conditions/media.

## Email Rendering Note

The existing `packages/email` render path (`renderEmail`) serves **system** transactional emails (password reset, invitations, billing) via a discriminated-union payload and the outbox/worker send pipeline. User-authored templates are a **different** input (a `TemplateDocument`). For **`attendee_email`** this render-to-email + send path is **built**: `renderAttendeeEmailTemplate` produces the subject + email-safe HTML + plain text (a standalone inline-style serializer driven by the template's own style, not React-Email), and `enqueuePrerenderedEmail` queues it through the **existing** outbox + worker — no new outbox model — exposed via the `sendAttendeeTemplateEmail` mutation and the dashboard "Send email" action (single-attendee send only — there is no bulk/campaign sending). The action button resolves to the attendee's server-managed `/b/{accessKey}` link at send time, rendering the resolved button presentation (`variant`/`alignment`/`widthMode`/`accentColor`); the user-authored href is ignored. **`order_email`** render/send remains future-seam, sequenced after Orders.

## Built vs. New vs. Future-seam

- **Built:** the full briefing render pipeline — template resolution, content validation, bounded data loading, typed render-model building, variable resolution, **conditional evaluation**, media resolution, style application, and the typed render states ([0037](../specs/0037-external-briefing-page.md)); the external typed-block renderer in `apps/external` (no HTML injection), rendering the **full resolved presentation** (button `variant`/`alignment`/`widthMode`/`accentColor`, attendee-details `heading`/`density`) to match the email and preview renderers; the briefing internal preview seam.
- **New (formalization — [0031](../specs/0031-event-templates-foundation.md)):** the **`@runsheet/template-renderer`** shared render-model package (one resolved-model type for the API producer and the external/preview/email consumers); a shared `renderTemplate` generalized from briefing; **required-block validation before render**; **`section` rendering** (`showTitle`-gated titles + section-level visibility with `show`/`hide` mode); **`event_header`** resolution; **dual-shape rendering** (the render walker resolves section-shaped and legacy flat documents directly — `normalizeTemplateDocument` runs on **editor load**, not on the render path); **server-managed hybrid action-URL injection**; **preview-as-attendee** through the production path for briefing + attendee email; **`attendee_email` render-to-email + send** through the existing outbox (`renderAttendeeEmailTemplate` → `enqueuePrerenderedEmail` → `sendAttendeeTemplateEmail` + dashboard send action).
- **Future-seam (depends on Orders 0032/0033):** `order_page` worksheet rendering; `order_email` render-to-email + **send**; `order.*` variable resolution end-to-end; **preview-as-partner-order**.
