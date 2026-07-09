# 0033 — External Partner Order Portal

## Status

draft

Canonical status vocabulary per `docs/ai/SPEC_TEMPLATE.md`. An `## Approval Record` block is added on approval. This revision supersedes the previous 0033 draft; together with [`0032`](0032-partner-orders-and-internal-review.md) it carries the partner-order sequencing notes directly (see §Sequencing).

## Context

The order portal is the external, partner-facing surface for one order: a partner contact opens a secure link — **without a Runsheet account** — sees what the organizer asked for, enters crew, requests allocated items and services, submits, and responds to change requests. `0032` owns the order model, allocation rules, lifecycle, review, template contract, and the access key; this spec owns everything a partner touches: key verification, the portal auth scope, the public endpoints, templated rendering, submission behavior, and partner-actor activity.

Verified current state:

- The external runtime exists: `apps/external` (0037) at the external origin, currently serving only the briefing route (`apps/external/src/routes/b.$accessKey.tsx`); the `/o` prefix was reserved for order surfaces and is unimplemented.
- The public-endpoint pattern exists end to end: `POST /external/briefing/resolve` (`apps/api/src/modules/briefing/routes/resolve.ts`) — bearer key in the JSON body only, enumeration-safe single generic failure, three rate-limit buckets via `app.createRateLimit` (`apps/api/src/core/http/rate-limit.ts`), `Cache-Control: no-store` + `Referrer-Policy: no-referrer`, per-path CORS delegation to `externalOrigins` with `credentials: false` (`apps/api/src/app/build-app.ts`, `apps/api/src/app/config/origins.ts`), and CSRF/origin-check exemptions for the exact path (`apps/api/src/app/security/csrf.ts`).
- The credential helper exists: `packages/auth/src/access-key/access-key.ts` (`generateAccessKey`, `isAccessKeyFormat`).
- The typed-node renderer is shared: `@runsheet/template-renderer/react` renders resolved `TemplateDocument` models (0037); the briefing render pipeline (`apps/api/src/modules/briefing/render/`) is the spine this spec's order rendering reuses.
- The activity actor column is `text` with TS values `["user","system"]` (`packages/database/src/schema/activity-log.ts`, `packages/database/src/enums/activity.ts`); the issuing enum already contains `partner_contact` (`enums/assigned-items.ts`). Adding a `partner_contact` activity actor is a TS-level change, no migration.
- There is no portal route, no portal endpoint, no `order.*` anything — all added by `0032` + this spec.

## Sequencing

- The portal was deliberately sequenced after the briefing runtime (`0037`, shipped) so it could **reuse** the external app, the access-key credential pattern, the public-endpoint hardening, and the render spine rather than fork them.
- Order-**page** rendering here reuses the 0037 render pipeline bounded by `order_page` allowlists and the portal's narrow scope. Order-**email** rendering is a separate pipeline and is **not** built here — MVP emails are `0032`'s fixed transactional templates.
- `template_assignments` (0038) provides no per-order/per-partner targets; template selection is `0032`'s direct `orders.portal_template_id`. This spec only consumes the selected template.

## Goals

- Public, key-authenticated portal at `/o/{accessKey}` in `apps/external`, scoped to exactly one order, with no workspace/event/user identity.
- Verify the order access key server-side; build a narrow portal scope; never satisfy internal auth.
- Render the order's selected `order_page` template: display blocks through the shared renderer, the six functional blocks hydrated as interactive portal components; safe system-default fallback when a sent order's template becomes unusable.
- Let partners add/edit/remove attendees (0036 event-date rules included) and request allocated items in **both scopes** — per-person and company/order-level — with server-side allocation enforcement under the per-order advisory lock.
- Incremental saves (partial work is first-class); submit/resubmit as the order-level signal that applies the approval mode (`0032` §State Transitions).
- Show per-row status and current reviewer notes so a 120-guard order with 3 declined rows is fixable without a phone call.
- Honest state pages for valid keys (closed/declined/read-only), enumeration-safe generic for invalid keys and revoked/inactive portals.
- Partner-actor activity at order-level attribution; rate limiting incl. a write budget; leakage controls per the access-key tradeoff.

## Non-Goals / Out of Scope

- **Partner accounts / login / sessions.** The key is the only credential; portal users are not workspace members and never gain memberships (`docs/domains/users-roles-and-permissions.md` §Portal Boundary).
- **Per-contact attribution.** One shared key per order: **we cannot know whether Alice or Bob at the partner acted.** Attribution is partner-level (§Activity). Per-contact keys are future.
- **Internal data of any kind** — other orders, remarks, internal activity, workspace users, billing, unrelated event data (§Portal View Model denylist).
- **Order configuration, review, lifecycle actions** — `0032`. The portal triggers `sent → submitted` only.
- **Free-text special requests.** No **partner-initiated** free-form request field: requestables come from the allocated item catalog only, with specificity in the catalog ("Power drop — 16A"). Organizer/reviewer messaging is unaffected — the portal still *displays* organizer instructions, the change-request message, and row-level reviewer notes. Structured spec/time-window extensions are future.
- **Fulfillment / issuing / downloads.** Approved ≠ delivered; issuing is check-in/`0035` territory and order-scoped rows are not issuable in MVP.
- **File uploads**, portal CSV import (future-soon), multi-language portal, `order_email` template rendering, new RBAC keys (authorization is the key, not roles).

## Personas and Example Workflows

**Security coordinator, on a phone, over three weeks.** Opens the forwarded link (forwarding is expected — the shared key is the model), sees the order header (event, `ORD-7`, deadline, instructions), adds 40 of 120 guards today with Shift/Entrance fields; every row saves immediately; nothing is "approved" by saving. Weeks later, finishes and submits. After review: banner "Changes requested: fix the 3 flagged guards", the overview shows exactly 3 rows marked *Needs changes* with the reviewer's notes; edits return each row to pending; resubmit. Later the portal shows 120 rows: 117 approved, 3 approved-after-fix.

**Food-stand owner.** Sees two item sections: *Per-person items* (vendor badges, parking passes — chosen per staff member) and *Company / event services & logistics* (Power drop — 16A ×2 remaining, Power drop — 32A ×1, Water connection, Forklift unloading slot, Vehicle pass ×2). Sets quantities against the company — no attendee attached, no free-text field. After review, sees the vehicle-pass request declined with a note ("only 1 vehicle allowed on site — reduced") and the rest approved.

**Production supplier, late changes.** Order shows *Approved — read-only*. Two crew changed: they call the organizer, who reopens (order back to editable). The portal now allows editing; changing an approved row flips it to pending with an explicit "will be re-reviewed" hint; resubmit re-applies the approval mode.

**Whoever holds the link when it goes stale.** A valid key to a closed order gets an honest "This order is closed — contact the organizer" page. An invalid, mistyped, or regenerated key gets the same generic "portal unavailable" as every other failure — no oracle.

## Product Docs Consulted

`docs/product/mvp.md` (§Order Portal, §Approvals, Flow 3), `docs/product/core-flows.md` (Flows 6–9), `docs/product/vision.md` (§Order Portal, §Controlled partner self-service, §Permission safety).

## Domain Docs Consulted

`docs/domains/orders.md`, `docs/domains/attendees.md` (portal creation/removal rules, `source = order_portal`), `docs/domains/items.md`, `docs/domains/custom-fields.md` (`portal_editable`), `docs/domains/templates.md` + `template-blocks.md` + `template-rendering.md`, `docs/domains/activity.md`, `docs/dev/auth.md`, `docs/ai/CONVENTIONS.md`, `docs/specs/0037-external-briefing-page.md` (shipped patterns this spec mirrors).

## Decisions Applied

- **D1 — Key-only authorization, order-scoped, never internal.** The presented key (format-checked via `isAccessKeyFormat`, direct indexed lookup on `orders.access_key` — no hash) resolves to a narrow portal scope `{ orderId, eventId, workspaceId }` used only inside the portal module. It is not an exported app/request context type; `requireAuth` and `requireEventPermission` are never satisfied by it.
- **D2 — Transport = dedicated public REST, mirroring the briefing endpoint.** Small set of `POST /external/order/*` routes; the key travels **only in the JSON body**; responses `Cache-Control: no-store`, `Referrer-Policy: no-referrer`; own CORS delegation to `externalOrigins` (`credentials: false`), CSRF-exempt + origin-check carve-outs for the exact paths; never mounted through dashboard cookie CORS. GraphQL is not exposed to the portal.
- **D3 — Templated rendering with hydrated functional blocks.** The server resolves the order's `order_page` template to a safe model: display blocks fully resolved (variables from the `order.*`/`partner.*`/`event.*` allowlists `0032` adds; media via the existing `template_media` pipeline); the six functional blocks (`order_header`, `order_attendee_entry`, `order_attendee_overview`, `order_item_requests`, `order_submit`, `order_change_requests`) arrive as **typed placeholders + config** that `apps/external` hydrates with real interactive components backed by the portal endpoints. Live data (rows, counters, statuses) always comes from the portal view model, never baked into template content.
- **D4 — Fail-safe fallback, not silent injection.** If a **sent** order's selected template becomes unusable (archived, deleted, invalid, wrong type), the portal renders a system-default layout — all six functional blocks, minimal chrome — and the resolve response flags `templateFallback: true` so `0032`'s dashboard shows an admin warning (plus a server `warn` log with non-secret ids). Missing blocks are never quietly injected into a broken custom layout, and fallback never applies pre-send (send requires a valid template — `0032`).
- **D5 — Incremental persistence; approval mode applies at submit.** Rows persist as they are entered (mobile reality: 80 guards, flaky connection); while the order is `sent` they read "not submitted yet". Submit/resubmit is the order-level signal; `manual_review` surfaces rows as pending review, `auto_approval` approves valid within-allocation rows then auto-approves the order at zero pending — exactly `0032` §State Transitions. Nothing is approved by autosave.
- **D6 — Row-level status + current reviewer note are partner-visible.** Declined rows show the note; editing a declined row returns it to `pending` and clears the current note (history stays in activity). Approved rows are read-only in the portal unless the organizer reopens; after reopen, editing an approved row flips it to `pending` with an explicit re-review hint.
- **D7 — Honest states for valid keys; generic for invalid.** Key possession defeats enumeration concerns, so a matching key may see order-state truth (closed / declined / read-only / deadline passed). Unknown, malformed, or regenerated keys — and deleted orders, archived events, deactivated workspaces — collapse to one generic "portal unavailable" (briefing pattern). Deliberate exception among valid keys: a **revoked/inactive live portal** (`portal_active = false`, order not `closed`) also returns the generic unavailable — revocation exists to cut access without leaking order state.
- **D8 — Deadline is a hard gate, separate from the lifecycle gate.** After `deadline_at`, partner adds/edits/submits are blocked and the portal is read-only with an explicit banner. The deadline gate is unblocked only by the organizer **extending or clearing the deadline**; reopen (`0032`) unblocks the **lifecycle** read-only gate (an approved or declined order), not the deadline. An order that is both approved/read-only and past its deadline needs **both**: a reopen and a deadline extension/clear. No partner-side bypass; warn-only mode is future.
- **D9 — Partner-actor activity, order-level.** Add `partner_contact` to the TS activity actor values (text column — no migration; the value name matches the shipped issuing enum). `actor_label` = partner name. **No `actor_partner_contact_id`** — with a shared key, per-person attribution would be fiction; stated as the deliberate MVP tradeoff.
- **D10 — Attendee removal follows `attendees.md`:** while editing is allowed and the row belongs to the order — delete (soft) if the attendee has no meaningful history, otherwise the removal becomes a decline. Never touches rows outside the order.

## Portal Authorization Model

```
resolveOrderPortalContext(repos, rawKey):
  if !isAccessKeyFormat(rawKey):            return UNAVAILABLE   # pre-DB; counts toward invalid bucket
  o = repos.orders.findByAccessKey(rawKey)                       # direct indexed lookup, no hash
  if !o or o.deletedAt:                      return UNAVAILABLE
  ev = repos.events.findById(o.eventId)
  if !ev or ev.deletedAt or ev.status == 'archived':  return UNAVAILABLE
  ws = repos.workspaces.findById(o.workspaceId)
  if !ws or ws.deactivatedAt:                return UNAVAILABLE
  if o.status == 'closed':    return STATE_PAGE('closed')   # valid key to a closed order → honest closed state
  if !o.portalActive:         return UNAVAILABLE             # revoked/inactive live portal leaks no order state
  # declined / approved / deadline-passed → portal loads read-only with the matching state banner
  touch(o.portalLastOpenedAt)                                    # activity debounced, §Activity
  return { orderId: o.id, eventId: o.eventId, workspaceId: o.workspaceId, editability: derive(o) }
```

- The scope is module-local (`apps/api/src/modules/order-portal/`), guarded per handler by a `requirePortalScope` helper. Every read/write is filtered by `orderId`; nothing resolves across orders.
- `editability` is derived per `0032`'s rules (`portal_active`, status, deadline, `allow_edits_after_submit`) and returned to the client; the server re-checks it on every write — client state is convenience only.
- Revoked portal (`portal_active = false` with a live order) resolves to the generic unavailable: revocation exists to cut access, so it must not leak order state.

## Transport and Endpoints

New module `apps/api/src/modules/order-portal/` (REST routes registered like `briefingRoutes` in `core/http/routes.ts`), all `POST`, key in the JSON body, no key in path or query:

- `POST /external/order/resolve` — `{ key }` → `{ state: 'ok', portal, template } | { state: 'closed' | 'declined' | 'readOnly' … } | { state: 'unavailable' } | 429 { code: 'RATE_LIMITED' }`. `portal` = the view model below; `template` = resolved display model + functional-block placeholders (+ `templateFallback` flag).
- `POST /external/order/attendee/create` · `/attendee/update` · `/attendee/remove` — `{ key, … }`; enforce guestlist allow-list, portal-editable fields, 0036 date rules, `max_attendees`.
- `POST /external/order/item-request/set` — `{ key, itemId, eventDateId?, scope, attendeeId?, quantity }` — reconciles the caller's unit rows for that cell to `quantity` (creates/removes `pending` rows only; never touches approved/declined/revoked rows), under the per-order advisory lock.
- `POST /external/order/submit` — `{ key }` — validates everything, applies the approval mode, transitions `sent|changes_requested → submitted` (`0032` transition table).
- Mounting: exact-path CORS delegation to `externalOrigins` (`credentials: false`, `POST, OPTIONS`, `content-type` only), CSRF-exempt list + origin-check carve-outs — the same three touchpoints the briefing route uses in `build-app.ts`/`csrf.ts`. Dashboard cookie CORS is never broadened.
- `apps/external` route `o.$accessKey.tsx`: captures the key from the document URL, keeps it in memory, calls the endpoints with the key in the body. Per the shipped 0037 stance, the clean `/o/{key}` URL remaining in browser history/edge logs is the accepted cost; `<meta name="referrer" content="no-referrer">` + `noindex` apply app-wide.

## Portal View Model

Allowlisted, order-scoped DTOs — never the internal `Order`/`Attendee` GraphQL types. Contains exactly:

- order identity: display code (`ORD-N`), status, submitted/approved/declined timestamps as needed for state banners;
- partner name; selected order-contact names (no emails beyond what the partner already knows — recipient names only);
- event name and event dates (id, name, date — needed for attendee date selection and date-scoped items);
- deadline; organizer `instructions`;
- allowed guestlists (id, name, code prefix) and their **portal-editable** custom-field definitions (label, type, required, options) — only fields passing `0032`'s coverage rules; internal-only fields never serialize;
- the order's own attendee rows (name, email, guestlist, dates, display id, status, current `review_note`, per-row item summary);
- the order's item allocations with scope + counters (`limit`, requested/pending, approved, remaining) and the order's own item-request rows (both scopes, status, current `review_note`);
- `max_attendees` + used count; `changes_requested_message`; editability flags.

**Never present** (denylist, asserted in tests): other orders; internal activity; remarks/internal notes; workspace users/members; billing data; unrelated event or workspace data; the access key or any secret; internal-only custom fields; hidden preserved field values.

## Rendering

- Server-side resolution reuses the briefing pipeline shape (`apps/api/src/modules/briefing/render/` sibling for orders): load template → re-validate content for `order_page` → resolve variables from the order-context bag (order, partner name, event basics — never attendee PII into template text) → resolve `template_media` file ids to public-safe URLs → emit typed display nodes + functional-block placeholders. No raw HTML anywhere; the client renders typed nodes only.
- `apps/external` maps display nodes through `@runsheet/template-renderer/react` and functional placeholders to portal components (entry forms, overview tables, request controls, submit bar, change-request banner) fed by the view model.
- Fallback per D4. Template archived/deleted/invalid after send → system-default layout + `templateFallback` flag + server warn (ids only). Order without a template can only exist pre-send (`0032` gates send), where there is no portal to render.

## Attendee Add / Edit / Remove Behavior

- **Add** (`order_attendee_entry`): guestlist picker limited to the order's allowed guestlists (hidden when only one); `name` required; email optional (no guestlist email-required setting exists in code — a required custom field of type `email` is the way to force it; see `0032` Open Questions); event-date selection per the 0036 rules — zero-date events: none; single-date: auto-assigned and hidden; multi-date: at least one, from the event's dates only; portal-editable custom fields validated by type (`0026` validators). Row is created with `source = 'order_portal'`, `order_id` set, status `pending`, within `max_attendees` (pending + approved count).
- **Edit**: allowed while the portal is editable **and** the row is editable — `pending` rows always; `declined` rows always (edit returns them to `pending`, clears the current note); `approved` rows only after the organizer reopens (edit flips them to `pending` with an explicit re-review hint). Only portal-editable fields accepted; item date references must stay within the attendee's selected dates.
- **Remove**: per D10 — delete when no meaningful history, decline otherwise; only own-order rows, only while editing is allowed. Removing frees attendee capacity (declined rows already don't count).
- Every save persists immediately (D5); the entry flow supports "save & add another" for long crews. CSV import is future.

## Item / Service Request Behavior

- The `order_item_requests` block presents two labeled groups, mirroring the internal review split: **Per-person items** (attendee-scoped allocations; quantity chosen per attendee per item/date cell) and **Company / event services & logistics** (order-scoped allocations; quantity chosen against the order, no attendee).
- Requests are unit rows (`assigned_items` extension, `0032`): `scope='attendee'` rows carry the attendee; `scope='order'` rows carry no attendee. Creation is always `pending` in the portal path (the internal permission-aware default of `approved` never applies to portal writes).
- Allocation is enforced server-side per cell `(item, event_date?, scope)`: pending + approved rows vs `limit`; the reconcile endpoint only adds/removes the partner's `pending` rows — approved/declined/revoked rows are untouched by quantity edits (declined/revoked reactivation is an internal review action, not a portal one). Attendee-scoped requests also respect the attendee's selected dates and the item's date scope.
- Remaining counters render inline; exhausted allocations disable input. Requests above allocation are blocked — never queued, never silently approved.
- No free-text requests. Where a partner needs something not allocated, the portal's answer is the organizer's contact route (template content), not a text field.

## Submit / Resubmit Behavior

- Submit validates the whole order under the per-order advisory lock: every attendee row complete (required portal fields), allocations within limits, dates valid. Failures return a structured validation summary the `order_submit` block renders (per-row anchors).
- On success: `sent → submitted` (or `changes_requested → submitted` on resubmit), `submitted_at` set, approval mode applied exactly as `0032` defines — `manual_review`: rows surface as pending review; `auto_approval`: valid `pending` rows → `approved` and the order auto-approves at zero pending (system actor). Auto-approval never bypasses allocation or validation; an invalid/over-allocation state blocks the submit instead.
- Resubmit is available from `changes_requested` (and from `sent` after reopen). Between submit and review, further edits require `allow_edits_after_submit` (or a reopen).
- Empty submit (zero attendee rows and zero item requests) is rejected with a clear message.
- Approved orders are read-only until reopened; the portal shows the approved state honestly rather than hiding the submit block.

## Token Handling and Leakage Controls

The key is a stored, write-capable bearer secret (deliberate tradeoff, `0032` D2). Portal-side controls:

- Key accepted **only** in POST bodies; never in API paths, query strings, or headers-as-URLs after the initial route load.
- Request-body `key` redacted by default in structured logs; app logs use the resolved `orderId` as the diagnostic reference; redaction set covers `key`, `referer`, and `/o/{…}` path segments in server/access logs where feasible (the clean document URL in browser history/edge logs is the accepted 0037-stance cost).
- In-memory only on the client: never localStorage/sessionStorage/IndexedDB, never analytics, never error-report payloads.
- Responses: `Cache-Control: no-store`, `Referrer-Policy: no-referrer`; static app assets cache normally.
- The key, and any URL containing it, never appear in activity metadata, summaries, or exports (denylist-enforced, `apps/api/src/core/activity/metadata.ts`).
- Verification is a direct lookup; regeneration (0032) atomically replaces the key — an open racing a regeneration resolves to exactly one of old-invalid / new-valid.
- Failures are enumeration-safe per D7; invalid attempts are counted before any lookup success can be inferred.

## Rate Limiting / Abuse Controls

Mirroring the briefing buckets (`app.createRateLimit`; constants in the order-portal module):

- `ORDER_PORTAL_IP_RATE_LIMIT_PER_MINUTE` (default 60) — all portal endpoints, per IP.
- `ORDER_PORTAL_ORDER_RATE_LIMIT_PER_MINUTE` (default 30) — post-resolve, keyed on the non-secret order id.
- `ORDER_PORTAL_INVALID_KEY_ATTEMPTS_PER_IP_PER_HOUR` (default 60) — enumeration brake, counted pre-lookup.
- `ORDER_PORTAL_WRITE_RATE_LIMIT_PER_MINUTE` (default 20/order) — write endpoints only (create/update/remove/set/submit); a shared write-capable key gets a bounded write budget.
- Limit responses are enumeration-safe (`RATE_LIMITED` only). Concurrency safety for allocation is the advisory lock, not the rate limit.

## Activity Log

- Adds `partner_contact` to the TS activity actor values (text column; no DB migration — verified). `actor_label` = partner name; no contact id (D9).
- Recorded here (registry strings from `docs/domains/activity.md`, activated by this spec): `order.portal_opened` (debounced: at most one per order per 30-minute window keyed off `portal_last_opened_at`; the timestamp still updates every open), `order.submitted` (submit + resubmit), `attendee.submitted` (portal add), `assigned_item.requested` (portal request rows, both scopes; metadata includes `{ scope }`).
- Reused with the partner actor: `attendee.updated`, `attendee.declined`/`attendee.deleted` (removal per D10), `assigned_item.removed` (partner removes own pending rows). Status flips caused by partner edits (declined → pending, approved → pending after reopen) ride on `attendee.updated` / the assigned-item strings with `{ status: { from, to } }` metadata.
- No key, no URLs, no note free-text in metadata (`{ review_note: { changed: true } }` convention); portal users never see internal activity feeds.

## Portal UI / UX

- `apps/external`, route `/o/{accessKey}`, mobile-first (320–414 px primary), `@runsheet/ui` primitives only, i18n keys + design tokens, no dashboard chrome/auth/urql.
- Page = the rendered template: header (order/deadline/status/instructions), change-request banner with row anchors when applicable, crew section (overview + entry; repeat-add flow; per-row status chips — *Not submitted yet / Pending / Approved / Needs changes (declined + note) / Removed*), items section (two labeled groups with counters), submit bar (validation summary, submit/resubmit, read-only reasons).
- States: loading; generic unavailable (invalid key); honest state pages (closed / declined / approved read-only / deadline passed / revoked → generic); rate-limited; template-fallback (renders normally, no partner-facing warning); validation errors inline + summarized.
- Forwarded links are expected behavior: the header always names the partner, event, and order so a colleague opening the link knows what this is. No identity prompt in MVP (would be fiction, not auth).

## Validation Rules

- Key: format-valid and resolving to a live order in a live event/workspace, else generic unavailable; state gates per §Portal Authorization Model.
- Writes: portal editable per derived editability; row editability per D6; guestlist ∈ allowed set; fields ⊆ portal-editable set; custom-field values validated per type; event dates per 0036 rules; item requests within allocation per cell and scope; attendee-scoped item dates ⊆ attendee dates; `max_attendees` enforced counting pending + approved.
- Submit: full-order validation (required portal fields on every row, allocations, dates) under the advisory lock; approval mode applied per `0032`; empty submit rejected.
- All enforcement is server-side; client checks are convenience only.

## State Transitions

This spec triggers exactly two stored transitions, defined in `0032`'s table: `sent → submitted` and `changes_requested → submitted`. All other lifecycle changes are internal. Child-row effects of portal actions: create → `pending`; edit declined → `pending` (current note cleared); edit approved (post-reopen only) → `pending`; remove → delete-or-decline (D10); submit under `auto_approval` → valid pending rows `approved` + order auto-approve at zero pending (system actor).

The lifecycle vocabulary, derived badges, and the strict-approve rule are `0032`'s, verbatim: **order approval means the package is fully reviewed/resolved; it does not mean every child request was accepted, and it does not mean fulfillment happened** (117 approved + 3 declined + 0 pending can be approved; 117 + 3 pending cannot; a pending forklift request blocks approval).

## Test Plan

Backend integration (`*.integration.test.ts`):

- **Resolution & isolation:** valid key → own-order view model only; a key never reaches another order, internal notes, other partners, workspace data; portal scope never satisfies `requireAuth`; deleted order / archived event / deactivated workspace / regenerated key / revoked portal → generic unavailable; valid key + closed → honest closed state; declined/approved/deadline-passed → correct read-only states.
- **Security-company loop:** add 40 rows incrementally (all `pending`, "not submitted yet"); submit under `manual_review` → order `submitted`, rows pending review; internal decline of 3 rows with notes (0032 fixtures) → portal shows exactly those rows + notes; edit each → `pending`, note cleared; resubmit → `submitted`; nothing auto-approved at any save.
- **Food-stand loop:** order-scoped allocations render in the company group; `scope='order'` request rows created with null attendee; over-allocation blocked per cell incl. concurrent submits under the advisory lock; attendee-scoped and order-scoped counters independent; declined vehicle-pass note visible.
- **Auto-approval:** submit approves valid pending rows and auto-approves the order at zero pending (system actor); an over-allocation state blocks the submit and approves nothing.
- **Reopen/late changes:** approved order read-only; after internal reopen, editing an approved row flips it to pending; resubmit re-applies the mode; the order never reads approved with pending rows.
- **Attendee rules:** allowed-guestlist enforcement; portal-editable-only fields (internal-only required field never serializes — coverage guaranteed by 0032's send gate); 0036 date rules (multi-date requires ≥1; item date ⊆ attendee dates); removal delete-vs-decline by history; `source='order_portal'` + `order_id` set.
- **Hardening:** all four rate-limit buckets; key only in body (path/query rejected); body-`key` log redaction; no key/URL in activity metadata; enumeration-safe uniform failures; `no-store`/`no-referrer` headers; CORS scoped to `externalOrigins` without credentials; dashboard CSRF/cookie surface untouched.
- **Rendering:** display blocks resolve variables/media within the order allowlists; functional placeholders present with config; archived/deleted/invalid template after send → fallback layout + `templateFallback` + warn log; no internal data in any resolved model.

Backend unit (`*.test.ts`): editability derivation matrix; allocation reconcile helper (pending-only adds/removes); validation-summary builder; fallback classification. Frontend logic-only: placeholder→component mapping; submit-enablement reducer; state-page selection. Manual (mobile + desktop): full three-persona walkthrough, forwarded-link open, regenerated-key behavior, throttled state.

## Open Questions

- **Portal-open debounce window** — reuse the briefing 30-minute window (assumed) or a portal-specific value. Non-blocking.
- **Read-only visibility after decline** — the portal currently shows declined orders read-only with their rows; confirm partners should retain row visibility indefinitely vs. only until `closed`. Default: visible until closed.

## Rollout Notes

- New module `apps/api/src/modules/order-portal/` + route registration; CORS delegator, CSRF-exempt list, and origin-check carve-outs extended with the exact `/external/order/*` paths; four rate-limit constants with env overrides, fail-fast on invalid config.
- `apps/external`: `o.$accessKey.tsx` route + portal components (functional-block hydration); shared renderer consumed as-is.
- Activity: `partner_contact` actor value (TS-level) + the four portal strings registered once (internal strings live in `0032`); metadata denylist verified for key patterns.
- No new tables; consumes `0032`'s model (`orders.access_key`, allocations with scope, `assigned_items` extension, `attendees.order_id`, `review_note` columns).
- Run `pnpm codegen` (if portal DTO codegen applies), `pnpm typecheck`, `pnpm test`, `pnpm test:integration` (needs `TEST_DATABASE_URL`), `pnpm verify`.
- Depends on `0032` (all order model + rules), `0037` (external app, access-key helper, endpoint hardening, render spine), `0038A` (template system state), `0026`/`0029`/`0036` (guestlists, custom fields, attendees, dates), `0027`/`0035` (items, assigned-item machinery).

## Boundary with 0032 and Ownership Matrix

This spec consumes the model and rules `0032` defines; it owns everything partner-facing. The matrix is identical in both specs by design.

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
