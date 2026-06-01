# 0033 — External Order Portal

## Status

draft

Canonical status vocabulary per `docs/ai/SPEC_TEMPLATE.md`. An `## Approval Record`
block is added on approval, matching `0026`/`0027`.

## Context

The order portal is the external, partner-facing interface that lets a partner
contact manage their order's attendees and item requests through a secure link,
**without an Runsheet account** (`docs/product/vision.md` §"Order Portal";
`docs/domains/orders.md` §"Order Portal"). `0032` builds the internal order model
and the portal token table (`order_portal_tokens`), the allowed guestlists, the
item allocations, and the internal review queues — but renders no portal. This
spec adds the public token-authenticated portal that consumes that model and
feeds the `0032` review queues.

Agent research confirms there is **no public, token-authenticated route surface
today**: every `apps/dashboard` route is under `_app` (hard auth gate) or `_auth`
(still bootstraps app state), and `apps/web` is static prerendered marketing with
no GraphQL client. This spec therefore introduces a **new unauthenticated portal
surface** plus a public, token-scoped API path. Backend authorization is by the
order portal token only and must **never** grant workspace or event access.

This spec completes the MVP partner-submission loop. It is the last of the
operational-core specs (`0029`–`0033`); Briefing Pages, Check-in, and Reports
remain future specs.

## Goals

- A public, token-authenticated portal that resolves an order by its portal
  token, scoped to exactly that one order, with no workspace/event/user identity.
- Show the partner the order details, deadline, allowed guestlists, the
  portal-editable custom fields, the item allocations, and the current approval
  state / requested changes.
- Let the partner add / edit / remove attendees (within order rules) and request
  items within allocation, then submit (and resubmit when allowed).
- Enforce allocation and validation **server-side**; apply the order's approval
  mode on submit (auto-approve vs. mark pending).
- Record portal activity with a partner-contact actor at **order-level**
  attribution.
- Abuse/rate-limit protection and enumeration-safe token handling on the public
  endpoint.

## Non-Goals / Out of Scope

- **Partner accounts / login.** Portal users are partner contacts, not workspace
  members; the token is the only credential. No registration, no session, no
  membership (`docs/domains/partners.md` §"Partner Access";
  `docs/domains/users-roles-and-permissions.md` §"Portal Boundary").
- **File uploads / attachments.** No portal upload in MVP
  (`docs/domains/orders.md`; `docs/domains/files.md`).
- **Per-contact attribution.** The order has **one shared token**; the portal
  cannot identify which contact acted. Per-contact attribution
  (`actor_partner_contact_id`) is explicitly not MVP (`docs/domains/orders.md`
  §"Order Portal Token Record"; `docs/domains/activity.md` §"Actor Type Field").
  See Decisions Applied + Risks.
- **Briefing pages** — future Briefing Pages spec.
- **Internal workspace access of any kind** — the token never reaches the
  dashboard, internal activity feeds, reports, or any data outside the one order.
- **Order configuration / internal review / lifecycle actions** — `0032`. The
  portal triggers `sent → submitted` and creates request rows; internal approval
  remains in the dashboard.
- **New product RBAC permission keys** — portal authorization is the token, not a
  workspace/event role.

## Product Docs Consulted

- `docs/product/mvp.md` (§"Order Portal", §"Approvals", §"MVP Product Flows" Flow
  3 Partner Portal Submission)
- `docs/product/core-flows.md` (Flow 3)
- `docs/product/vision.md` (§"Order Portal", §"Controlled partner self-service",
  §"Permission safety")

## Domain Docs Consulted

- `docs/domains/orders.md` (portal opening/editing/submission behaviors, token
  lifecycle, approval-mode application, allocation enforcement, portal boundary)
- `docs/domains/attendees.md` (portal-submitted attendees: `source = order_portal`,
  default `pending` unless auto-approval; required-field validation on portal
  submission)
- `docs/domains/items.md` (assigned-item request invariants; partner requests are
  stored as `pending` assigned items and recorded with `assigned_item.requested`
  activity)
- `docs/domains/custom-fields.md` (`portal_editable` fields)
- `docs/domains/templates.md` (`order_portal` template — presentation only)
- `docs/domains/activity.md` (portal/partner-contact actor, portal activity
  strings, portal boundary)
- `docs/dev/auth.md`, `docs/ai/CONVENTIONS.md` (token hashing, CSRF/origin model,
  public-route patterns)

## Decisions Applied

- **Token-only authorization, order-scoped, never workspace/event access.** The
  portal authenticates solely via the order portal token. The backend resolves it
  by **hashing the presented raw token and looking up `order_portal_tokens.token_hash`**
  (mirroring the public `invitation-by-token` query,
  `apps/api/src/modules/invitations/queries/invitation-by-token.ts`), then builds a
  local **portal auth scope** carrying only `{ orderId, eventId, workspaceId }` and
  **no** `user`/`session`/membership. This is not a third exported app/request
  context type; it is a narrow value used only inside the portal module. Every
  portal handler operates strictly within that one order. The raw token and the
  hash are never echoed
  (`docs/domains/orders.md` §"Portal Boundary"; `docs/domains/users-roles-and-permissions.md`).
- **Token shape reuses the established helper.** Raw = 24 base64url chars; stored
  hash = `HMAC-SHA256(raw, TOKEN_SECRET).slice(0,24)` — the same helper `0032`
  creates (modeled on `apps/api/src/modules/workspaces/invitations/token.ts`).
  Verification also checks `portal_active = true`, `revoked_at IS NULL`,
  `expires_at > now`, order not `closed`, and (per config) the deadline. Updates
  `last_used_at` / `portal_last_opened_at`.
- **Enumeration-safe.** Invalid format, unknown hash, revoked/closed/inactive
  tokens all return a single generic "portal unavailable / not found" result with
  no distinction (no enumeration signal), like `invitation-by-token`.
- **Partner-contact actor, order-level attribution (conflict resolution).** The
  locked scope says "portal activity with partner-contact actor," but the
  TypeScript activity actor values are `["user","system"]` only
  (`packages/database/src/enums/activity.ts`) and `activity_log.actor_type` is
  currently a text column, not a DB enum. There is **no `actor_partner_contact_id`
  column** on `activity_log`, and `docs/domains/activity.md` +
  `docs/domains/orders.md` state per-contact attribution is **not** MVP (the token
  is shared). Resolution: this spec **adds `partner_contact` to the TS/API actor
  value set** so portal-originated activity is attributable to a partner (vs.
  user/system), recorded with an `actor_label` at **order/partner level** (e.g.
  the partner name), and **does not add `actor_partner_contact_id`**. It does not
  migrate `activity_log.actor_type` to a DB enum unless a later architecture
  decision explicitly chooses that broader change. (See Risks + Open Questions.)
- **Portal submissions create `order_portal`-sourced attendees.** Attendees added
  via the portal use `source = order_portal` (the enum value `0029` defined) and
  set `order_id` (the FK `0032` added). Default status is `pending` unless the
  order's `approval_mode` (or the item allocation's override) is `auto_approval`
  (`docs/domains/attendees.md` §"Attendee Lifecycle"; `docs/domains/orders.md`
  §"Applying Approval Mode").
- **Server-side allocation enforcement; requests above allocation blocked.** The
  portal must prevent submissions exceeding `max_attendees` or an item allocation
  `limit`; auto-approval never bypasses allocation (`docs/domains/orders.md`
  §"Order Invariants"/"Applying Approval Mode"). Enforcement is concurrency-safe
  (per-order advisory lock during submit, mirroring the guestlist lock pattern).
- **Portal is outside the dashboard CSRF cookie model.** The dashboard
  double-submit `rs_csrf` cookie (`apps/api/src/app/security/csrf.ts`) presumes a
  cookie session; the portal has none. Portal unsafe-method calls are protected by
  **the portal token + a dedicated portal-origin allowlist + exact portal path
  matching + dedicated portal rate-limit buckets**. Do **not** add the portal
  origin to `DASHBOARD_ORIGIN` or otherwise broaden credentialed
  dashboard/session CORS. Portal token endpoints must not rely on dashboard
  cookies; if they need CORS, it is a separate non-cookie/token surface with no
  wildcard origins.
- **Token leakage controls are required.** If the landing URL contains the raw
  token, prefer a URL fragment or header-only exchange so the token is never sent
  in the HTTP request path. A path-token landing route is allowed only as a
  dedicated server route that sets `Referrer-Policy: no-referrer` and
  `Cache-Control: no-store` before any subresource load, emits no credentialed
  dashboard app shell, and immediately scrubs/hand-offs the token. The frontend
  must keep the token in memory only and scrub visible token material with
  `history.replaceState` before API calls. API/observability redaction must cover
  `x-portal-token`, `authorization`-style portal headers, `referer` / `referrer`,
  sanitized URL path segments, and portal token hashes before the endpoint ships.
- **No new product RBAC keys.** Portal capability is bounded by the order config
  (`allow_edits_after_submit`, allowed guestlists, `portal_editable` fields, item
  allocations), not by permission keys.

## Data Model Changes

- **No new tables.** The portal reads/writes existing `0032`/`0029` tables:
  `orders`, `order_portal_tokens`, `order_guestlist_access`,
  `order_item_allocations`, `attendees`, `attendee_custom_field_values`,
  `assigned_items`, plus `guestlists`/`custom_fields`/`items` (read).
- **Extend the activity actor value set** (`packages/database/src/enums/activity.ts`)
  to add `partner_contact` for TypeScript/API validation. The current
  `activity_log.actor_type` column is text, so this is not a DB enum migration
  unless a separate architecture decision deliberately converts that column. **No
  `actor_partner_contact_id` column is added** (per-contact attribution deferred).
- Reuses existing columns: `attendees.source = order_portal` + `attendees.order_id`
  (FK from `0032`); `assigned_items.status = pending` + `assigned_items.order_id`
  (FK from `0032`); `orders.portal_last_opened_at` / `submitted_at` (set here);
  `order_portal_tokens.last_used_at`.
- No new repositories; portal resolvers reuse `0029`/`0032` repositories
  (attendees, assigned-items, orders, order-portal-tokens, allocations) plus the
  token-hash lookup helper.

`@runsheet/validation`: add portal input Zod schemas (portal attendee
add/edit/remove, item request, submit) reusing the `0026` custom-field value
validators and the allocation rules — these run in the portal handler path with
the portal auth scope, not the dashboard auth path.

## API or Handler Changes

New public, token-authenticated portal surface. Two parts:

1. **Portal authentication branch.** A portal-token resolver/handler builds a
   local portal auth scope from the presented raw token (`x-portal-token` for API
   calls; optional landing bootstrap via URL fragment/header exchange, or a
   dedicated no-subresource path-token landing route only if the surface decision
   chooses that), via format-check → hash → lookup → liveness checks. This scope
   carries only `{ orderId, eventId, workspaceId }`, is not exported as
   `AppContext`/`GraphQLContext`, and is distinct from the authenticated
   `ctx.user`/`ctx.session` path; `requireAuth` is never satisfied by a portal
   token.
2. **Portal operations** under a new module
   `apps/api/src/modules/order-portal/` (resolvers + a public REST landing route
   if needed), namespaced `portal*` and each guarded by a module-local
   `requirePortalScope` helper (token-derived and order-scoped):
   - Query: `portalOrder` — returns a **narrow** portal view (order details,
     deadline, status, allowed guestlists, `portal_editable` custom-field
     definitions, item allocations with remaining counters, the partner's own
     attendees + item requests, and any `changes_requested` message). It must
     **not** expose internal notes, internal activity, other orders, or any
     workspace/event data beyond the order's allowed scope.
   - Mutations: `portalAddAttendee`, `portalUpdateAttendee`, `portalRemoveAttendee`,
     `portalRequestItem`, `portalRemoveItemRequest`, `portalSubmitOrder`,
     `portalResubmitOrder`.
   - All writes wrap in the same transaction pattern as the chosen transport
     (`ctx.db.transaction(...)` for GraphQL or `appContext.db.transaction(...)`
     for REST) with a per-order advisory lock during submit so allocation checks
     are concurrency-safe; portal-originated activity is recorded with the
     `partner_contact` actor (order-level label).

The portal API path reuses the `0032` order/allocation model and `0029` attendee/
assigned-item repositories; it adds no new tables. Whether the portal transport is
a token-scoped subset of the GraphQL schema or dedicated REST routes (model:
`apps/api/src/modules/email/routes/unsubscribe.ts`) is a transport decision (see
Open Questions); either way the public endpoint gets concrete portal-specific
rate-limit buckets: per-IP requests (`ORDER_PORTAL_IP_RATE_LIMIT_PER_MINUTE`,
default 60/min), per resolved token-hash/order requests
(`ORDER_PORTAL_TOKEN_RATE_LIMIT_PER_MINUTE`, default 30/min), and invalid-token
attempts per IP (`ORDER_PORTAL_INVALID_TOKEN_ATTEMPTS_PER_IP_PER_HOUR`, default
60/hour). Limit responses are enumeration-safe (`RATE_LIMITED` only), and invalid
token attempts are counted before lookup success can be inferred. The endpoint
also gets a separate portal-origin allowlist, exact path matching,
token/referrer/path redaction, and module-level mounting. If a central hook must
know the route, add only a documented exact/prefix carve-out; do not broaden
dashboard session CORS.

SDL (if GraphQL transport): a portal-scoped `PortalOrder`/`PortalAttendee`/
`PortalItemAllocation` view set plus the `portal*` mutations, all returning portal
view types (never the internal `Order`/`Attendee` types, to avoid leaking internal
fields). Run `pnpm codegen` after SDL changes.

Authorization sequence (every portal handler): resolve + validate the portal
token → build the local portal auth scope (order-scoped, no user) → load the order
and assert it is portal-eligible (`portal_active`, not `closed`, token not
revoked, deadline per config) → apply the order's allowed-guestlists /
`portal_editable` fields / allocation rules → mutate + record portal activity
(partner-contact actor) in the same transaction. There is **no**
`requireEventPermission`/`requireWorkspacePermission` call — the token is the sole
authorization.

## Permissions

- **No new workspace/event RBAC keys.** Authorization is the portal token; the
  portal grants no role and no workspace/event membership
  (`docs/domains/users-roles-and-permissions.md` §"Portal Boundary").
- Capability boundaries come from the order configuration set in `0032`:
  `allow_edits_after_submit`, allowed guestlists (`order_guestlist_access`),
  `portal_editable` custom fields (`0026`), and item allocations
  (`order_item_allocations`). Internal review of what the portal submits stays in
  `0032` (`order.approve`, `attendee.approve`, `item.approve`, etc.).

## Activity Log

Portal-originated activity uses the new `partner_contact` actor type
(order-level `actor_label`, no per-contact id). New canonical strings added to
`apps/api/src/core/activity/types.ts` (from `docs/domains/activity.md`
§"Order Activity", reserved for "the order-portal spec" — **0033 activates the
portal ones**):

- `order.portal_opened` (portal loaded; also updates `portal_last_opened_at`)
- `order.submitted` (partner submits / resubmits → `sent|changes_requested →
  submitted|pending_review`)
- `attendee.submitted` (portal adds an attendee)
- `assigned_item.requested` (portal requests an item)

Reused (already added by `0029`/`0032`, recorded here with the partner-contact
actor): `attendee.updated` (portal edits an attendee), `assigned_item.removed`
(partner removes their own item request). Each activity string is added to the
registry **exactly once** (the portal-only strings here; the reused ones in their
owning spec).

Recorded via `core/activity/record.ts` inside the portal transaction. Target type
`order`/`attendee` as appropriate. **The raw portal token, `token_hash`, and any
URLs must never appear in metadata** (the `core/activity/metadata.ts` denylist
rejects `/token/i`, `/hash/i`, `/url$/i`); portal users must never reach internal
activity feeds. `last_used_at` may update on every successful token resolution,
but `order.portal_opened` activity is debounced: record it only when
`portal_last_opened_at` is null or outside the chosen portal-open window, so
polling/refetches do not spam the audit feed.

## File Handling, If Relevant

- None. No portal uploads in MVP. Downloadable assigned-item files are a future
  Check-in/Briefing concern.

## Token/Code Handling, If Relevant

- **Order portal token verification (consume `0032`'s table).** The presented raw
  token (24 base64url chars; format guard `/^[A-Za-z0-9_-]{24}$/`) is hashed
  (`HMAC-SHA256(raw, TOKEN_SECRET).slice(0,24)`) and looked up against
  `order_portal_tokens.token_hash`. Liveness checks: `revoked_at IS NULL`,
  `expires_at > now`, `orders.portal_active = true`, order not `closed`, deadline
  per config. On success, update `last_used_at` / `portal_last_opened_at`. The raw
  token and hash are **never** returned or logged; failures are enumeration-safe
  (generic not-found). Token creation/rotation/revoke/expiry is owned by `0032`;
  this spec only verifies.

## Validation Rules

- Token: must validate format + resolve to a live, non-revoked token for a
  non-expired, non-closed `portal_active` order; otherwise generic not-found.
- Attendee add/edit: `guestlist_id` must be one of the order's allowed guestlists;
  `name` required; only `portal_editable` custom fields are accepted, validated
  against their definitions (required portal-editable fields must be filled on
  submit; reuse the `0026` per-type validators). Because `0026` intentionally did
  not expose portal-editable controls in the dashboard, implementation must not
  default to all custom fields; only fields already configured as portal-editable
  through an explicit/API-set path appear until the Open Question is resolved.
  Internal-only fields and internal notes are never accepted or shown.
- Attendee remove / item-request remove: allowed only on the partner's own
  not-yet-issued, not-yet-approved rows, and only while editing is permitted
  (`allow_edits_after_submit` for post-submit edits).
- Item request: `item_id` must be allocated to the order; the request must not push
  the requested+approved count over the allocation `limit`; over-allocation is
  blocked (no `allow_requests_above_allocation` in MVP).
- Submit/resubmit: attendee count must not exceed `max_attendees`; all required
  portal-editable fields valid; resubmit allowed only when status is
  `changes_requested` (or per `allow_edits_after_submit`). On submit, apply the
  approval mode (below). All enforcement is server-side under a per-order advisory
  lock for concurrency safety; client checks are convenience only.

## State Transitions

- `sent → submitted` (or `→ pending_review` when manual review yields pending
  children) on `portalSubmitOrder`; sets `submitted_at`. Per
  `docs/domains/orders.md` §"Applying Approval Mode": `auto_approval` →
  valid attendees/items become `approved` (invalid / over-allocation are
  **blocked**, never silently approved); `manual_review` → attendees/items become
  `pending` for internal review. A per-item allocation `approval_mode`
  override takes precedence over the order-level mode.
- `changes_requested → submitted` on `portalResubmitOrder` (when
  `allow_edits_after_submit` / reopened by `0032`).
- Portal attendees: created `pending` (or `approved` under auto-approval);
  internal approve/decline remains a `0032` dashboard action (the portal never
  approves). Portal item requests: created `pending` (or `approved` under
  auto-approval within allocation); `assigned_item.requested` remains activity
  wording, not a stored status.
- The portal cannot perform internal lifecycle transitions (approve/decline order,
  lock, close, reopen, rotate/revoke token) — those are `0032`. Closed or
  inactive-portal orders reject all portal writes.

## UI Notes

- **New public surface (structural decision — flagged).** No existing surface
  fits: `apps/dashboard` routes are auth-gated (`_app`) or bootstrap app state
  (`_auth`), and `apps/web` is static prerendered marketing with no GraphQL
  client. Recommendation: a **new unauthenticated portal area** with its own urql
  client wired for **token auth** (token from URL fragment/header exchange, or
  from a dedicated no-subresource landing route if that option is chosen) — either
  a new route group with a dedicated client or a small standalone app. Do not mount
  the portal through the existing credentialed dashboard urql client. It must reuse
  `@runsheet/ui` primitives only (the shared, router/urql/i18n-free layer per
  `packages/ui/CLAUDE.md`); copy is passed as props. (See Open Questions for the
  surface choice.)
- Token handling in the browser: the raw token may appear in the initial landing
  URL only long enough to verify/scrub it. Prefer fragment/header token handling;
  if a path-token landing route is chosen, it must be a dedicated no-subresource
  route that sets `Referrer-Policy: no-referrer` and `Cache-Control: no-store`
  before the browser can load JS/CSS/image assets that might carry a token-bearing
  referrer. Use `history.replaceState` before loading partner/order detail data,
  keep it in memory only, never persist it to local/session storage, and ensure
  portal pages/responses use `Referrer-Policy: no-referrer` and
  `Cache-Control: no-store`.
- Mobile-first (320–414px): partner contacts are external and often on phones.
- Flow: token landing → portal view (order summary, deadline, allowed guestlists,
  allocation counters, current status / `changes_requested` banner via
  `AlertMessage`) → add/edit/remove attendees (forms scoped to allowed guestlists
  + `portal_editable` fields) → request items within allocation (inline remaining
  counts; disable when allocation exhausted) → submit / resubmit.
- States: invalid/expired/revoked/closed token → a generic "portal unavailable"
  screen (enumeration-safe, no detail); loading; allocation-exhausted; validation
  errors; submitted/confirmation; throttled (rate-limited) state.
- Internal notes, internal activity, other orders, and any workspace/event data
  must never render. i18n keys + design-system tokens only.

## Test Plan

- Backend unit (`*.test.ts`): portal-token verification (format/hash/liveness);
  allocation-remaining computation; approval-mode application (auto vs. manual,
  with over-allocation blocked); portal-editable field filtering.
- Backend integration (`*.integration.test.ts`):
  - Token resolution: valid token returns the order-scoped portal view; invalid/
    revoked/closed/inactive tokens return generic not-found (enumeration-safe);
    `last_used_at` / `portal_last_opened_at` updated; raw token/hash never returned.
  - **Isolation/security:** a portal token grants access to **only** that order —
    no other order, no workspace/event data, no internal notes/activity; the
    portal auth scope never satisfies `requireAuth`; portal handlers reject without
    a valid portal scope.
  - Add/edit/remove attendees: only allowed guestlists; only `portal_editable`
    fields; required-field validation on submit; `source = order_portal`,
    `order_id` set; default `pending`.
  - Item requests: `pending` rows within allocation; over-allocation blocked
    (including concurrent submits under the advisory lock); remove own request.
  - Submit/resubmit: `sent → submitted`/`pending_review`; auto-approval approves
    valid within-allocation children and **blocks** over-allocation (never
    silently approves); manual review marks pending; resubmit only when allowed.
  - Activity recorded with the `partner_contact` actor + order-level label, **no
    per-contact id**, and no token/hash/URL in metadata.
  - Rate-limit buckets: per-IP, per resolved token-hash/order, and invalid-token
    attempts per IP; separate portal-origin allowlist; token/referrer/path
    redaction; URL scrub/no-store behavior; and exact origin/path carve-out
    behavior for the public endpoint.
- Portal frontend logic-only (`*.test.ts`): allocation-remaining helper; submit
  enablement reducer. No JSX/render tests.
- Manual (mobile + desktop): open via token; add/edit/remove attendees within
  allowed guestlists/fields; request items to the allocation cap (blocked beyond);
  submit under auto-approval and under manual review; receive changes-requested and
  resubmit; invalid/expired/revoked/closed token screens; throttled state.

## Open Questions

- **Partner-contact actor (conflict).** Scope says "partner-contact actor," but the
  docs/code say per-contact attribution is not MVP with a shared token. This spec
  adds the `partner_contact` TS/API actor **type** with order-level attribution and
  **defers** `actor_partner_contact_id`. Confirm this resolution, or decide to add
  per-contact tokens + `actor_partner_contact_id` (a larger change touching the
  `0032` token model and `activity_log`).
- **Public surface choice.** New route group inside `apps/dashboard` with a
  token-auth urql client, vs. a small standalone public app, vs. extending
  `apps/web`. Recommend a dedicated unauthenticated area with its own
  non-credentialed client and fragment/header token handling; if a path-token
  landing route is chosen, it must be a dedicated no-subresource route, not the
  credentialed dashboard app shell. Needs a product/architecture decision.
- **Transport.** Token-scoped subset of the GraphQL schema (portal view types +
  `portal*` ops) vs. dedicated public REST routes. Either gets the concrete
  per-IP, per-token/order, and invalid-token rate-limit buckets above + a separate
  portal-origin allowlist + token redaction; confirm the preferred transport
  before task planning because it changes API routing, CORS/CSRF, rate limiting,
  and client architecture.
- **Portal-editable field configuration.** The product flow requires partners to
  fill required guestlist fields, but `0026` intentionally did not expose
  `portal_editable` controls in the dashboard. Confirm whether `0032`/`0033`
  adds a configuration UI/API path or whether a backend default marks required
  fields portal-editable. Until decided, do not default all custom fields into the
  portal.
- **Deadline behavior.** Whether a past `deadline_at` blocks portal edits/submit
  outright or only warns (config), and whether reopen (`0032`) extends it.

## Risks

- **Token = full order access.** A leaked portal link grants anyone the order's
  portal scope (this is inherent to the shared-token MVP design). Mitigations:
  enumeration-safe lookups, rate-limiting, revoke/rotate (in `0032`),
  `portal_active`/closed gating, and never exposing internal data. State these in
  the security section of the task plan.
- **Concurrency / allocation races.** Multiple partner contacts share one token and
  may submit simultaneously; allocation enforcement must be transactional
  (per-order advisory lock) to avoid over-allocation. Covered in tests above.
- **Activity attribution gap.** Order-level (non-per-contact) attribution means the
  feed shows "a partner" acted, not which contact — acceptable per the MVP shared-
  token model but a known limitation to revisit with per-contact tokens.
- **CSRF/CORS model mismatch.** The portal cannot use the dashboard CSRF cookie;
  its protection relies on token + a separate portal-origin allowlist +
  portal-specific rate limits. Adding the portal origin to `DASHBOARD_ORIGIN`
  would broaden credentialed dashboard/session CORS and is not allowed.

## Rollout/Migration Notes

- Additive `partner_contact` value in the TypeScript/API activity actor value set
  (`packages/database/src/enums/activity.ts`). No DB migration is required for
  this actor change while `activity_log.actor_type` remains `text`; generate a
  migration only if a separate architecture decision converts it to a DB enum.
- No new RBAC permission keys. New activity strings (`order.portal_opened`,
  `order.submitted`, `attendee.submitted`, `assigned_item.requested`) added to
  `activityTypeValues` once (coordinated with `0032`); verify the metadata denylist
  still passes.
- Mount the public portal endpoint through its module composer with the dedicated
  per-IP, per-token/order, and invalid-token rate-limit buckets; add a separate
  portal-origin allowlist and exact path/prefix carve-out if the portal is served
  from a non-dashboard origin. Do not add the portal origin to `DASHBOARD_ORIGIN`,
  and do not make portal token endpoints credentialed dashboard-cookie CORS
  endpoints.
- Run `pnpm codegen`, `pnpm typecheck`, `pnpm test` + `pnpm test:integration`
  (needs `TEST_DATABASE_URL`), and `pnpm verify` before shipping.
- Depends on `0032` (order model, portal token table, allocations, allowed
  guestlists, internal review), `0029` (attendees, `assigned_items`,
  `source = order_portal`), `0031` (`order_portal` template), `0026`
  (custom fields + `portal_editable`). Completes the MVP partner-submission loop;
  Briefing Pages, Check-in, and Reports remain future specs.
