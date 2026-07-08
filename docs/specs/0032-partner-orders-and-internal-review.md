# 0032 — Partner Orders and Internal Review

## Status

draft

Canonical status vocabulary per `docs/ai/SPEC_TEMPLATE.md`. An `## Approval Record`
block is added on approval, matching `0026`/`0027`.

## Context

An order is an event-specific, controlled request to a workspace partner to
submit attendees and request items within organizer-defined allocation, approval,
and deadline rules (`docs/product/vision.md` §"Order"; `docs/domains/orders.md`).
Orders are the heart of the partner self-service model. No `orders`,
`order_contacts`, `order_guestlist_access`, `order_item_allocations`, or
`order_portal_tokens` table exists in `packages/database/src/schema/` (confirmed
absent); no order SDL/module exists; and
`apps/dashboard/src/routes/_app/$workspaceSlug/events/$eventSlug/orders/index.tsx`
renders only a placeholder.

This spec builds the **internal** side of orders: create/configure orders, select
the partner + contacts, configure allowed guestlists and item allocations, send the
templated invite email, manage the order lifecycle, and run the internal review
queues. The **external partner-facing portal UI and submission flow are out of
scope and owned by `0033`** — this spec defines the portal token **model**
(table, rotation, revoke) that `0033` consumes, but renders no portal.

Depends on Partners (`0030`), Attendees (`0029`), Templates (`0031`), Items
(`0027`), Guestlists (`0026`), and the email outbox (`0010`).

## Goals

- New `orders` table scoped to an event and partner, with a per-event
  `display_number` (`ORD-N`), status lifecycle, approval mode, deadline,
  attendee/portal settings, latest change-request message, template references,
  and soft-delete.
- New `order_contacts` (recipient snapshots), `order_guestlist_access`,
  `order_item_allocations`, and `order_portal_tokens` tables.
- Per-event order CRUD; configure partner/contacts/allowed-guestlists/item-
  allocations/deadline/approval-mode/templates.
- Send the templated invite email via the existing outbox, activating the portal
  token.
- Internal lifecycle actions: approve/decline order, request changes, lock,
  reopen, close; rotate/revoke the portal token.
- Internal review queues: approve/decline pending attendees and pending item
  requests — **without** cascade-approving children when the order is approved.
- Allocation counters (requested / approved / pending / remaining).
- Wire the reserved `partner_orders_per_event` plan limit.
- Enforce event-scoped permissions; record order + item-request-review activity.
- Replace the orders placeholder with an order list + detail + review surface.

## Non-Goals / Out of Scope

- **The external partner-facing portal UI and submission flow** — `0033`. This
  spec does not render the portal, does not implement attendee add/edit/remove by
  partners, and does not implement the `sent → submitted` transition (the portal
  submit action) or `order.portal_opened`/`attendee.submitted`/
  `assigned_item.requested` (partner-actor activity). It defines the order/token
  model those consume.
- **An elaborate approval-workflow builder.** Review UX is minimal: queues plus
  approve / decline / request-changes; change requests are message-only
  (`docs/domains/orders.md`: "Change requests are message-only in MVP").
- **Cascade approval/decline.** Approving an order must **not** auto-approve
  pending attendees or item requests; declining must not cascade-decline
  (`docs/domains/orders.md` §"Approving an Order"/"Declining an Order").
- **Order file uploads / attachments.** No `allow_file_uploads` field and no order
  file record in MVP (`docs/domains/orders.md`).
- **Per-guestlist attendee allocation.** Attendee allocation is order-level via
  `orders.max_attendees`; per-guestlist `max_attendees` is future
  (`docs/domains/orders.md` §"Order Guestlist Access Record").
- **`allow_requests_above_allocation`** — no such field in MVP; requests above
  allocation are blocked.
- **Reports** — future Reports spec.
- **Hard delete** — administrative cleanup only.

## Product Docs Consulted

- `docs/product/mvp.md` (§"Orders", §"Order Portal", §"Item Allocation",
  §"Approvals")
- `docs/product/core-flows.md` (Flow 2 Partner Order Setup, Flow 4 Internal Review)

## Domain Docs Consulted

- `docs/domains/orders.md` (order/contact/token/guestlist-access/item-allocation
  records, status lifecycle, approval modes, invariants, permissions, activity)
- `docs/domains/partners.md` (partner + contacts referenced by orders)
- `docs/domains/items.md` (item allocation and assigned-item
  pending/approve/decline/revoke lifecycle)
- `docs/domains/attendees.md` (order-linked attendees, status review)
- `docs/domains/templates.md` (`order_page`/`order_email` template selection)
- `docs/domains/activity.md` (canonical order/assigned-item activity strings)
- `docs/ai/CONVENTIONS.md` (display-number, token-hash, soft-delete, permission
  naming)

## Decisions Applied

- **Internal-only slice; portal token MODEL included.** This spec owns the order
  data model, internal configuration/lifecycle, allocations, the portal token
  table + rotation/revoke, and internal review. The portal route and partner
  submission are `0033`.
- **Order record fields** follow `docs/domains/orders.md` §"Order Record"
  verbatim: `id`, `workspace_id`, `event_id`, `partner_id`, `display_number`,
  `status`, `approval_mode`, `deadline_at`, `max_attendees`,
  `allow_edits_after_submit`, `auto_lock_after_approval`, `portal_template_id`,
  `email_template_id`, `portal_active`, `portal_last_opened_at`, `submitted_at`,
  `approved_at`, `declined_at`, `locked_at`, `closed_at`, `created_at`,
  `updated_at`, `deleted_at`. This spec adds `changes_requested_message` as the
  single MVP partner-visible change-request message. No
  `allow_requests_above_allocation`, no `allow_file_uploads`.
- **`display_number` rendered as `ORD-N`** (`docs/ai/CONVENTIONS.md`;
  `docs/domains/orders.md`), unique per event, derived at read time, not stored.
  Allocation uses an advisory transaction lock per event and
  `max(display_number) + 1`, not row count, so deleted/closed orders do not cause
  number reuse.
- **Status enum** (`docs/domains/orders.md` §"Order Status"): `draft`, `sent`,
  `submitted`, `pending_review`, `changes_requested`, `approved`, `declined`,
  `locked`, `closed`. "Portal opened" is not a stored status (derived from
  `portal_last_opened_at` + activity). The `sent → submitted` transition is
  triggered by the portal submit (`0033`); this spec defines the enum and all
  **internal** transitions.
- **Approval mode** is `auto_approval` | `manual_review`
  (`docs/domains/orders.md`), per-order, with an optional per-item-allocation
  override (`order_item_allocations.approval_mode`).
- **Order contacts are recipient snapshots.** `order_contacts` snapshots
  `recipient_name`/`recipient_email` at send time and tracks `invite_sent_at`; it
  carries **no** portal-token reference and **no** per-contact `last_opened_at`
  (`docs/domains/orders.md` §"Order Contact Record"). Selected contacts must
  belong to the order's partner and have an email address at send time; this spec
  does not add an alternate recipient-email input.
- **One shared portal token per order.** `order_portal_tokens` stores only the
  `token_hash`; the raw 24-char base64url token is generated server-side and
  shown/sent **at most once** in the invite email (`docs/domains/orders.md`
  §"Order Portal Token Record"; `docs/ai/CONVENTIONS.md` §"Token and Code
  Conventions"). The generate/hash/format helper mirrors the existing invitation
  token twins (`apps/api/src/modules/workspaces/invitations/token.ts`,
  `apps/api/src/modules/auth/helpers/action-token.ts`:
  `randomBytes(18).toString("base64url")` → 24 chars; hash =
  `createHmac("sha256", TOKEN_SECRET).update(raw).digest("base64url").slice(0,24)`;
  stored `varchar(24)`). The table enforces one token row per order: send creates
  or replaces that row, rotation updates/replaces the same order row with a new
  hash, and revoke marks it revoked. Per-contact attribution is not part of MVP.
- **Allocation is server-enforced; requests above allocation are blocked**
  (`docs/domains/orders.md` §"Order Invariants"). Attendee allocation is
  order-level (`max_attendees`); item allocation is per `(item, optional
  event_date)` with a `limit` and optional `approval_mode` override.
- **No cascade on order approval/decline.** Approving an order is a workflow
  signal, not a cascade: pending attendees and pending item requests are approved
  **explicitly** (`docs/domains/orders.md`). Declining preserves pending children.
- **Order-linked review reuses existing child actions.** Reviewing attendees
  reuses `0029`'s `attendee.approve`/`attendee.decline`; reviewing item requests
  uses `assigned_items` with statuses `approved`/`declined`/`revoked`. This spec
  **extends** the `assigned_items` foundation from `0029`: it adds the
  `order_id` column/FK and exercises the `pending` → `approved`/`declined` and
  `approved` → `revoked` transitions. Partner-requested rows are stored as
  `pending`; `assigned_item.requested` is activity wording only and is owned by
  the portal (`0033`).
- **Wire the reserved plan limit.** `partner_orders_per_event` is a metered
  resource and `canSubmitOrder` is a no-op stub
  (`apps/api/src/modules/billing/entitlements/can-submit-order.ts`). This spec
  replaces the stub with repo-backed counting so Free/Pro caps apply at order
  creation (mirroring `canCreateGuestlist`). (See Open Questions on create vs.
  send gating.)
- **Event-scoped authorization** via `requireEventPermission`. Email send uses the
  existing outbox; the order-invite template is registered in `@runsheet/email`.

## Data Model Changes

New enums (`packages/database/src/enums/orders.ts`, re-exported from
`enums/index.ts`):

- `order_status`: `draft`, `sent`, `submitted`, `pending_review`,
  `changes_requested`, `approved`, `declined`, `locked`, `closed`.
- `order_approval_mode`: `auto_approval`, `manual_review`.

New table `orders` (`packages/database/src/schema/orders.ts`):

- `id` (uuid pk), `workspace_id` (denormalized), `event_id` (fk → events,
  ownership source, `onDelete: cascade`), `partner_id` (fk → partners, same
  workspace, `onDelete: restrict`), `display_number` (int, per-event),
  `status` (`order_status`, default `draft`), `approval_mode`
  (`order_approval_mode`, default `manual_review`), `deadline_at` (nullable),
  `max_attendees` (int, nullable), `allow_edits_after_submit` (bool, default
  false), `auto_lock_after_approval` (bool, default false), `portal_template_id`
  (nullable fk → templates, `onDelete: set null`), `email_template_id` (nullable
  fk → templates, `onDelete: set null`), `portal_active` (bool, default false),
  `portal_last_opened_at` (nullable), `submitted_at` / `approved_at` /
  `declined_at` / `locked_at` / `closed_at` (nullable),
  `changes_requested_message` (nullable text, latest partner-visible message),
  `created_by_user_id` / `updated_by_user_id`, `created_at`, `updated_at`,
  `deleted_at` (nullable).
- Constraints/indexes: unique `(event_id, display_number)`; index `(event_id,
  status, deleted_at)`; index `(partner_id)`; check `max_attendees IS NULL OR
  max_attendees > 0`.

New table `order_contacts` (`packages/database/src/schema/order-contacts.ts`):

- `id`, `workspace_id`, `event_id`, `order_id` (fk → orders, `onDelete: cascade`),
  `partner_contact_id` (fk → partner_contacts, `onDelete: restrict`),
  `recipient_name` (text snapshot), `recipient_email` (text snapshot),
  `is_primary` (bool), `invite_sent_at` (nullable), `created_at`, `updated_at`.
- Index `(order_id)`; unique `(order_id, partner_contact_id)`.

New table `order_guestlist_access`
(`packages/database/src/schema/order-guestlist-access.ts`):

- `id`, `workspace_id`, `event_id`, `order_id` (fk → orders, `onDelete: cascade`),
  `guestlist_id` (fk → guestlists, `onDelete: restrict`), `created_at`,
  `updated_at`.
- Unique `(order_id, guestlist_id)`; index `(guestlist_id)`.

New table `order_item_allocations`
(`packages/database/src/schema/order-item-allocations.ts`):

- `id`, `workspace_id`, `event_id`, `order_id` (fk → orders, `onDelete: cascade`),
  `item_id` (fk → items, `onDelete: restrict`), `event_date_id` (nullable fk →
  event_dates, `onDelete: restrict`), `limit` (int), `approval_mode` (nullable
  `order_approval_mode` — overrides order-level when set), `created_at`,
  `updated_at`.
- Uniqueness must account for nullable `event_date_id`: use either `NULLS NOT
  DISTINCT` where supported or two partial unique indexes, one for whole-event
  allocations `(order_id, item_id) WHERE event_date_id IS NULL` and one for
  date-scoped allocations `(order_id, item_id, event_date_id) WHERE event_date_id
  IS NOT NULL`. Check `"limit" >= 0`; index `(item_id)`.

New table `order_portal_tokens`
(`packages/database/src/schema/order-portal-tokens.ts`), modeled on
`packages/database/src/schema/workspace-invitations.ts` (hashed token + lifecycle
timestamps):

- `id`, `workspace_id`, `event_id`, `order_id` (fk → orders, `onDelete: cascade`),
  `token_hash` (`varchar(24)`, unique), `expires_at` (non-null), `revoked_at`
  (nullable), `last_used_at` (nullable), `created_at`, `updated_at`.
- Unique index on `token_hash`; unique `(order_id)` to enforce one portal token
  row per order; rotation updates/replaces that row instead of inserting multiple
  active rows.

Modify existing tables (deferred by `0029`):

- `attendees.order_id`: add nullable uuid column + FK constraint →
  `references((): AnyPgColumn => orders.id, { onDelete: "set null" })`.
- `assigned_items.order_id`: add nullable uuid column + FK constraint likewise.
- Resolver/repository writes that attach either `order_id` validate the attendee
  or assigned item belongs to the same `workspace_id`/`event_id` as the order; the
  FK alone cannot enforce that ownership boundary.

Repositories (`packages/database/src/repositories/`, factory + data-access only):
`orders.repo.ts` (incl. `nextDisplayNumberForEvent` advisory-lock helper and
allocation-count read helpers), `order-contacts.repo.ts`,
`order-guestlist-access.repo.ts`, `order-item-allocations.repo.ts`,
`order-portal-tokens.repo.ts`. Re-export schema from
`packages/database/src/schema/index.ts`. Migration via `pnpm db:generate`.

`@runsheet/validation`: add the order permission keys to
`OPERATIONAL_EVENT_PERMISSION_KEYS`; add Zod schemas for order create/update,
allocation, send, and review inputs.

`@runsheet/email`: register an `order_invite` (order_email) template key in the
email registry with `containsTokenUrl: true` (the portal link is a token URL →
triggers outbox body encryption). Treated as a **mandatory transactional** email
(partner-contact addressed; not user-preference gated). Template **registration
lives in `@runsheet/email`**, not the API module.

## API or Handler Changes

New module `apps/api/src/modules/orders/` following the `guestlists/`/`items/`
layout (`module.ts`, `resolvers.ts`, `mapper.ts`, `fields.ts`, `activity.ts`,
`helpers/` incl. `allocation.ts`, `token.ts`, `lifecycle.ts`, and concern folders
`contacts/`, `review/`):

- Configuration mutations: `mutations/create-order.ts`, `update-order.ts`
  (deadline/approval-mode/allocations/guestlist-access/templates/contacts diffs),
  `archive`/soft-delete is administrative only (not exposed as a product action;
  closing is the product end-state).
- Lifecycle mutations: `mutations/send-order.ts` (draft → sent: generate + store
  token hash + non-null `expires_at`, set `portal_active = true`, snapshot
  contacts, enqueue invite email, set `invite_sent_at`), `approve-order.ts`,
  `decline-order.ts`,
  `request-order-changes.ts` (stores the latest `changes_requested_message`),
  `lock-order.ts`, `reopen-order.ts`, `close-order.ts`,
  `rotate-order-portal-token.ts`, `revoke-order-portal-token.ts`.
- Review mutations: `review/approve-order-attendee.ts`,
  `review/decline-order-attendee.ts` (reuse the `0029` attendee status helpers),
  `review/approve-item-request.ts`, `review/decline-item-request.ts`,
  `review/revoke-item-request.ts` (operate on `assigned_items` rows).
- Queries: `orders(eventId, filter): [Order!]!` (bounded → array) and
  `order(id): Order`; allocations, contacts, guestlist access, and review queues
  (pending attendees / pending item requests) exposed as fields on `Order`
  resolved via DataLoaders.
- All multi-row writes (create with allocations + guestlist access + contacts;
  send with token + contacts + email enqueue; allocation diffs) wrap in
  `ctx.db.transaction(async ({ repos }) => …)`. `enqueueEmail`
  (`apps/api/src/modules/email/outbox/enqueue.ts`) is called **inside** the
  send transaction so the outbox row commits atomically with the status change.

SDL — new `apps/api/schema/order.schema.graphql`:

- `type Order` (id, event, partner, displayNumber, displayCode, status,
  approvalMode, deadlineAt, maxAttendees, allowEditsAfterSubmit,
  autoLockAfterApproval, portalTemplate, emailTemplate, portalActive,
  portalLastOpenedAt, contacts, guestlistAccess, itemAllocations,
  allocationSummary, pendingAttendees, pendingItemRequests, createdAt, updatedAt).
  `displayCode` is resolver-derived (`ORD-` + displayNumber). The raw token and
  `token_hash` are **never** exposed (the raw token appears once, in the invite
  email; rotation may surface it once in the dashboard — see Token Handling).
  `changesRequestedMessage` is visible to internal users and to `0033`'s narrow
  portal view; `deleted_at` is not exposed; `status` is.
- `type OrderContact`, `type OrderGuestlistAccess`, `type OrderItemAllocation`
  (with `requested`/`approved`/`pending`/`remaining` counters),
  `type OrderAllocationSummary`. `enum OrderStatus`, `enum OrderApprovalMode`.
- Inputs: `CreateOrderInput`, `UpdateOrderInput`, `OrderItemAllocationInput`,
  `SendOrderInput` (contact ids), review inputs. Most mutations **return the
  entity directly**; errors thrown as `ApiError`. Exception:
  `rotateOrderPortalToken` returns an explicit one-time payload such as
  `{ order, portalUrl }` so the raw URL is never exposed on persistent `Order`
  types. Add `orders`/`order` to `Query` and the mutations to `Mutation`. Run
  `pnpm codegen`.

Authorization sequence (every resolver, mirroring `create-guestlist.ts`):
`requireAuth` → resolve order/event → ownership chain (order → event → workspace;
partner same workspace; contacts belong to partner; allowed guestlists/items/
event-dates/templates same event) → `requireEventPermission(ctx, { workspaceId,
eventId, requiredKey })` → `assertEventEditable` → `parseInput` → for
create/send: `canSubmitOrder` plan check (`assertPlanLimitAllowed`) → mutate +
`recordActivity` in the same transaction.

## Permissions

New event-scoped keys (added to
`apps/api/src/core/permissions/permissions.constants.ts` under a new `orders`
category, and to `OPERATIONAL_EVENT_PERMISSION_KEYS`), verbatim from
`docs/domains/orders.md` §"Permissions":

- `order.view`, `order.create`, `order.update`, `order.send`, `order.lock`,
  `order.reopen`, `order.close`, `order.approve`, `order.decline`,
  `order.request_changes`
- `order.portal.view`, `order.portal.manage`, `order.portal.rotate_token`,
  `order.portal.revoke`
- `order.activity.view`

Item-request review reuses the item assignment keys `item.approve`,
`item.decline`, `item.revoke` (`docs/domains/items.md` §"Item Assignment
Permissions"; added to the catalog here as event-scoped keys if not already
present from `0029`'s `item.assign`). Attendee review reuses `0029`'s
`attendee.approve` / `attendee.decline`. `order.files.*` are future (no MVP file
uploads).

Seeded role assignment (in `roles.constants.ts`):

- Workspace Owner / Admin: all order keys through the catalog.
- Event Manager: all order keys + `item.approve`/`item.decline`/`item.revoke`.
- Event Guestlist Manager: `order.view`, `order.activity.view`, and (confirm)
  review keys for attendees/items; no send/approve/close — confirm in review.
- Event Viewer: `order.view`, `order.activity.view`.
- Event Check-in Staff: `order.view` only.

## Activity Log

New canonical activity types (added to `apps/api/src/core/activity/types.ts`;
strings from `docs/domains/activity.md` §"Order Activity", reserved "for future
order/order-portal specs" — **0032 activates the internal ones**):

- `order.created`, `order.updated`, `order.invite_sent`,
  `order.portal_token_rotated`, `order.portal_revoked`, `order.approved`,
  `order.declined`, `order.changes_requested`, `order.locked`, `order.reopened`,
  `order.portal_reopened`, `order.closed`, `order.deadline_changed`,
  `order.approval_mode_changed`, `order.attendee_allocation_changed`,
  `order.item_allocation_changed`
- Item-request review: `assigned_item.approved`, `assigned_item.declined`,
  `assigned_item.revoked`

`order.portal_opened`, `order.submitted`, `attendee.submitted`, and
`assigned_item.requested` are **portal-actor** events owned by `0033` (added to
`activityTypeValues` there). Each string is added to the registry exactly once;
`0032` and `0033` coordinate ownership per this split.

Recorded via `core/activity/record.ts` inside the mutation transaction, with
wrappers in `apps/api/src/modules/orders/activity.ts`. Target type `order` (target
id = order id). Metadata uses `{ field: { from, to } }` deltas (status,
approval_mode, deadline, allocations as `{ added, removed, changed }` of ids/limits).
**The raw portal token and `token_hash` must never appear in metadata** (the
`core/activity/metadata.ts` denylist rejects `/token/i`, `/hash/i`); record token
rotation/revoke as bare events with no token value.

## File Handling, If Relevant

- None. Order file uploads are not part of MVP (`docs/domains/orders.md`); no
  `order_attachment` kind is added.

## Token/Code Handling, If Relevant

- **Order portal token** (`order_portal_tokens.token_hash`). Raw token = exactly
  24 base64url chars (`randomBytes(18).toString("base64url")`); stored value is the
  `HMAC-SHA256(raw, TOKEN_SECRET).digest("base64url").slice(0, 24)` hash in a
  `varchar(24)` column — mirroring
  `apps/api/src/modules/workspaces/invitations/token.ts`. Tokens also have a
  non-null `expires_at`; `send-order` and rotation set it to the earlier of the
  order `deadline_at` (when present) and `now + ORDER_PORTAL_TOKEN_TTL_DAYS`.
  When no order deadline exists, `expires_at = now + ORDER_PORTAL_TOKEN_TTL_DAYS`;
  missing/invalid TTL config fails fast at boot. The raw token is shown **once**:
  embedded in the invite-email portal URL on `send-order`. **Rotation**
  (`rotate-order-portal-token`) generates a new raw token + hash, replaces
  `token_hash` and `expires_at` (invalidating prior links), and records
  `order.portal_token_rotated`; the new raw value may be surfaced **once** only
  through the explicit rotate mutation payload for the operator to re-send (never
  persisted, never logged, never projected on `Order`).
  The rotate operation and dashboard document must use a non-cacheable request
  policy (`network-only`/no normalized cache write, including no graphcache
  persistence if enabled) and never write the returned `portalUrl` to
  local/session storage.
  **Revoke** (`revoke-order-portal-token`) sets `revoked_at` and records
  `order.portal_revoked`. Token verification (hash + lookup) for the public portal
  is implemented in `0033`.

## Validation Rules

- `partner_id`: must be an active, non-deleted partner in the **same workspace**.
- Selected contacts (`SendOrderInput`): each must belong to the order's partner
  and have a non-null email; snapshots `recipient_name`/`recipient_email`
  captured at send time.
- Allowed guestlists: each must be a non-deleted guestlist in the **same event**;
  duplicates rejected.
- Item allocations: `item_id` (and optional `event_date_id`) must be in the same
  event; `limit` is a non-negative integer; duplicate `(item, event_date)`
  rejected; per-allocation `approval_mode` optional.
- `max_attendees`: nullable positive integer (null = no order-level cap; allocation
  still applies per item).
- `deadline_at`: optional; when set, must be in the future before `send-order`,
  token rotation, or any reopen that makes the portal active. Backdated deadlines
  are not accepted for active portal operations because token expiry may derive
  from the deadline; operators must clear or extend the deadline before sending or
  reopening.
- `portal_template_id` / `email_template_id`: optional; when set, must reference a
  same-event template of the matching type (`order_page` / `order_email`
  respectively) — enforces `0031` type-compatibility and extends `0031`'s
  type-immutability reference check to orders.
- **Allocation enforcement (server-side):** approving an attendee/item request must
  not exceed `max_attendees` / the item allocation `limit`; over-allocation is
  blocked with a product-facing error (`docs/domains/orders.md`: "Requests above
  allocation are blocked").
- Send requires a non-empty contact selection and a valid `draft` order.
- `UpdateOrderInput` is patch-style; lifecycle fields are not editable via
  `updateOrder` (use the lifecycle mutations).
- Plan limit: `create-order` (or send — see Open Questions) calls `canSubmitOrder`
  and rejects with `PLAN_LIMIT_EXCEEDED` past `partner_orders_per_event`.

## State Transitions

Internal order lifecycle (per `docs/domains/orders.md` §"Order Lifecycle"):

- `draft → sent` (`send-order`: token activated, contacts snapshotted, invite
  email enqueued, `portal_active = true`).
- `sent → submitted` / `sent → pending_review` — **triggered by the portal submit
  (`0033`)**; defined here, not invoked here.
- `submitted | pending_review → changes_requested` (`request-order-changes`,
  stores latest message) → reopen portal if `allow_edits_after_submit`.
- `submitted | pending_review → approved` (`approve-order`; sets `approved_at`;
  optional `auto_lock_after_approval` → `locked`). **No cascade** — pending
  attendees/items remain pending until explicitly approved.
- `submitted | pending_review → declined` (`decline-order`; sets `declined_at`;
  pending children preserved, not cascade-declined).
- `approved → locked` (`lock-order`) / `locked → sent|approved` reopen
  (`reopen-order`: `portal_active = true`; order must not be `closed`).
  Reopening the portal records `order.portal_reopened` when the action changes
  portal availability.
- any non-closed → `closed` (`close-order`: `portal_active = false`; internal users
  still see it; closing deletes nothing).
- Lifecycle mutations are idempotent where the target state is already set
  (return the row, no duplicate activity). Illegal transitions reject with
  `INVALID_INPUT`.

Child review transitions (no cascade from order approval):

- Attendee: `pending → approved`/`declined` via review actions (reuse `0029`).
- Item request (`assigned_items`): `pending → approved` / `pending → declined`;
  `approved → revoked` (revoke before issuing). Approval enforces allocation.
  The partner request itself is represented by `assigned_item.requested` activity
  from `0033`, not by a stored `requested` status.
- Reactivation: `declined → approved` and `revoked → approved` are legal —
  raising an approved quantity restores previously declined/revoked unit rows
  (oldest first) before creating new ones, preserving row identity for future
  per-unit credentials (see `docs/domains/items.md` §"Declined Item").

Mutations under an archived event are rejected by `assertEventEditable`.

## UI Notes

- Replace the placeholder at
  `apps/dashboard/src/routes/_app/$workspaceSlug/events/$eventSlug/orders/index.tsx`
  with an event-scoped order list + detail/review surface under the `0024` shell.
  Add Orders back to the event sidebar navigation, gated by `order.view`; `0024`
  retained the placeholder but intentionally left it out of the nav until this
  spec.
- Order list as **DataTable + detail** (members pattern,
  `apps/dashboard/src/modules/workspaces/members/components/members-list-view.tsx`)
  keyed by order lifecycle status (use a domain order `StatusBadge`; do not use
  attendee-only `StatusCircle`); rows show
  `ORD-N`, partner, status, deadline, allocation summary. A content-heavy detail
  is better as a full detail route `orders/{-$orderId}/{-$tab}.tsx` with tabs:
  **Overview**, **Attendees** (review queue), **Items** (allocation + item-request
  review), **Activity**.
- Order create/configure: partner + contact selection (consume `0030` read hooks),
  allowed-guestlists multi-select, item allocations with counters (mirror the
  guestlists usage-pill/progress affordance, `UsagePill` in `guestlists-view.tsx`),
  deadline, approval mode, template selectors. Selection via dialogs/drawers
  (`add-event-member-dialog.tsx` pattern).
- Send: confirmation showing recipients; on success the invite email is queued.
  **Token rotation**: a confirmation dialog ("irreversible: the old link stops
  working") that surfaces the new raw link **once** to copy; revoke is a
  destructive confirm.
- Review queues: per-attendee and per-item-request approve/decline buttons,
  approve order, request changes (with a message field), each permission-gated.
  **Critical:** no "approve all / approve order also approves everyone" shortcut —
  order approval and child approval are separate explicit actions (reflecting the
  no-cascade rule).
- The external partner portal is **not** built here — only the operator-facing
  token affordance. Permission-aware affordances; access-limited state (not empty)
  without `order.view`; archived event ⇒ read-only. Mutations via module `api/`
  hooks; documents under `apps/dashboard/src/graphql/`; i18n keys + design tokens
  only.
- Mobile/accessibility: list/detail navigation uses the event shell responsive
  pattern; dialogs/drawers trap and restore focus; destructive token revoke/rotate
  confirmations are keyboard reachable; review buttons expose disabled reasons;
  tab current state is announced.

## Test Plan

- Backend unit (`*.test.ts`): `ORD-` display-code formatter; portal-token
  generate/hash/format (24 base64url; matches the invitation token shape);
  allocation-counter math (requested/approved/pending/remaining); lifecycle
  transition guard table.
- Backend integration (`*.integration.test.ts`):
  - Order create with allocations + guestlist access + contacts; `display_number`
    unique per event under concurrency; partner-same-workspace, contacts-belong-to-
    partner, selected contacts require email, allowed-guestlists/items/templates
    same-event enforcement; nullable `event_date_id` allocation uniqueness blocks
    duplicate whole-event rows.
  - `send-order`: token hash stored (raw never persisted), non-null future
    `expires_at` set, `portal_active = true`, contacts snapshotted, invite email
    enqueued **inside the transaction** (outbox row committed atomically),
    `order.invite_sent` recorded.
  - Token rotation replaces the hash + `expires_at` and invalidates the old hash;
    revoke sets `revoked_at`; expiry is non-null and expired tokens fail closed in
    `0033`; one-token-row-per-order invariant holds; both record the right
    activity with **no token value in metadata**.
  - Lifecycle transitions + idempotency + illegal-transition rejection;
    request-changes stores the latest partner-visible message;
    **approving an order does not change any pending attendee/item status**
    (no-cascade assertion); declining preserves pending children.
  - Review: approve/decline pending attendee (reuses `0029`); approve/decline/
    revoke item request; **allocation enforcement** — approving beyond
    `max_attendees`/item `limit` is blocked.
  - Plan limit: `canSubmitOrder` blocks past `partner_orders_per_event` with
    `PLAN_LIMIT_EXCEEDED`; under limit succeeds.
  - Permission enforcement per mutation; ownership chains; archived-event
    rejection; workspace isolation.
- Dashboard logic-only (`*.test.ts`): allocation-counter helper; lifecycle-action
  availability helper; order-filter reducer. No JSX/render tests.
- Manual: create + configure an order; send (verify queued invite + one-time token
  display); rotate/revoke token; run the review queues; confirm order approval does
  not auto-approve children; allocation blocks over-approval; plan-limit prompt at
  cap; access-denied and archived-event read-only states.

## Open Questions

- **Plan-limit gating point.** Wire `canSubmitOrder` at order **create** or at
  **send**? `partner_orders_per_event` semantics ("orders per event") suggest
  counting created (non-deleted) orders; confirm whether drafts count toward the
  cap.
- **Portal token TTL.** Confirm the default `ORDER_PORTAL_TOKEN_TTL_DAYS` value.
  The spec requires a non-null `expires_at` and fail-closed verification even if
  the order deadline behavior remains configurable.
- **Guestlist Manager review scope.** Confirm which review keys the seeded
  Guestlist Manager event role receives.
- **One-time token re-display on rotate.** Confirm surfacing the rotated raw token
  once in the dashboard mutation response is acceptable (it is never persisted/
  logged) versus only re-sending via email.

## Rollout/Migration Notes

- New tables + enums via `pnpm db:generate`; additive, no backfill. Add the
  `attendees.order_id` and `assigned_items.order_id` nullable columns plus FK
  constraints (deferred by `0029`). Re-export schema/enums from their `index.ts`
  before generating.
- Add `ORDER_PORTAL_TOKEN_TTL_DAYS` config validation; missing/invalid values fail
  fast before any order invite can be sent.
- New permission keys: extend the catalog (`orders` category) +
  `OPERATIONAL_EVENT_PERMISSION_KEYS`; assign to seeded roles; add to the dashboard
  role-permission editor allowlist.
- New activity types: extend `activityTypeValues` (internal order events +
  `assigned_item.approved/declined/revoked`); verify the metadata denylist still
  passes; coordinate with `0033` so portal-actor strings are added once.
- Register the `order_invite` template in `@runsheet/email`
  (`containsTokenUrl: true`); the API remains a producer-only enqueuer.
- Replace the `canSubmitOrder` stub
  (`apps/api/src/modules/billing/entitlements/can-submit-order.ts`) with
  repo-backed counting.
- Run `pnpm codegen`, `pnpm typecheck`, `pnpm test` + `pnpm test:integration`
  (needs `TEST_DATABASE_URL`), and `pnpm verify` before shipping.
- Depends on `0026` (guestlists), `0027` (items), `0029` (attendees +
  `assigned_items`), `0030` (partners), `0031`
  (templates), and `0010` (email outbox). `0033` (External Order Portal) consumes
  the order model + token table and adds the `sent → submitted` submit flow and
  partner-actor activity.
