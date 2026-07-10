# 0032 — Partner Orders

## Status

approved

Canonical status vocabulary per `docs/ai/SPEC_TEMPLATE.md`. This revision supersedes the previous 0032 draft ("Partner Orders and Internal Review") and carries the partner-order sequencing notes directly (see §Sequencing).

## Approval Record

- Owner approval: the owner (Gijs) authorized executing task 01 and promoting this spec for implementation (2026-07-09 implementation session directive). The locked decisions (D1–D12: two request scopes on one item catalog, stored 0037-style access key, seven stored statuses with derived badges, strict zero-pending approve, approval ≠ fulfillment, fixed transactional emails, direct template selector with required functional blocks, review reuse) survive the audit unchanged.
- Current branch: `feature/partner-orders`
- Local commit SHA: `fb150fa5401a6cc4a4a774fdacfeb40af9c87802`
- `origin/main` SHA: `96c1c84274b75a5fa422dd0dd6ed5876b64909ee`
- Approval date/time: `2026-07-09T16:34:26Z`
- Seam re-verification (task 01, at execution time — all claims in §Context hold): `attendees.source` includes `order_portal`; `assigned_items` schema comment reserves `order_id` for 0032; `items.assignment_scope` = `attendees | orders | attendees_and_orders | operational`; `custom_fields.portal_editable` present (hidden from dashboard); `partnerOrdersPerEvent` Free 3 / Pro 25 / Scale+ unlimited with `largestEventPartnerOrders` pinned to `0` in `packages/billing/src/over-limit/limit-usage-read-model.ts`; `order_page`/`order_email` defined in `template-definitions.ts` with empty `required-blocks.ts` entries and placeholder `default-blocks.ts`; `generateAccessKey`/`isAccessKeyFormat` shipped in `packages/auth/src/access-key/access-key.ts`; the assigned-item review lifecycle (`assigned-item-transitions.ts`, `assigned-item-status.ts`) shipped; no `orders` tables, module, permissions, or dashboard route exist. No drift found.
- Open-question resolutions (recorded defaults, task 01):
  - **Guestlist email-required setting** — the custom-field route is the product answer for MVP: attendee email is optional in portal submission unless a required custom field of type `email` is configured. A 0026 follow-up adding a core setting remains possible later.
  - **Draft-order deletion permission** — `order.delete` stays its own key as specced; re-confirm at implementation review.
  - **Order-email templated rendering follow-up timing** — non-blocking; remains a named follow-up spec.
- Sequencing confirmed: order-page rendering is MVP via the 0037 spine (rendered by 0033); order-email rendering is follow-up; `template_assignments` is not extended — selection is the direct `orders.portal_template_id`.
- Domain-doc amendment targets: the §Recommended Domain-Doc Amendments list below is the binding reconciliation-target set (`docs/domains/orders.md`, `docs/domains/items.md`, `docs/domains/activity.md`, `docs/ai/CONVENTIONS.md` §Token and Code Conventions, `docs/domains/attendees.md` + `docs/product/mvp.md`, `docs/domains/partners.md`) — applied with the implementation passes, not by task 01.
- Pairing: `0033` (external order portal) remains **draft**; its gate is its own task 01. The §Boundary ownership matrix verified byte-identical in both specs at approval time.
- Canonical spec path: `docs/specs/0032-partner-orders-and-internal-review.md`

## Revision B — Order Detail UX Alignment (2026-07-09)

Owner directive (leading over the earlier §UI Notes and over the June `docs/designs/claude-design-export` order canvas, which predates D2/D4 and still shows lock/rotate-token concepts): the Partner Order Detail page must speak the **same product language as the Attendee Detail page** — same shell, same tab pattern (`{-$tab}` URL segment), same summary sidebar, same remarks pattern, same history/activity pattern, same inline-editing style, same approval/review UX. Deltas this revision introduces (tasks 11–14):

- **Tabs are Overview / Attendees / Remarks / History.** The v1 six-tab layout (overview / configuration / attendees / items / portal / activity) is superseded: Configuration, Items, and Portal content folds into Overview; Activity is renamed History and uses the shared activity timeline.
- **Overview is the management surface**, edited inline (attendee-detail `InlineEditableValue` / `EditableDetailRow` style), not a separate configuration form: order name, partner (draft-only), primary contact, template selector, deadline, approval mode, max attendees, allow-edits-after-submit, instructions, order custom fields, item allocations (both scopes, visually split), review state, portal/recipients cards, approval actions.
- **New model surface:** `orders.name` (organizer-facing label), order-scoped custom fields (`order_custom_fields` + `order_custom_field_values`, UX-equivalent to attendee custom fields), `order_remarks` (internal team remarks mirroring `attendee_remarks`), internal manual attach of attendees to an order (`attendees.order_id` no longer portal-only), and a primary-contact designation in the update input.
- **Permission delta:** `order.remarks.manage` added (13 keys total; D11's collapse rationale unchanged).
- Locked decisions D1–D12, the lifecycle table, strict approve, approval modes, allocation scopes, and the access-key model are **unchanged**.

## Context

An order is a controlled, event-specific request from the organizer to one workspace partner: "submit your people and request your allocated items and services, within these rules, by this deadline." Orders are the heart of controlled partner self-service (`docs/product/vision.md` §"Controlled partner self-service"; `docs/domains/orders.md`).

This spec owns the **internal** side: the order model, configuration, allocation, the templated portal page's authoring contract and selection, lifecycle, internal review, permissions, activity, emails, plan limits, and the dashboard surfaces. The **external** portal — key verification, rendering, partner submission — is owned by [`0033`](0033-external-order-portal.md). Both specs share the ownership matrix in §Boundary and the same lifecycle vocabulary.

Verified current state (nothing order-shaped exists yet; the seams do):

- No `orders` or `order_*` tables, no orders API module, no `order.*` permission keys, no dashboard orders route or nav entry.
- Forward seams already in code: `attendees.source = 'order_portal'` (`packages/database/src/enums/attendees.ts`), `assigned_items.order_id` reserved-absent (comment in `packages/database/src/schema/assigned-items.ts`), `items.assignment_scope` enum with `attendees | orders | attendees_and_orders | operational` (`packages/database/src/enums/items.ts`, display metadata only today), `custom_fields.portal_editable` (`packages/database/src/schema/custom-fields.ts`, hidden from the dashboard), the `partner_orders_per_event` plan limit (`packages/billing/src/plan-catalog.ts`: Free 3 / Pro 25 / Scale+ unlimited) with usage pinned to `0` in `packages/billing/src/over-limit/limit-usage-read-model.ts`, and template types `order_page` / `order_email` (defined in `packages/validation/src/templates/template-definitions.ts` with empty `required-blocks.ts` entries and placeholder `default-blocks.ts`).
- The assigned-item review lifecycle this spec builds on already ships: statuses `pending/approved/declined/revoked`, transitions with reactivation (`apps/api/src/modules/attendees/helpers/assigned-item-transitions.ts`), batch status orchestration gated by `item.approve` (`helpers/assigned-item-status.ts`), combined attendee+items decisions, partial grants, and the attendee-detail review bar UI.
- The external runtime this spec's portal page renders into already ships: `apps/external` (0037), with the `/o` path prefix reserved for order surfaces, the stored access-key credential helper (`packages/auth/src/access-key/access-key.ts`: `generateAccessKey`, `isAccessKeyFormat`), and the public-endpoint pattern (`apps/api/src/modules/briefing/routes/resolve.ts`).

Depends on Partners (`0030`), Attendees (`0029`, `0036` dates), Items (`0027`, assigned items `0029`/`0035`), Guestlists + custom fields (`0026`), Templates (`0031`, assignment `0038A`), the briefing runtime (`0037`), and the email outbox (`0010`).

## Sequencing

- Partner orders were deliberately sequenced **after** the briefing runtime (`0037`) and template assignment (`0038A`). Both have shipped; orders are next.
- **`template_assignments` v1 targets event/guestlist/segment only — it provides no per-order or per-partner assignment.** This spec does not extend it. Order template selection is a **direct selector on the order** (`orders.portal_template_id`), resolving the former OQ-J. An event-default `order_page` assignment slot is a possible future convenience, not MVP.
- Order-**page** rendering reuses the 0037 render spine and is real in this MVP (rendered by `0033`). Order-**email** rendering is a separate pipeline (email-safe serialization, subject, send path) and remains an explicit **follow-up**: MVP order emails are fixed transactional templates (§Emails). Do not conflate the two.
- Segments (`0038B`/`0038C`) are gated on their own validation and are not referenced by the order specs.

## Goals

- `orders` table scoped to an event and partner: per-event `ORD-N` display code, organizer-facing `name`, simplified status lifecycle, approval mode, deadline, attendee cap, organizer instructions, direct `order_page` template selector, stored portal access key, soft delete.
- Order-scoped custom fields (`order_custom_fields` definitions + `order_custom_field_values`), UX-equivalent to attendee custom fields; internal team remarks (`order_remarks`) mirroring the attendee remarks pattern.
- `order_contacts` (recipient snapshots), `order_guestlist_access`, and `order_item_allocations` with an explicit **allocation scope** (`attendee` | `order`).
- Extend `assigned_items` so one machinery carries **attendee-scoped and order-scoped item requests** (same catalog, two request scopes).
- Order CRUD + configuration; send (validates template, contacts, portal-field coverage; generates the access key; queues the invite email).
- Internal lifecycle: approve (strict — zero pending children), decline, request changes (message + row-level reviewer notes), reopen, close; portal-link reveal/regenerate/revoke.
- Internal review that **reuses** the shipped attendee/assigned-item review machinery, split into clearly-labeled per-person and order-level queues.
- `order_page` authoring contract: new functional block kinds, required-block validation, order-context variables, internal preview-as-order.
- Fixed transactional invite + changes-requested emails through the existing outbox.
- Wire `partner_orders_per_event` (create-time gate; replace the pinned-0 usage read model).
- Event-scoped `order.*` permissions; internal-actor order activity.
- New dashboard Orders area (event-scoped route + nav + list + detail). The detail page mirrors the Attendee Detail product language: Overview / Attendees / Remarks / History tabs, summary sidebar, inline editing, and the shipped allocation/review components (Revision B).

## Non-Goals / Out of Scope

- **External portal runtime** — key verification, portal endpoints, rendering/hydration, partner submission, partner-actor activity: [`0033`](0033-external-order-portal.md).
- **Order-email template rendering.** MVP order emails are fixed transactional templates. Rendering user-authored `order_email` templates (order-context email serialization + send) is a named follow-up spec.
- **Free-text special requests.** No **partner-initiated** free-form request channel in MVP: partner item/service requests are structured through the item catalog and request scope, and order-level specificity comes from the catalog (e.g. "Power drop — 16A" vs "Power drop — 32A"). This exclusion does **not** touch organizer/reviewer messaging — organizer `instructions`, the internal `changes_requested_message`, and row-level reviewer notes all remain. Structured time-window/spec extensions are future.
- **Fulfillment.** Issuing/delivering badges, radios, power, water, forklift support, vehicle passes is future check-in/issuing work (`0035` seams). Order approval is not fulfillment. Order-scoped rows are **not issuable in MVP**.
- **Per-date / per-shift attendee allocation** ("40 guards Friday, 60 Saturday"): future. MVP workaround: one order per date, or date-scoped items.
- **Per-contact keys / attribution** — one shared key per order; attribution is partner-level (`0033`).
- **Per-allocation or per-item approval-mode overrides** — one approval mode per order in MVP.
- **Order file uploads** (`order.files.*`), payments/checkout semantics, reports, event-default `order_page` assignment slots, deadline reminder emails, approved/declined partner notice emails, portal CSV import — future.
- `pending_review` / `locked` as stored statuses, `auto_lock_after_approval` — deliberately removed (see Decisions D4).

## Personas and Example Workflows

**Security company — 120 guards across dates and shifts.** The organizer creates an order for partner "Shield Security": allowed guestlist *Security* (custom fields: Shift, Entrance, Radio channel — Shift/Entrance capture the split; per-shift caps are not enforced in MVP), `max_attendees = 120`, allocations: *Guard badge* ×120 (attendee-scoped), *Radio* ×120 (attendee-scoped), *Parking pass — Show 1* ×10 (attendee-scoped, date-scoped). Guards are entered over weeks (rows persist as they're typed); the coordinator submits when ready. The reviewer approves 117, declines 3 with row notes ("duplicate of CRW-88", "name incomplete", "no date selected") and requests changes. The partner sees exactly those 3 rows flagged, fixes them (rows return to pending), resubmits; the reviewer approves them; with zero pending rows the order is approved.

**Food stand — staff plus power, water, forklift, parking, vehicles.** Order for partner "Bella Foods": allowed guestlist *Vendors*, `max_attendees = 8`, allocations: *Vendor badge* ×8 (attendee-scoped), *Parking pass* ×2 (attendee-scoped), and **order-scoped** allocations *Power drop — 16A* ×2, *Power drop — 32A* ×1, *Water connection* ×1, *Forklift unloading slot* ×1, *Vehicle pass* ×2. The partner adds staff and, in a separate "Company / event services" portal section, requests 2× 16A power, 1× water, 1× forklift slot — no attendee attached, no free text. The reviewer sees two labeled queues: per-person items and order-level requests. Approving the forklift slot is an approval decision only; getting a forklift there is fulfillment, which is out of scope.

**Production supplier — crew, radios, late changes.** Order for "StageWorks": *Crew* guestlist, radios configured either as an attendee-scoped item (one per named tech) or an order-scoped item ("Radio pack ×10" for the company) depending on how the organizer defined the item — same catalog, the allocation's scope decides. Two days before the event, two crew names change after approval: the organizer **reopens** the order (back to `sent`), the partner edits the two rows (each returns to `pending`), resubmits, the reviewer approves the two rows, and re-approves the order. The order does not silently stay "approved" while containing unreviewed changes.

## Product Docs Consulted

`docs/product/mvp.md` (§Orders, §Order Portal, §Item Allocation, §Approvals), `docs/product/core-flows.md` (Flows 5, 7–10), `docs/product/vision.md` (§Order, §Order Portal, §Controlled partner self-service).

## Domain Docs Consulted

`docs/domains/orders.md`, `docs/domains/partners.md`, `docs/domains/items.md`, `docs/domains/attendees.md`, `docs/domains/guestlists.md`, `docs/domains/custom-fields.md`, `docs/domains/templates.md`, `docs/domains/template-blocks.md`, `docs/domains/template-rendering.md`, `docs/domains/activity.md`, `docs/ai/CONVENTIONS.md`. Where this spec deviates from `orders.md` (status set, token model, permission list), the deviation is deliberate and listed in §Recommended Domain-Doc Amendments — the 0038A supersede pattern.

## Decisions Applied

- **D1 — Same item catalog, two request scopes.** Person-specific things (guard badge, per-guard radio, meal voucher) and company/order-level things (power drop, water connection, forklift unloading slot, vehicle pass, parking allocation) are all **items** in the existing per-event catalog. What differs is the **scope** of the allocation and of the request row: attendee-scoped rows are `order + attendee + item`; order-scoped rows are `order + item` with no attendee. Scope is an explicit discriminator with a CHECK constraint — never bare nullable `attendee_id`. Why: one status/review/allocation machinery (already shipped) serves both; no free-text channel; no second request model. The catalog encodes specificity ("Power drop — 16A"), so order-level requests stay quantity/status-based. The "attach it to a crew lead" workaround is **rejected**: it would put company logistics into per-person credential surfaces (check-in would try to issue a forklift to a person; the request would die with the attendee row).
- **D2 — Portal credential = stored access key (0037 pattern), not hashed+TTL.** `orders.access_key` stores a 24-char alphanumeric bearer key generated by the shipped `generateAccessKey` helper; document URL `/o/{key}` on `apps/external`; API calls carry the key in the POST body only; **no time expiry** — access is gated by `portal_active`, `closed`, and the deadline; regeneration is the invalidation mechanism; revoke = `portal_active` off. Why: one credential model per external app; the dashboard can re-display/copy the link (a hashed token cannot support the copy-link affordance `orders.md` itself specifies); the deadline already expresses time pressure — a TTL is a second, confusing clock. Deliberate tradeoff: the stored key is a **write-capable** bearer secret, so DB-at-rest protection, log redaction, permission-gated link actions, and outbox body encryption are load-bearing controls (§Token/Code Handling). The previous draft's `order_portal_tokens` table is dropped — one key per order by construction.
- **D3 — Real templated portal page, direct selector, required functional blocks.** The portal renders through an `order_page` template authored in the existing template editor/block model and the 0037 render spine — no separate order-template system, no dormant selectors. Selection is `orders.portal_template_id` (direct FK): orders have a configuration-time choice, not a viewer-resolution problem, so extending `template_assignments` (which has no order target) is rejected. Required functional blocks are validated at save, at selection, and at send; a template can never remove the partner's ability to submit (§Template Model). Fallback rendering for already-sent orders whose template later becomes unusable is owned by `0033`.
- **D4 — Simplified lifecycle.** Stored statuses: `draft, sent, submitted, changes_requested, approved, declined, closed`. `pending_review` is **derived** from child counters; portal editability/**locked** is **derived** from `portal_active`, `closed_at`, `deadline_at`, `allow_edits_after_submit`, and status; `auto_lock_after_approval` is dropped (approval makes the portal read-only by rule; reopen re-enables). Why: operators need "waiting on partner / needs my review / done / overdue", and a stored `locked` status would erase `approved`.
- **D5 — Strict approve.** An order can move to `approved` only with **zero pending child rows** (attendee rows, attendee-scoped item rows, order-scoped item rows). Approval means *the package is fully reviewed and resolved* — not that every request was accepted (declined rows are fine), and not that anything was fulfilled. Approving never cascade-approves children; declining an order never cascade-declines them; declining a child never declines the order.
- **D6 — Row-level review notes.** Declining a row (attendee or item request) may carry a reviewer note stored on the row and shown in the portal beside the row's status. When the partner corrects a declined row it returns to `pending` and the **current** note is cleared; history stays in activity. Current note ≠ historical audit trail.
- **D7 — Fixed transactional emails.** `order_invite` and `order_changes_requested` are fixed react-email templates registered in `@runsheet/email` (order variables + portal link; `containsTokenUrl: true`). Templated `order_email` rendering is a follow-up (§Sequencing).
- **D8 — One approval mode per order** (`auto_approval` | `manual_review`), applied **at submit**, not at row save. Rows persist immediately as not-submitted work; nothing auto-approves on autosave (§State Transitions).
- **D9 — Plan limit at create; drafts count.** `partner_orders_per_event` gates order creation, counting non-deleted orders per event (mirrors the guestlist guard and the row-count shape of the existing usage read model). Draft orders can be soft-deleted to free the slot.
- **D10 — Portal-field coverage is a send gate.** Required fields are *not* auto-exposed to partners. For every guestlist allowed on the order, every field the partner must complete at submit must be `portal_editable`; otherwise **send is blocked** with a clear internal error (§Validation Rules). 0032 owns the `portal_editable` configuration surface (guestlist custom-field settings).
- **D11 — Trimmed permission set** (12 keys, §Permissions); the four `order.portal.*` keys from `orders.md` collapse into `order.portal.manage`.
- **D12 — Review reuses shipped machinery.** Order review queues are the existing attendee/assigned-item review components and mutations (`applyAssignedItemsStatus`, attendee approve/decline, combined decisions, partial grants, reactivation) filtered/labeled by order — no parallel review implementation.

## Data Model Changes

New enums (`packages/database/src/enums/orders.ts`, re-exported from `enums/index.ts`):

- `order_status`: `draft, sent, submitted, changes_requested, approved, declined, closed`.
- `order_approval_mode`: `auto_approval, manual_review`.
- `item_request_scope`: `attendee, order` (shared by allocations and request rows).

New table `orders` (`packages/database/src/schema/orders.ts`):

- `id` uuid pk; `workspace_id` (denormalized); `event_id` fk → events (`cascade`, ownership source); `partner_id` fk → partners (`restrict`, same workspace; **editable while `draft` only** — changing it clears the contact selection, Revision B); `name` text nullable (organizer-facing order label, length-capped; headers/lists fall back to the partner name when null; Revision B); `display_number` int (per-event, allocated server-side with the existing advisory-lock repo pattern — precedents in `custom-fields.repo.ts` / `event-dates.repo.ts`; rendered `ORD-${display_number}` at read time, never stored); `status` `order_status` default `draft`; `approval_mode` `order_approval_mode` default `manual_review`; `deadline_at` timestamptz nullable; `max_attendees` int nullable (check `> 0`); `allow_edits_after_submit` boolean default false; `instructions` text nullable (plain text, length-capped; rendered in the portal header block and emails); `portal_template_id` uuid nullable fk → templates (`restrict`; must be same-event, type `order_page`, active at selection/send); `access_key` varchar(24) nullable (generated at send via `generateAccessKey`; partial unique index where not null; **never exposed in GraphQL types, lists, or exports**); `portal_active` boolean default false; `portal_last_opened_at` timestamptz nullable; `submitted_at` / `approved_at` / `declined_at` / `closed_at` nullable; `changes_requested_message` text nullable (latest partner-visible message); `created_by_user_id` / `updated_by_user_id`; `created_at`, `updated_at`, `deleted_at`.
- Unique `(event_id, display_number)`; index `(event_id, status, deleted_at)`; index `(partner_id)`.

New table `order_contacts` (`packages/database/src/schema/order-contacts.ts`):

- `id`, `workspace_id`, `event_id`, `order_id` fk → orders (`cascade`), `partner_contact_id` fk → partner_contacts (`restrict`), `recipient_name` text snapshot, `recipient_email` text snapshot, `is_primary` boolean, `invite_sent_at` nullable, timestamps. Unique `(order_id, partner_contact_id)`. Contacts may be added after send; each (re)send snapshots and stamps `invite_sent_at`. All contacts share the one order link.

New table `order_guestlist_access` (`packages/database/src/schema/order-guestlist-access.ts`):

- `id`, `workspace_id`, `event_id`, `order_id` (`cascade`), `guestlist_id` fk → guestlists (`restrict`, same event), timestamps. Unique `(order_id, guestlist_id)`. Records which guestlists the partner may submit into; attendee capacity is order-level `max_attendees` (per-guestlist caps are future).

New table `order_item_allocations` (`packages/database/src/schema/order-item-allocations.ts`):

- `id`, `workspace_id`, `event_id`, `order_id` (`cascade`), `item_id` fk → items (`restrict`, same event), `event_date_id` nullable fk → event_dates (`restrict`, same event), `scope` `item_request_scope` not null, `limit` int (check `>= 0`), timestamps.
- Uniqueness across nullable `event_date_id`: two partial unique indexes — `(order_id, item_id, scope) WHERE event_date_id IS NULL` and `(order_id, item_id, event_date_id, scope) WHERE event_date_id IS NOT NULL`. An item allocated to the same order in both scopes = two rows.
- **Scope/catalog compatibility (enforced here, making the existing metadata real):** `scope = 'attendee'` requires `items.assignment_scope ∈ {attendees, attendees_and_orders}`; `scope = 'order'` requires `∈ {orders, attendees_and_orders}`; `operational` items are never order-allocatable. No `approval_mode` column (D8).

New tables for order custom fields (Revision B — `packages/database/src/schema/order-custom-fields.ts`, `order-custom-field-values.ts`): deliberately **separate definition/value tables** rather than widening the guestlist-scoped `custom_fields` (which is `guestlist_id NOT NULL` with per-guestlist uniqueness and shipped config surfaces — a discriminator retrofit would touch every 0026 surface for no gain):

- `order_custom_fields`: `id`, `workspace_id`, `event_id` fk → events (`cascade`), `key`, `label`, `type` (reuses the shipped `customFieldTypeValues` enum), `required` boolean, `portal_editable` boolean default false (0033 seam; internal editing ignores it), `sort_order`, timestamps, `deleted_at`. Unique `(event_id, key)`. Definitions are **event-scoped** (one field set for all orders of the event).
- `order_custom_field_values`: `id`, `workspace_id`, `event_id`, `order_id` fk → orders (`cascade`), `order_custom_field_id` fk (`restrict`), value column(s) mirroring `attendee_custom_field_values`' storage shape exactly, timestamps. Unique `(order_id, order_custom_field_id)`.
- Internal editing UX is the attendee pattern (inline per-type rows, full value-set rebuild on commit). `required` is enforced at partner submit (0033) like attendee required fields — internal edits may leave required fields empty while `draft`.

New table `order_remarks` (Revision B — `packages/database/src/schema/order-remarks.ts`): mirrors `attendee_remarks` column-for-column against `order_id` — `id`, `workspace_id`, `event_id`, `order_id` fk → orders (`cascade`), `body` text, `created_by_user_id` (+ title snapshot per the attendee pattern), `updated_by_user_id`, `deleted_at`, timestamps. Internal-only (never portal-visible), soft-deleted, no pinning.

**Proposed extension of `assigned_items`** (`packages/database/src/schema/assigned-items.ts`) — precise, not a nullable-column hack:

- Add `order_id` uuid nullable fk → orders (`restrict`) — the column the schema comment already reserves for 0032.
- Make `attendee_id` **nullable** and add `scope` `item_request_scope` not null default `'attendee'`.
- CHECK constraint: `(scope = 'attendee' AND attendee_id IS NOT NULL) OR (scope = 'order' AND attendee_id IS NULL AND order_id IS NOT NULL)`.
- The three supported cases:

| Case | `scope` | `attendee_id` | `order_id` |
|---|---|---|---|
| Internal/non-order attendee item (today's rows; backfilled `scope='attendee'`) | `attendee` | set | null |
| Partner-order attendee item | `attendee` | set | set |
| Partner-order order-level item | `order` | **null** | set |

- Add nullable `review_note` text (current reviewer note; D6). Also add `review_note` to `attendees` (nullable text) for attendee-row notes.
- **Naming debt, stated plainly:** `assigned_items` is reused for MVP because it already carries the status/review/allocation machinery; order-scoped rows are *not* "assigned to a person". Every attendee-keyed surface (attendee detail matrix, check-in, briefing item lists, per-attendee counts) must **explicitly exclude `scope='order'` rows** — they already filter by `attendee_id`, which order rows never match, but the spec-level rule is explicit so no future surface joins them accidentally. Fulfillment/issuing for order-scoped rows is future; MVP rejects issue actions on `scope='order'` rows. A rename or split table can be revisited when order-level fulfillment is designed.

Modify `attendees`: add `order_id` uuid nullable fk → orders (`restrict`) — portal-created attendees set it plus `source = 'order_portal'` (enum value exists). **Revision B:** internal actors may also attach: the order Attendees tab supports manually adding an attendee to the order (create-attendee with `order_id`, guestlist restricted to the order's allowed guestlists, counted against `max_attendees`) and removing one (the existing attendee soft delete, which frees cap/allocation capacity). Internally added rows keep their internal `source`. Writes attaching `order_id` (either table) validate the row belongs to the same `workspace_id`/`event_id` as the order — the FK alone cannot enforce that.

Repositories (`packages/database/src/repositories/`, factory + data-access only): `orders.repo.ts` (incl. advisory-lock `nextDisplayNumberForEvent` and allocation/pending-count read helpers), `order-contacts.repo.ts`, `order-guestlist-access.repo.ts`, `order-item-allocations.repo.ts`, and (Revision B) `order-custom-fields.repo.ts`, `order-custom-field-values.repo.ts`, `order-remarks.repo.ts`; extend `assigned-items.repo.ts` for scoped rows. Schema re-exported from `schema/index.ts`; migration via `pnpm db:generate` (additive; backfill = `scope='attendee'` default on existing rows, no data rewrite).

`@runsheet/validation`: order permission keys added to `OPERATIONAL_EVENT_PERMISSION_KEYS` (`packages/validation/src/operational-event-permissions.ts`); Zod schemas for order create/update, allocation input (with scope), send, review, request-changes (message + row notes) inputs; the `order_page` template-contract additions below.

## Template Model (order_page authoring contract)

Owned here; rendered externally by `0033`. Extends the shipped template system — `template-definitions.ts` already defines `order_page` (empty `required-blocks.ts` entry, placeholder `default-blocks.ts`); this spec fills them in.

New block kinds (registered in `packages/validation/src/templates/block-registry.ts` / `block-configs.ts`, category **system** or **hybrid** per `template-blocks.md`; editor cards in the dashboard block editor):

| Block kind | Purpose | Mode | Data it may receive (from the 0033 portal view model) | Missing/invalid behavior |
|---|---|---|---|---|
| `order_header` | Order identity: partner name, `ORD-N`, event name, deadline, status, organizer `instructions` | Display (system) | order identity, partner name, event name/dates, deadline, status, instructions | Required; template invalid without it |
| `order_attendee_entry` | Add/edit crew within order rules | **Interactive** (system) | allowed guestlists, portal-editable field definitions, event dates, remaining attendee capacity | Required; validated at save/select/send |
| `order_attendee_overview` | Submitted crew list with per-row status + current review note | Display (system) | the order's own attendee rows (status, note, display id) | Required |
| `order_item_requests` | Request allocated items — **both scopes**, presented as "Per-person items" and "Company / event services & logistics" | **Interactive** (system) | allocations + counters (both scopes), the order's own item rows | Required |
| `order_submit` | Submit / resubmit; shows validation errors and remaining required work; submitted/read-only states | **Interactive** (system) | submit eligibility, validation summary, order status | Required |
| `order_change_requests` | Current `changes_requested_message` + anchors to rows needing fixes | Display (system) | change-request message, declined/noted row references | Required |
| Optional content | heading, rich text, divider, contact/help copy | Display (editable) | template content only | Optional; standard section blocks |

- `required-blocks.ts` for `order_page` = the six system blocks above; `default-blocks.ts` seeds a new `order_page` template with all of them plus one editable section. Saving a template that removes a required block is rejected server-side (existing required-block validation mechanism).
- **Interactive blocks are contracts, not markup**: the resolved model carries them as typed placeholders + configuration; `apps/external` hydrates them with real portal components (`0033` owns hydration). Display blocks render through `@runsheet/template-renderer/react` like briefing blocks.
- **Variables:** add `order.*` and `partner.*` scopes to `packages/validation/src/templates/variable-catalog.ts` for the order types (e.g. `order.displayCode`, `order.deadline`, `partner.name`, plus existing `event.*`) — **verified absent today**; this spec adds them. Section visibility rules remain unavailable for `order_page` in MVP (the condition catalog has no order sources; unchanged).
- **Selection:** `orders.portal_template_id`, nullable while `draft`; send requires a selected, same-event, active, type-`order_page`, required-blocks-valid template. There is no system-seeded default template in MVP, so send without a valid selection is blocked — the "fallback layout" (0033) exists only for already-sent orders whose template later becomes unusable, never as a way to send template-less orders.
- **Internal preview-as-order:** the dashboard template preview path gains an order-context mode (pick an order; renders through the same resolution as `0033`, minus interactivity), permission `order.view` + `event.templates.manage` for editing.

## API or Handler Changes

New module `apps/api/src/modules/orders/` following the `guestlists/`/`items/` layout (`module.ts`, `resolvers.ts`, `mapper.ts`, `fields.ts`, `activity.ts`, `helpers/` incl. `allocation.ts`, `lifecycle.ts`, `portal-field-coverage.ts`):

- Configuration: `mutations/create-order.ts` (plan-limit gate), `update-order.ts` (patch-style: **name**, deadline, instructions, approval mode, max_attendees, allow_edits_after_submit, template selection, allocation + guestlist-access + contact diffs incl. a **primary-contact designation**, and **partner change while `draft` only** — clears the contact selection, re-validates same-workspace; lifecycle fields not editable here), `delete-order.ts` (soft delete, **draft status only**).
- Revision B surfaces: `set-order-custom-field-values.ts` (full value-set rebuild, attendee pattern; gated `order.update`), order custom-field definition CRUD (event-scoped config surface; gated like guestlist field config), `create-order-remark.ts` / `update-order-remark.ts` / `delete-order-remark.ts` (return the updated `Order`, mirroring the attendee remark mutations; gated `order.remarks.manage`), and internal manual attendee attach — the attendees module `create-attendee` path accepts an optional `orderId` (validated: same event/workspace, guestlist ∈ the order's allowed guestlists, `max_attendees` counting rule) so the order Attendees tab can add a person; removal is the existing attendee soft delete.
- Lifecycle: `send-order.ts` (draft → sent: validates contacts/template/coverage/allocations, generates + stores `access_key`, sets `portal_active = true`, snapshots contacts, enqueues invite inside the transaction via `enqueueEmail` from `apps/api/src/modules/email/outbox/enqueue.ts`), `approve-order.ts` (strict zero-pending gate), `decline-order.ts`, `request-order-changes.ts` (stores message; optional per-row decline+note inputs delegate to the child review helpers), `reopen-order.ts`, `close-order.ts`, `regenerate-order-access-key.ts`, `revoke-order-portal.ts` (`portal_active = false`), `reveal-order-portal-link.ts` (returns the `/o/{key}` URL once per call; records `order.portal_link_copied`; response never cached or persisted client-side).
- Review: thin order-scoped wrappers over the **existing** attendee approve/decline mutations and `applyAssignedItemsStatus` (approve/decline/revoke/restore) — extended to accept an optional `reviewNote` on decline and to handle `scope='order'` rows (which skip the attendee-date checks and are excluded from issue actions).
- Queries: `orders(eventId, filter)` (bounded list), `order(id)`; contacts, guestlist access, allocations (with `requested/approved/pending/remaining` counters per scope), pending-review counters, and the two labeled review queues exposed as `Order` fields via DataLoaders.
- All multi-row writes wrap in `ctx.db.transaction(async ({ repos }) => …)`; allocation-affecting review actions take the per-order advisory lock shared with `0033`'s submit path.

SDL — new `apps/api/schema/order.schema.graphql`: `Order` (id, event, partner, **name**, displayNumber, displayCode, status, approvalMode, deadlineAt, maxAttendees, allowEditsAfterSubmit, instructions, portalTemplate, portalActive, portalLastOpenedAt, submittedAt/approvedAt/declinedAt/closedAt, changesRequestedMessage, contacts, guestlistAccess, itemAllocations, allocationSummary, pendingCounts, derived badges, **customFieldValues, remarks** — Revision B), `OrderContact` (incl. isPrimary), `OrderItemAllocation` (with scope + counters), `OrderCustomField`, `OrderRemark`, enums. **`access_key` is never projected**; `revealOrderPortalLink` returns `{ portalUrl }` as an explicit one-time payload with a non-cached request policy. Run `pnpm codegen`.

Authorization sequence (every resolver, mirroring the guestlists module): `requireAuth` → resolve order/event → ownership chain (order → event → workspace; partner same workspace; contacts belong to partner; guestlists/items/event-dates/template same event) → `requireEventPermission` (`apps/api/src/modules/events/helpers/permissions.ts`) → `assertEventEditable` → `parseInput` → plan-limit gate on create → mutate + `recordActivity` in one transaction.

## Permissions

New event-scoped keys — added to `PERMISSION_CATALOG` in `packages/auth/src/permissions/permissions.constants.ts` under a new `orders` category, and to `OPERATIONAL_EVENT_PERMISSION_KEYS`:

- `order.view`, `order.create`, `order.update`, `order.delete` (draft-only soft delete), `order.send`, `order.approve`, `order.decline`, `order.request_changes`, `order.reopen`, `order.close`, `order.portal.manage` (reveal/copy link, regenerate key, revoke portal, resend invite), `order.activity.view`, and (Revision B) `order.remarks.manage` (add/edit/delete internal remarks — the `attendee.remarks.manage` analog; reading rides on `order.view`). 13 keys total; D11's collapse rationale unchanged.

Child review reuses existing keys: `attendee.approve` / `attendee.decline` for attendee rows; `item.approve` for item-request rows (both scopes; already gates the shipped assigned-item lifecycle). No new child-review keys.

Seeded role grants: Workspace Owner/Admin — all (via catalog). Event Manager — all order keys (incl. `order.remarks.manage`). Event Guestlist Manager — `order.view`, `order.activity.view`, `order.remarks.manage` (mirrors its attendee remark grant) + its existing attendee review keys (no send/approve/decline/close/portal.manage). Event Viewer — `order.view`, `order.activity.view`. Check-in Staff — `order.view`.

Deviation from `orders.md`'s suggested list (no `order.lock`; `order.portal.*` collapsed) is flagged in §Recommended Domain-Doc Amendments.

## Activity Log

Internal-actor strings recorded by this spec (registry: `apps/api/src/core/activity/types.ts`; most already reserved in `docs/domains/activity.md` §Order Activity):

- `order.created`, `order.updated`, `order.deleted`, `order.invite_sent`, `order.access_key_regenerated` (supersedes reserved `order.portal_token_rotated`), `order.portal_revoked`, `order.portal_link_copied` (new), `order.approved`, `order.declined`, `order.changes_requested`, `order.reopened`, `order.closed`, `order.deadline_changed`, `order.approval_mode_changed`, `order.attendee_allocation_changed`, `order.item_allocation_changed`, and (Revision B) `order.remark_added` / `order.remark_updated` / `order.remark_deleted` (mirror the attendee remark strings; body never in metadata). Name and partner changes ride on `order.updated` deltas (`{ name: { from, to } }`, `{ partner_id: { from, to } }`); custom-field value edits record changed keys only (`{ custom_field_values: { changed: [keys] } }`).
- Child review reuses the **already-registered** `attendee.approved`/`attendee.declined` and `assigned_item.approved`/`assigned_item.declined`/`assigned_item.revoked` (this spec adds order id/scope to their metadata where present).
- Not recorded/removed vs the reserved list: `order.locked` / `order.portal_reopened` (no stored lock; reopen is one action → `order.reopened`).

Metadata uses `{ field: { from, to } }` deltas; allocation changes as `{ added, removed, changed }` id/limit/scope lists; review notes recorded as `{ review_note: { changed: true } }` (no free text). **The access key never appears in metadata, summaries, or exports** — the denylist in `apps/api/src/core/activity/metadata.ts` already rejects key/token patterns; extend it if the `access_key`/`key` field names are not covered. Target type `order`; recorded via `core/activity/record.ts` inside the mutation transaction.

Portal-actor strings (`order.portal_opened`, `order.submitted`, `attendee.submitted`, `assigned_item.requested`, …) are owned and recorded by `0033`; each string enters the registry exactly once.

## Emails

Fixed transactional templates registered in `@runsheet/email` (pattern: input schema in `schemas.ts` union → definition in `definitions.ts` → component in `templates/*.tsx` → `registry.ts`; the `event` namespace already exists):

- `event.order_invite.v1` — to each selected contact with an email; content: event name, partner name, `ORD-N`, deadline, organizer `instructions`, portal link (`/o/{key}`). `containsTokenUrl: true` (outbox body encryption + purge apply because the body carries the bearer key). Enqueued **inside** the send transaction. Re-sendable to later-added contacts (`order.portal.manage`).
- `event.order_changes_requested.v1` — to the same recipients on `request-order-changes`; content: the message, count of rows needing fixes, portal link. Same `containsTokenUrl` handling.

Approved/declined partner notices and deadline reminders are future. Rendering user-authored `order_email` templates is the named follow-up (§Sequencing).

## Plan Limits

- New guard `apps/api/src/modules/billing/entitlements/can-create-partner-order.ts` (the previous draft cited a `can-submit-order.ts` stub — **no such file exists**; this is new work modeled on `can-create-guestlist.ts`), enforced in `create-order.ts` via `assertPlanLimitAllowed`: counts non-deleted orders in the event against `partnerOrdersPerEvent` (Free 3 / Pro 25 / Scale+ unlimited).
- Replace the pinned `largestEventPartnerOrders: 0` in `packages/billing/src/over-limit/limit-usage-read-model.ts` with a real count so the existing `partner_orders_per_event` violation wiring works.
- Drafts count; deleting a draft frees the slot.

## Token/Code Handling

The order access key is a **write-capable bearer secret** — the deliberate MVP tradeoff of the shared-link model. Required controls (0032 side; `0033` owns the verification/leakage side):

- Generated server-side at send (`generateAccessKey`; format `isAccessKeyFormat`); stored directly in `orders.access_key`; **regeneration replaces it and invalidates all previously shared links**; revoke sets `portal_active = false` without changing the key.
- Reveal/copy, regenerate, revoke, and resend are **permission-gated** (`order.portal.manage`) and each records activity (`order.portal_link_copied`, `order.access_key_regenerated`, `order.portal_revoked`, `order.invite_sent`) **without the key** in any metadata, summary, log line, or analytics event.
- The key is never projected on `Order` types, lists, or exports; the reveal mutation's response must not be written to any normalized cache or client persistent storage.
- Key-bearing emails flow through outbox body encryption/purge (`containsTokenUrl: true`).
- Server/access-log redaction of `/o/{key}` path segments where feasible (0033 lists the concrete redaction set); portal API calls carry the key in the POST body only.
- No time expiry: access gates are `portal_active`, order not `closed`, deadline rules, and key match. Rationale in D2.

## Validation Rules

- `partner_id`: active, non-deleted partner in the same workspace. **Changeable while `draft` only** (Revision B); the change clears the contact selection (contacts belong to the partner). Selected contacts: belong to the order's partner, non-null email at send; snapshots captured per send; exactly one contact may carry the primary designation.
- `name` (Revision B): optional, trimmed, length-capped (match the attendee-name cap); never used for identity — `ORD-N` stays the display code.
- Order custom-field values (Revision B): value type must match the field definition; unknown/deleted field ids rejected; full-set rebuild semantics identical to `setAttendeeCustomFieldValues`. `required` is a partner-submit gate (0033), not an internal-edit gate.
- Manual attendee attach (Revision B): attendee's guestlist ∈ the order's allowed guestlists; same event/workspace; counted against `max_attendees` (same counting rule); rejected on `closed` orders.
- Allowed guestlists: non-deleted, same event; duplicates rejected. Item allocations: same-event item (and event date, when set); `limit >= 0`; scope/catalog compatibility per §Data Model; duplicate `(item, date, scope)` rejected.
- `max_attendees`: null or positive. **Counting rule:** live attendee rows on the order with status `pending` or `approved` count; `declined` and soft-deleted rows do not. Reducing `max_attendees` or an allocation `limit` below current counted usage is blocked with a product-facing error.
- `deadline_at`: optional, any change recorded (`order.deadline_changed`). No "must be future" precondition — the deadline gates the portal, not the key (D2).
- `portal_template_id`: same event, type `order_page`, `active`, required blocks present — validated at selection and re-validated at send.
- **Portal-field coverage (send gate, D10):** for every allowed guestlist, every required custom field must be `portal_editable`. Otherwise send fails with: *"Crew guestlist has 2 required fields that are not enabled for partner portal submission. Enable them for portal use or adjust the guestlist requirements before sending this order."* No auto-exposure; internal-only fields never render in the portal.
- Note (verified): there is **no guestlist email-required setting in code** — attendee email is optional in portal submission unless a required custom field of type `email` is configured (see Open Questions).
- Send requires ≥1 selected contact, a valid template, and coverage; only from `draft`.
- **Approve gate (D5):** zero pending child rows across attendee rows and both item-row scopes; otherwise the action is rejected/disabled with the reason, e.g. *"Resolve 3 pending attendees and 2 pending item requests before approving this order."*
- Review actions on child rows use the existing transition rules (`assigned-item-transitions.ts`); order-scoped rows additionally reject issue actions (fulfillment is future).
- Lifecycle mutations are idempotent when the target state is already set; illegal transitions reject with `INVALID_INPUT`. Mutations under an archived event are rejected by `assertEventEditable`.

## State Transitions

Stored lifecycle (actor → transition):

| From | To | Actor / trigger |
|---|---|---|
| `draft` | `sent` | internal `order.send` — key generated, `portal_active = true`, contacts snapshotted, invite enqueued |
| `sent` | `submitted` | **partner submit (`0033`)** — sets `submitted_at`; approval mode applied (below) |
| `submitted` | `changes_requested` | internal `order.request_changes` — message stored; optional row declines + notes |
| `changes_requested` | `submitted` | **partner resubmit (`0033`)** — approval mode applied again |
| `submitted` \| `changes_requested` | `approved` | internal `order.approve` — only with zero pending children; sets `approved_at`; portal becomes read-only |
| `sent` \| `submitted` \| `changes_requested` | `declined` | internal `order.decline` — whole package rejected; children keep their statuses; portal read-only |
| `submitted` \| `changes_requested` \| `approved` \| `declined` | `sent` | internal `order.reopen` — portal editable again; **child statuses are not wiped**; a reopened-and-changed order is no longer `approved` (it is `sent` until resubmitted and re-reviewed) |
| any non-`closed` | `closed` | internal `order.close` — terminal; `portal_active = false`; internal read-only except admin corrections |

Reopen is internal-only and never available from `closed`.

**Approval-mode application (at submit/resubmit only — never on row autosave):**

- Rows created or edited through the portal before submit persist immediately with status `pending` and read as "not submitted yet" while the order is `sent` (this is the partial-work model — no draft layer).
- `manual_review`: submit validates all rows (required portal fields, allocation, date rules) and surfaces them as pending review; order → `submitted`.
- `auto_approval`: submit validates, then in one transaction transitions valid within-allocation `pending` rows → `approved` (system actor) and, if zero pending rows remain, auto-approves the order (system actor). Over-allocation or invalid rows **block the submit** — auto-approval never bypasses allocation or validation.
- Editing after approval requires an explicit reopen; new/edited rows return to `pending` and are re-reviewed (or re-auto-approved) on resubmit. An approved order can never silently accumulate pending rows while still reading `approved`.

Child-row transitions are the shipped set (`pending → approved|declined`, `approved → revoked`, `revoked → pending|approved`, `declined → approved`, reactivation preserving row identity). A partner edit to a `declined` row returns it to `pending` and clears the current `review_note` (`0033` records the edit).

Derived states/badges (never stored): `pending_review` (child counters), `locked` (portal read-only), `overdue` (deadline passed ∧ not submitted/approved/declined/closed), `portal_opened`, `partially_approved`, `has_declined_rows`, `needs_partner_changes`.

**Approval language (canonical, used verbatim in both specs):** order approval means the package is fully reviewed/resolved. It does **not** mean every child request was accepted, and it does **not** mean fulfillment happened. Examples: 117 approved + 3 declined + 0 pending → order may be approved. 117 approved + 3 pending → it may not. 2 approved power drops + 1 declined vehicle pass + 0 pending → may be approved. A forklift request still pending blocks approval.

## UI Notes

- **New event-scoped Orders area** (verified: no orders route or nav entry exists today): route group under the event shell + sidebar entry gated by `order.view`.
- **Order list**: DataTable (members-list pattern) — `ORD-N`, partner, status badge, derived chips (`Needs review · N`, `Overdue`, `Locked`, `Changes requested`), deadline, allocation summary; filters by status/partner/overdue.
- **Order detail (Revision B — attendee-detail parity is binding).** Same shell as Attendee Detail (event shell, own content chrome, context bar with back pill), tab state in the route's optional `{-$tab}` segment, tabs exactly **Overview / Attendees / Remarks / History** (Remarks carries a count pill). Header: order `name` inline-editable (fallback: partner name), `ORD-N` mono pill, status badge, derived chips + deadline chip; right cluster = primary lifecycle actions with disabled-reasons (approve shows the pending-children reason verbatim; short verbs + scope captions) and an actions menu (send/resend, reveal/copy link with one-time semantics, regenerate with "invalidates all previously shared links" confirm, revoke portal, close, delete-draft).
  - **Overview = the management surface, edited inline** (`InlineEditableValue` / `EditableDetailRow` style — no separate Configuration tab). Main column: details card (partner selector draft-only, primary-contact selector, template selector with preview-as-order + unusable-template warning, deadline, approval mode, max attendees, allow-edits-after-submit, instructions), order custom fields (DetailsSection pattern with show-more), and the **allocations section split into two labeled groups** — *Attendee-assignable* (per-allocation `limit/requested/pending/approved/remaining` counters; per-person review lives on the Attendees tab) and *Order-level / company services & logistics* (order-scoped request rows reviewed here: approve-N-pending, partial grant "Approve X · decline Y", adjust approved quantity, decline/revoke with optional reviewer note; never an issue action) — reusing the shipped `AssignedItemsAllocationTable` / `AllocationCellPopover` machinery. Changes-requested banner when set. Sidebar column (attendee `SummarySection` pattern, sticky): status, review-state counters, deadline, submitted/approved timestamps, portal state + last opened, allocation totals, remarks count; recipients card (invite state per contact, resend, manage); latest remarks + latest history previews with view-all links.
  - **Attendees**: order-filtered attendee rows reusing the shipped review components (review bar, combined decision, partial grants); decline captures an optional row note; **manual add** (create-attendee scoped to the order's allowed guestlists, counted against the cap) and **remove** (attendee soft delete) per `attendee.create`/`attendee.delete`.
  - **Remarks**: internal team remarks, the attendee remarks pattern verbatim (composer, cards with inline edit/delete, internal-only framing, `order.remarks.manage`).
  - **History**: the shared activity timeline (`ActivityTimeline`, period grouping, scoped density, load more) filtered to the order, gated `order.activity.view`.
- **Send dialog** surfaces the D10 coverage validation and recipient list (unchanged).
- The v1 six-tab detail (configuration/items/portal tabs) is superseded by this layout; the order **list** page and create flow are unchanged except linking into the new tabs.
- **Guestlist custom-field settings** gain the `portal_editable` toggle ("Partner portal: editable") — the config surface D10 depends on.
- **Template editor**: the six `order_page` system block cards (non-removable) + optional content sections; preview-as-order.
- Review actions follow the established approval-flow UX rules: short verbs with scope captions, no silent permission degradation, "allocations" wording, no "approve order approves everything" shortcut.
- Permission-aware affordances; access-limited (not empty) states without `order.view`; archived event ⇒ read-only. i18n keys + design tokens only.

## Test Plan

Scenario tests (integration, `*.integration.test.ts`):

- **Security-company flow:** create + configure (guestlist, caps, attendee-scoped allocations) → send (coverage gate passes) → portal rows arrive pending (via `0033` fixtures or direct repo writes) → decline 3 with notes → request changes (message stored, email enqueued) → rows edited back to pending (notes cleared) → approve remaining → approve order succeeds only at zero pending; 117 approved + 3 declined approves, 117 + 3 pending rejects with the reason string.
- **Food-stand flow:** order-scoped allocations (16A/32A power, water, forklift, vehicle passes) → order-scoped request rows (`scope='order'`, null attendee) → both review queues resolve → strict approve; issue action on an order-scoped row rejects; attendee-keyed reads never return order-scoped rows.
- **Production-supplier flow:** approve order → reopen (children untouched, order → `sent`) → edit two approved rows → rows return pending → resubmit under `auto_approval` re-approves valid rows and auto-approves the order (system actor).
- Send: template required (unselected/archived/wrong-type/cross-event/missing-required-blocks all block), coverage gate blocks with the exact error copy, key generated + stored (never in the GraphQL response), invite enqueued in-transaction with `containsTokenUrl` handling, contacts snapshotted.
- Allocation: counting (pending+approved; declined/removed free capacity), reduce-below-usage blocked, scope/catalog compatibility, duplicate-slot rejection, concurrency under the advisory lock.
- Lifecycle: full transition/idempotency/illegal-transition table incl. reopen-from-each-state, closed-is-terminal, no-cascade assertions both directions.
- Plan limit: 4th order on Free rejects `PLAN_LIMIT_EXCEEDED`; deleting a draft frees the slot; usage read model reports real counts.
- Permissions per mutation; workspace isolation; archived-event rejection; key regeneration invalidates (asserted against `0033`'s resolver); activity strings + metadata (no key material; note recorded as `{changed: true}`).
- **Revision B — mixed-scope scenario (binding for UI + tasks):** security-company order with *Crew Wristband* attendee-scoped 50 × Show 1 + 50 × Show 2 (allowed guestlist *Crew*), *Security Tent* order-scoped event-level ×1 (no date), *Walkie-talkie* order-scoped 30 × Show 1 + 30 × Show 2 (60 total) — allocation editor accepts all five rows, the Overview allocation groups split them correctly, per-cell counters and review (approve-N / partial grant / adjust approved quantity) resolve per `(item, date, scope)` cell, and the tent/walkie rows never surface an issue action or any attendee-keyed read.
- **Revision B — editing/remarks/fields:** name/partner/primary-contact edits (partner change blocked after `draft`, contact selection cleared on change); order custom-field value rebuild semantics + definition CRUD; remark add/edit/delete permission matrix + soft delete; manual attendee attach validations (guestlist not in order access rejected; cap counting; closed order rejected) and remove-frees-capacity.

Backend unit (`*.test.ts`): `ORD-` formatter; allocation counter math per scope; lifecycle guard table; coverage-gate helper; CHECK-constraint cases for the three row shapes. Dashboard logic-only: action-availability helper (disabled reasons), counter helpers. Manual: full three-persona walkthrough incl. template editing/preview, link reveal/regenerate/revoke, and the send-gate error.

## Open Questions

All resolved at approval (see §Approval Record for the recorded owner decisions):

- **Guestlist email-required setting** — resolved: custom-field route (email optional unless a required custom field of type `email` is configured); 0026 follow-up possible later.
- **Draft-order deletion permission** — resolved: `order.delete` stays its own key; re-confirm at implementation review.
- **Order-email templated rendering follow-up timing** — resolved: non-blocking named follow-up spec.

## Rollout/Migration Notes

- Additive migration: new tables + enums; `assigned_items` gains `order_id`, nullable `attendee_id`, `scope` (default `'attendee'` backfills existing rows), `review_note`, CHECK; `attendees` gains `order_id`, `review_note`. `pnpm db:generate`; no destructive backfill.
- Revision B additive migration: `orders.name`; `order_custom_fields` + `order_custom_field_values`; `order_remarks`. Permission catalog gains `order.remarks.manage` (+ grants + role-editor allowlist); activity registry gains the three remark strings.
- Permission catalog: new `orders` category + keys + `OPERATIONAL_EVENT_PERMISSION_KEYS` + seeded role grants + dashboard role-editor allowlist.
- Activity registry: add the §Activity strings once (portal-actor strings land in `0033`); verify the metadata denylist covers `access_key`/`key`.
- Email registry: `event.order_invite.v1`, `event.order_changes_requested.v1` (`containsTokenUrl: true`).
- Billing: new `can-create-partner-order` guard; un-pin `largestEventPartnerOrders`.
- Template layer: `order_page` required/default blocks, new block kinds + editor cards, `order.*`/`partner.*` variable scopes.
- Run `pnpm codegen`, `pnpm typecheck`, `pnpm test`, `pnpm test:integration` (needs `TEST_DATABASE_URL`), `pnpm verify`.

### Recommended Domain-Doc Amendments (follow-up; not edited by this spec)

- `docs/domains/orders.md`: status set (7 stored + derived badges; no `pending_review`/`locked` statuses; no `auto_lock_after_approval`), access-key model replacing the hashed one-token-per-order record + `order_portal_tokens`, strict-approve rule, permission list (13 keys; `order.portal.manage` collapse; `order.remarks.manage`), allocation scope + order-scoped request rows, single approval mode, and Revision B surfaces (`orders.name`, order custom fields, order remarks, draft-only partner change, manual attendee attach, the 4-tab attendee-parity detail page).
- `docs/domains/items.md`: `assignment_scope` becomes enforced for order allocation; order-scoped assigned rows + naming-debt note; issuing excluded for order-scoped rows in MVP.
- `docs/domains/activity.md`: `order.access_key_regenerated` (replacing `order.portal_token_rotated`), `order.portal_link_copied`, `order.deleted`; drop `order.locked`/`order.portal_reopened`.
- `docs/ai/CONVENTIONS.md` §Token and Code Conventions: order portal links use the stored access-key model (0037 precedent), not the hashed 24-base64url pattern.
- `docs/domains/attendees.md` + `docs/product/mvp.md`: stale `briefing_token_hash`/`briefing_template_id` passages (superseded by 0037/0038A) and the order-status list.
- `docs/domains/partners.md` §Historical Snapshot Notes: remove the per-recipient "portal token id" mention (one order-level key; contacts carry no token reference).

## Boundary with 0033 and Ownership Matrix

This spec defines the model, rules, and internal surfaces; `0033` is the only consumer of the access key and the only renderer of the portal. The `sent → submitted` transition and all partner-actor activity are triggered by `0033` against rules defined here.

| Area | 0032 Partner Orders | 0033 External Portal |
|---|---|---|
| Order tables, enums, repos, `ORD-N` | owns | consumes |
| Access key generate / store / regenerate / revoke / reveal | owns | — |
| Access key verification + portal auth scope | — | owns |
| Order lifecycle actions (send, approve, decline, request changes, reopen, close) | owns | triggers `sent → submitted` via submit/resubmit only |
| Child review (approve/decline/revoke, reviewer notes) | owns | displays status + current note |
| Attendee/item row creation + partner editing | — | owns |
| Allocation config + counting helpers | owns | enforces at write time (shared helpers, advisory lock) |
| `order_page` block contract, validation, selection, editor, internal preview | owns | — |
| External rendering, functional-block hydration, fallback layout | — | owns |
| Emails (invite, changes-requested) | owns | — |
| Internal-actor activity strings | owns | — |
| Partner-actor activity strings | — | owns |
| Plan limit | owns | — |
| `portal_editable` config + send-time coverage gate | owns | consumes (renders only covered fields) |
| Portal UI/UX, rate limits, CORS/CSRF carve-outs, state pages | — | owns |
| Fulfillment / issuing | neither — check-in/`0035`; future for order-scoped rows | neither |
