# 0037 — External Attendee Briefing Page

## Status

approved

Approved by the human reviewer on `2026-06-25T15:52:18Z`; **amended and re-approved `2026-06-25T16:11:46Z`** to move external attendee access from a one-time briefing code + stored HMAC hash to a directly-stored, reusable **external access key**. Open questions OQ-C/OQ-E/OQ-F/OQ-G are resolved (see Approval Record) and implementation may proceed (P1 → P4). Not yet shipped.

> **Update (post-merge):** the `attendee_table`, `credential_summary`, and `confirmation_details` dynamic blocks have been removed — a briefing page now renders only `event_header` + `attendee_details`. `assigned_items` was never built as a block (only the `assignedItems` condition/variable and the database item-assignment feature exist). Mentions of those blocks below are retained as the historical design record; see [`template-blocks.md`](../domains/template-blocks.md) for the current taxonomy.
>
> **Update (2026-07-06):** the React typed-node renderer is shared again as
> `@runsheet/template-renderer/react` so the external briefing page and dashboard
> preview dialog render the same model with the same switch-based block renderer.
> The root `@runsheet/template-renderer` export remains the model + pure helpers
> consumed by API email HTML/text output.

## Approval Record

- Reviewer approval: the human reviewer explicitly approved the frozen decisions below (OQ-C/OQ-E/OQ-F/OQ-G, plus the previously-resolved OQ-D surface and the `attendee_details` block kind) and the promotion of this spec out of `draft`.
- Current branch: `feature/briefing-page`
- Local commit SHA: `4049ef831ce1e35226f94299bd1cd0b9f13bf513`
- `origin/main` SHA: `10580992233d365e240bc7053858942f13081cd3`
- Approval date/time: `2026-06-25T15:52:18Z`
- Amendment re-approval date/time: `2026-06-25T16:11:46Z`
- Amendment (`2026-06-25`): external attendee access changes from a briefing-specific one-time raw code + stored hash (`briefing_token_hash` via `hashInvitationToken`) to a **reusable external access key** stored directly as a bearer secret. Columns become `access_key`/`accessed_at`/`access_count`; transport becomes `POST /external/briefing/resolve` with the key in the JSON body; the external base is `https://external.runsheet.events` with clean URL `/b/{accessKey}` (sibling `/a`,`/f`,`/o` prefixes reserved, not implemented). Render behavior, template resolution, status gates, no-template behavior, and smart-block design are unchanged.
- Amendment (`2026-06-26`): the typed-node briefing **renderer is un-shared** — relocated from `@runsheet/ui/briefing` into `apps/external/src/components/template-renderer/` (external is its only consumer; the dashboard never imported it). This **supersedes "decision I — shared typed-node renderer"** (§UI Notes and task 07). `apps/external` also adopts **TanStack Query** for the resolve request lifecycle and a flat folder structure (no `modules/` feature folder). The deferred dashboard internal preview (task 08, not implemented) would need its own renderer or a re-share if/when built. This renderer-location note is superseded by the `2026-07-06` re-share below; the render behavior, resolved-model wire contract, and node kinds are unchanged.
- Amendment (`2026-06-26`): the **OQ-C URL scrub is removed**. `apps/external` keeps the full `/b/{accessKey}` URL in the browser — no `history.replaceState`, no redirect, for valid **and** invalid keys — and the `lib/access-key.ts` scrub helper is deleted. The access key is still sent to the API **only in the POST body** (never the path/query), and `index.html`'s `<meta name="referrer" content="no-referrer">` + `noindex` keep the key URL out of Referer headers and search indexes. This **supersedes** the "captures the key in memory, `history.replaceState` scrubs it" language throughout OQ-C, the User Flow, §Leakage controls, §Public transport, and §Tests. The accepted cost (clean URL in browser history / edge / low-level logs) is unchanged; the fragment `/b#{accessKey}` alternative is not adopted.
- Amendment (`2026-07-06`): the React renderer is re-shared from
  `@runsheet/template-renderer/react` for external and dashboard preview. The API
  email serializer keeps email-safe HTML/text output, using the same pure
  presentation helpers and explicit `switch (block.type)` structure.
- Canonical spec path: `docs/specs/0037-external-briefing-page.md`
- Final status: `approved`
- Resolved decisions summary: **OQ-C** clean URL `/b/:accessKey` (the app captures the key, `history.replaceState` scrubs it, then `POST /external/briefing/resolve` with body `{ key }`; fragment `/b#{accessKey}` retained as the lower-log-risk browser-URL alternative); **OQ-D** public surface = new non-credentialed `apps/external` app at `external.runsheet.events`, briefings first (`/a`,`/f`,`/o` reserved; portals/forms later, out of scope); **OQ-E** the access key is generated at create and surfaced via Generate/Regenerate — option (a) also surfacing it in the create result is preferred, option (b) generate-on-demand is the fallback if the create UX cannot safely surface it, with the final implementation call made in **Phase 1** (contingent, not closed here); **OQ-F** re-share = regenerate (new link; prior links die; regeneration-only invalidation); **OQ-G** `attendee.briefing_opened` actor = `system` + display-ID label (no new `attendee` actor enum value); **Attendee-details block** = new dedicated `attendee_details` block kind (option A; `attendee_table` `renderMode:'single_attendee_details'` fallback noted); reaffirmed exclusions — no order/partner data, no `briefing_pages` table, no QR, no generic multi-column layout block, no generic description-list block, no downloadable-item issuing.

## Context
A briefing page is a personalized, attendee-facing page rendered from a `briefing_page` template (`docs/domains/briefing-pages.md`). `0031` deferred all rendering. This spec adds the **first runtime renderer**: an external attendee opens a personalized briefing page via a secure per-attendee **external access key**; the server resolves + renders the guestlist's selected briefing template against the attendee's allowed context.

The briefing access model is canonical (`briefing-pages.md`, `attendees.md`) with one amendment recorded here: access lives on the attendee (`access_key`, `accessed_at`, `access_count`); the access key is a **reusable** bearer secret — 24 alphanumeric chars **stored directly** (not a hash) — generated at attendee creation; it is the credential for every external attendee surface (briefings now; the reserved `/a`,`/f`,`/o` surfaces later); **no time expiry** (regeneration-only invalidation); render refuses Pending/Declined and refuses when the guestlist has no template. This spec implements that and establishes the runtime spine orders/email reuse.

## Goals
- Render one attendee's personalized `briefing_page` against allowed context only.
- Issue a per-attendee **external access key** at creation; store `access_key`; surface the briefing link via Generate/Regenerate (and, preferably, in the create result — OQ-E).
- Resolve variables, evaluate conditionals (hidden branches omitted server-side), expand the dynamic blocks (`event_header`, `attendee_details`) **read-only**.
- Resolve `template_media` `file_id` to derived, time-bounded URLs; never expose storage keys.
- Mobile-first external surface reachable only with a valid access key; never grants workspace/event access.
- Internal preview for authorized members; regenerate (and thereby revoke) the access key; "regenerate & copy link".
- Fail safely; archived/deleted/invalid templates never render; clear "not published yet" fallback.

## Non-Goals / Out of Scope
- Email/order rendering (`attendee_email`/`order_email`/`order_page`).
- **Automated link delivery** (briefing email is not MVP; distribution is manual copy-link).
- **Interactive downloadable items (download = issue):** items render **read-only**; the download/issue mechanic (lazy `downloadable_item_file`, `assigned_items.download_file_id`, `issue_source='briefing_page_download'`, `assigned_item.downloaded`/`issued`) is a **follow-up** reusing seams `0035` reserved.
- **Order/partner context.** Not loaded in 0037 (future seam; 0032/0033). The bounded bag excludes order/partner data even for order-sourced attendees.
- **Template assignment / segments / event defaults.** Resolution is `attendee → guestlist → briefing_template_id` only, through a single seam 0038 swaps. **No event default pre-0038.**
- A `briefing_pages` table or separate access record; new external/partner actor type.
- Related-attendee visibility, multi-language briefing.
- **No QR codes; no generic multi-column layout block; no generic description-list block.** Briefing links are shared as URLs only (no QR). The design's "Attendee details" is the dedicated `attendee_details` smart block (§Rendering Behavior) — there is no generic description-list or multi-column primitive.
- **`apps/external` beyond briefings.** 0037 creates `apps/external` (at `external.runsheet.events`) and ships **only** the attendee briefing surface (`/b/{accessKey}`). The sibling prefixes `/a/{accessKey}` (generic attendee), `/f/{accessKey}` (public/custom forms), and `/o/{accessKey}` (order/partner) are **reserved only** — not implemented here.

## Product Docs Consulted
`docs/product/vision.md`, `docs/product/mvp.md` (briefing as future runtime; manual distribution).

## Domain Docs Consulted
`docs/domains/briefing-pages.md`, `docs/domains/attendees.md`, `docs/domains/templates.md`, `docs/domains/files.md`, `docs/domains/activity.md`, `docs/specs/0033-external-order-portal.md`.

## Decisions Applied
- **On-attendee external access key (canonical, amended).** Add `access_key` varchar(24) **not null**, `accessed_at`, `access_count` to `attendees`. No separate table. The access key is **24 random alphanumeric chars** (`/^[A-Za-z0-9]{24}$/`, ~143 bits) from a CSPRNG via a new `@runsheet/auth` helper (e.g. `generateAccessKey`/`isAccessKeyFormat`) — **not** `generateInvitationToken` (base64url) and **not** hashed. It is **stored directly** as a per-attendee **bearer secret**, reused across external attendee surfaces. **Every attendee is born with a key**: it is allocated by a CSPRNG column default at insert (like `id`), so the column is **required**, not nullable/generate-on-demand.
- **No hash model.** The prior `briefing_token_hash` + `hashInvitationToken`/HMAC approach is **dropped**: we store the key itself, so it is handled as a secret (redaction in logs/exports + DB-at-rest protection are load-bearing), not as a one-way hash. (Storing only a hash would be a separate, explicit future decision.)
- **Issuance semantics.** "Issued at creation" = an access key is generated and stored for **every** attendee at create (the CSPRNG column default; the create mutation retries the whole insert on the ≈2^-143 unique collision). There is **no generate-on-demand default** — an attendee always has a key. The briefing link is surfaced to authorized members via **Generate** (which simply renders the existing key's URL) / **Regenerate**. The key is a bearer secret: **the full key is not logged (body `key` redacted by default) and it is never shown in dashboard lists or exports**; it is returned only when generating/regenerating a link. Re-sharing later = **regenerate** (new key returned; prior links die — the key is shared by all external attendee surfaces, though only the briefing surface exists in 0037). **Backfill** is only relevant to old deployed data; on this feature-branch baseline every create/seed path populates the key, so no backfill step exists.
- **No time expiry; regeneration-only invalidation** (`briefing-pages.md`).
- **Enumeration-safe resolution.** Bad/unknown/regenerated key, Pending/Declined, deleted attendee, archived/deleted event, deactivated workspace → one generic "unavailable" (reuse the enumeration-safe pattern of `apps/api/src/modules/invitations/queries/invitation-by-token.ts`; the lookup here is a **direct** indexed read, no hash).
- **Single resolver seam.** `resolveBriefingTemplateForAttendee(attendee)` is the **only** place template selection happens — no scattered reads of `guestlists.briefing_template_id`. MVP body reads the column; 0038 replaces **only** this seam.
- **Server-side resolution → safe resolved model.** Resolve variables, evaluate conditionals (hidden branches **omitted server-side**), expand dynamic blocks read-only, mint media URLs; the public client renders typed nodes only (no `dangerouslySetInnerHTML`). Re-run the `content-validation.ts` entry point (`validateTemplateContent`, exact export confirmed at implementation) against `briefing_page` at render and bound reads to the `briefing_page` allowlists (`packages/validation/src/templates/*`).
- **Render gates (canonical).** Reject Pending/Declined; reject no-template guestlist; never render cross-event, wrong-type, **archived**, or **deleted** templates.
- **Status terms.** Backend template status is `active|archived` only — **no `draft`**; any UI "Draft" is a UI-only unsaved state, not used here.
- **Items read-only.** `assigned_items` shows attendee-visible items; no download/issue in 0037.
- **Activity actor.** `attendee.briefing_opened` recorded as `actor_type='system'` + actor label (attendee display ID) — the activity enum is `user|system` only. Adding an `attendee` actor type is deferred (OQ-G).
- **No new RBAC for external access** (access key only). Internal preview/manage use new event-scoped keys `attendee.briefing.view`/`attendee.briefing.manage`; template CRUD uses existing `event.templates.manage` (there is no `event.templates.view`).

## Concepts / Terminology
**External access key** (product) / **`access_key`** (data) — a per-attendee **bearer secret**, 24 alphanumeric chars, stored directly, reused across external attendee surfaces. **Briefing link** (URL `/b/{accessKey}` carrying the key). **Resolved render model** (fully-resolved tree: no unresolved variables, conditionals evaluated, media as `{url,expiresAt}`, dynamic blocks expanded). **Allowed context** (0037): event, event dates, guestlist, attendee, attendee custom-field values, assigned items (+item/category), template media — **never** workspace-internal data, remarks/notes, unrelated attendees, **or order/partner data**.

## User Flows
1. **Create → issue.** Member creates an attendee → access key generated and stored; the briefing link is surfaced via Generate/Regenerate (preferably also in the create result — OQ-E).
2. **Generate/regenerate link.** Member opens an attendee → "Generate / Regenerate briefing link" (`attendee.briefing.manage`) → issues (existing attendee) or **regenerates** (returns the new link, invalidates prior links). Hidden/disabled when the guestlist has no template.
3. **Attendee opens.** Open `/b/{accessKey}` → landing captures the key in memory, `history.replaceState` scrubs it from the URL → `POST /external/briefing/resolve` with body `{ key }` → resolved model → mobile-first render.
4. **Internal preview.** `attendee.briefing.view` → same render path, labeled internal preview, no key required.
5. **Fallbacks.** No template → "not published yet"; bad key / misconfigured template → generic "unavailable."

## Access Model
Credential = external access key only; resolved scope `{attendeeId,eventId,workspaceId,guestlistId}` never satisfies `requireAuth`.
```
resolveBriefingContext(repos, rawKey):
  if !isAccessKeyFormat(rawKey): return UNAVAILABLE             # /^[A-Za-z0-9]{24}$/; pre-DB; invalid bucket counts here
  a = repos.attendees.findByAccessKey(rawKey)                  # unique partial index; DIRECT lookup (no hash, no secret)
  if !a or a.deletedAt or a.status in (pending, declined): return UNAVAILABLE
  ev = repos.events.findById(a.eventId)
  if !ev or ev.deletedAt or ev.status=='archived': return UNAVAILABLE
  ws = repos.workspaces.findById(a.workspaceId)
  if !ws or ws.deactivatedAt: return UNAVAILABLE
  repos.attendees.touchExternalAccess(a.id)                    # accessed_at + access_count; activity debounced
  return { attendeeId:a.id, eventId:a.eventId, workspaceId:a.workspaceId, guestlistId:a.guestlistId }
```
Leakage controls (mirror `0033`): the key is never in the **API** path or query — it is sent **only in the POST body**, and the body `key` is redacted by default in app logs (see §Logging and Caching Stance); scrubbed from the browser URL (`history.replaceState`); in-memory only on the client. The clean `/b/{accessKey}` document URL may still appear in edge/CDN/browser-history/low-level access logs (accepted).

## Template Resolution
```
resolveBriefingTemplateForAttendee(ctx, attendee):       # SINGLE SEAM (0038 replaces body)
  tplId = attendee.guestlist.briefing_template_id        # MVP, pre-0038 — no event default
  if !tplId: return NO_TEMPLATE                          # -> "not published yet"
  tpl = repos.templates.findById(tplId)
  if !tpl or tpl.deletedAt or tpl.status=='archived'
     or tpl.eventId!=attendee.eventId or tpl.type!='briefing_page': return UNAVAILABLE_LOGGED
  return tpl
```
Post-0038 the body becomes `resolveTemplate(attendee,'briefing_page')` and `NO_TEMPLATE` means "no resolved assignment after precedence."

## Rendering Behavior
New module `apps/api/src/modules/briefing/render/` — the sibling walk of `packages/validation/src/templates/content-validation.ts`. Loads a **bounded `BriefingData` bag** from catalog-allowed sources only (attendee, guestlist, custom-field values, non-deleted assigned items + item/category, event, event dates, template media). **No order/partner load.**
- **Variables** resolve only if allowed for `briefing_page` by `variable-catalog.ts` (`event.*`, `guestlist.*`, `attendee.*`, `attendee.customField.*`, `credential.*`, `assignedItems.count`); off-catalog → empty; **missing required → empty string** (graceful), not error.
- **Dynamic blocks** (`event_header`, `attendee_details`) expand **read-only** per `block-configs.ts`. **`attendee_details` is a single-attendee description list** — selected attendee fields + custom-field values, rendered as `<dl>`; it is the block the external design features. No download/issue. *(The multi-attendee `attendee_table`, plus `credential_summary` and `confirmation_details`, were later removed.)*
- **Conditionals** (`ALL`/`ANY` over `condition-catalog.ts`: `attendee.status/source`, `attendee.customField.*`, `assignedItems.item/category`, `guestlist.id`) evaluated server-side; **hidden subtrees omitted from output**; stale id → false. (`segment` becomes an evaluable source once 0038C lands.)
- **Images/files** resolve `file_id` via Files domain (kind `template_media`, uploaded, not deleted, **same event**); mint derived time-bounded URL (reuse `apps/api/src/modules/files/resolvers.ts` presign + `WeakMap` cache); unresolved/foreign-event → node dropped; **storage keys never in the model**. Event image via `events.image_file_id`.
- **Sanitization.** No raw HTML in the pipeline: structured JSON, plain text, closed mark enum, hrefs pass `isSafeHref` at persist + re-checked at render. Client renders typed nodes (no `dangerouslySetInnerHTML`). Responses: `Cache-Control: no-store`, `Referrer-Policy: no-referrer`.

## Fallback / Failure Behavior
| Condition | Viewer | Logged / alert |
|---|---|---|
| Bad/unknown/regenerated key; Pending/Declined; deleted attendee; archived/deleted event; deactivated workspace | Generic "unavailable" (identical) | invalid bucket / debug; no alert |
| No template (seam → NO_TEMPLATE) | "Briefing isn't published yet"; dashboard hides link entry point | info; no alert |
| Linked template archived/deleted | Generic "unavailable" (never renders archived/deleted) | **warn + admin-alert** |
| Template content invalid | Generic "unavailable" | **error + admin-alert** |
| Required variable missing | renders blank | debug counter (no PII) |
| Media unresolved/foreign-event | renders without asset | debug (`file_id` only) |
| Conditional references stale id | branch hidden | none |
| Missing/malformed request body `key` (absent, non-string, wrong format) | Generic "unavailable" (no distinct error oracle) | invalid bucket; no alert |
| Key-generation failure / unhandled internal error | Generic "unavailable" (**fail-closed**; never 500 with a stack, never bypass) | **error + admin-alert** |

**"admin-alert" defined.** An admin-alert is a server-side `error`/`warn` log on a **misconfiguration / internal-error** path (linked template archived/deleted/invalid; key-generation or other unhandled internal failure) carrying only non-secret ids (`templateId`/`attendeeId`/`eventId`). It is **never** reachable from the generic-unavailable enumeration path (bad/unknown/regenerated key), so probing regenerated keys cannot trigger alerts. Routed to the existing observability/alerting channel; no access key/URL/storage key ever included.

## Data Model Changes
- `attendees` (extend): `access_key` varchar(24) **not null** (24 alphanumeric chars `[A-Za-z0-9]{24}`; the raw key **stored directly** as a bearer secret, not a hash; allocated by a CSPRNG column default at insert so every attendee has one) + **unique partial index** `where deleted_at is null` (the column is non-null, so the live-row filter alone suffices). Entropy ~143 bits (62^24); the unique index turns any astronomically-unlikely collision into a hard insert failure that is retried at create/regeneration (never silently overwritten). Plus `accessed_at` timestamptz nullable; `access_count` integer not null default 0. (No existing attendee `accessed_at`; the preferred names are used — `external_key`/`external_opened_at`/`external_open_count` are the fallback only on a name conflict.)
- No new tables. Reserved/unused in 0037: `assigned_items.{issue_source='briefing_page_download', download_file_id, issued_by_actor_type='partner_contact'}` (download follow-up; `issued_by_actor_type` is the `0035` column name).
- Migrations authored later via `drizzle-kit generate` (no migration in this spec).

## API or Handler Changes
1. **Issuance at create** (extend `0029` create path): the access key is allocated by the schema CSPRNG default for every attendee; the create mutation retries the whole insert on the ≈2^-143 access-key unique collision. No generate-on-demand, no backfill step.
2. **`generateAttendeeAccessKey(attendeeId)` / `regenerateAttendeeAccessKey(attendeeId)`** mutations (`attendee.briefing.manage`): issue-or-regenerate, return the new briefing link, invalidate prior links, record `attendee.access_key_regenerated` on regeneration. The access key is returned to the caller but never stored in logs/exports.
3. **Internal preview query** (`attendee.briefing.view`): resolved model via the same path, labeled.
4. **Public `POST /external/briefing/resolve`** (dedicated REST; model `apps/api/src/modules/email/routes/unsubscribe.ts`): JSON body `{ key }` → resolve context → seam → build model → `200 {state:'ok',model}` | `200 {state:'unavailable'|'no_template'}` (enumeration-safe) | `429 {code:'RATE_LIMITED'}`. The key is read **only from the JSON body** — **never from query params, and preferably not from path params**. A **missing/malformed body collapses to the same `200 {state:'unavailable'}`** (no distinct shape → no oracle), and any unhandled error fails closed to `unavailable` (never a 500 with detail). Headers `Cache-Control: no-store`, `Referrer-Policy: no-referrer`, `Vary: Origin`. Own-origin carve-out (the `external.runsheet.events` origin) in `build-app.ts` `onRequest`; this is a non-credentialed, cookieless endpoint (no ambient auth → no CSRF surface; the bearer key travels in the body); do **not** touch dashboard CSRF/cookie CORS.
5. **Rate-limit buckets** (mirror `0033`): per-IP `BRIEFING_IP_RATE_LIMIT_PER_MINUTE` (~60), per access key (post-resolve, per attendee) `BRIEFING_KEY_RATE_LIMIT_PER_MINUTE` (~30), invalid-key/IP/hour `BRIEFING_INVALID_KEY_ATTEMPTS_PER_IP_PER_HOUR` (~60), counted pre-lookup.

**Public transport (concrete; OQ-C = the browser-URL shape).** External base `https://external.runsheet.events`. Clean URL `/b/{accessKey}` → dedicated no-subresource landing that sets `Referrer-Policy: no-referrer` + `Cache-Control: no-store`, captures the key in memory, `history.replaceState` to strip it from the URL, then `POST /external/briefing/resolve` with body `{ key }` (the key never enters the API path/query). Lower-risk alternative for the browser URL: fragment `/b#{accessKey}` (the key never leaves the client, not even in browser history/referrer). **Reserved sibling prefixes (0037 reserves, does not implement):** `/a/{accessKey}` (generic attendee surface), `/f/{accessKey}` (public/custom forms), `/o/{accessKey}` (order/partner surfaces) — all keyed by the same attendee access key. **Surface (OQ-D — RESOLVED):** a **new non-credentialed `apps/external` app** (no urql/cookies) using `@runsheet/ui` — the runtime home for public/personal-link surfaces, **starting with attendee briefings** and structured so partner order portals + public forms can be added later (out of scope here). `0033`'s order portal lives in the same app under `/o`.

## Permissions
- **External:** none (access key only); never grants workspace/event access.
- **Internal (event-scoped, new keys this spec registers in `operational-event-permissions`/permission constants):** `attendee.briefing.view` (preview), `attendee.briefing.manage` (generate/regenerate). Template CRUD uses existing `event.templates.manage`. **No `event.templates.view`** is referenced (it doesn't exist).

## Activity Log
- `attendee.briefing_opened` — on successful render; actor `system` + label (display ID); target `attendee`; **metadata `{guestlist_id, template_id}` only**; **debounced** — at most one `attendee.briefing_opened` per attendee per **30-minute window** (keyed off `accessed_at`), so refetches/polling don't spam the feed; `accessed_at`/`access_count` still update on **every** open.
- `attendee.access_key_regenerated` — on regeneration; actor = user; metadata `{}`. (Renamed from the former `briefing_code_rotated` for the access-key model.)
- Never in **metadata/activity/exports**: the **access key**, the external/briefing URL, signed media URLs. In **application logs** the request-body `key` is redacted by default and a non-secret diagnostic reference (`attendeeId`/fingerprint) is logged instead of the key (see §Logging and Caching Stance); the clean `/b/{accessKey}` URL appearing in edge/CDN/low-level access logs is accepted. The metadata denylist must reject the access-key field (`access_key`/`key`) alongside the existing `/token/i`,`/url$/i`,`/storage_key/i`. No attendee PII. Access-denied not recorded in MVP (no canonical string).

## File Handling
`template_media` event-scoped → derived time-bounded URLs at render; event image via `events.image_file_id`; storage keys never returned; no `downloadable_item_file` generation in 0037.

## Access Key Handling
24 alphanumeric chars (`/^[A-Za-z0-9]{24}$/`) from a CSPRNG, **stored directly** in `attendees.access_key` (no hashing; the `hashInvitationToken`/HMAC invitation-token model is **not** used). A **bearer secret**: the full key is not logged (request-body `key` redacted by default; app logs use a non-secret diagnostic reference — see §Logging and Caching Stance), and never shown in dashboard lists/exports; surfaced only when generating/regenerating a link. Liveness: attendee live + Approved, event not archived/deleted, workspace active. Regeneration is the only invalidation (no time expiry).

## Validation Rules
Valid access key resolving to a live Approved attendee in a live event/workspace, else generic unavailable; render context bounded to `briefing_page` allowlists; media validated (kind/event/uploaded) before URL minting; internal preview/regeneration = event-scoped permission checks.

## State Transitions
Create → access key issued (stored) for every attendee. "Generate link" surfaces the existing key's URL. Regenerate → key replaced, prior links dead. Pending→Approved enables render; →Declined disables. No expiry transition. Rendering is on-demand (no briefing-page record states).

Regeneration is a **single-column atomic update** (last-writer-wins); an open racing a regeneration resolves to exactly one of {old-invalid, new-valid}, never a partial state. Create-time issuance always stores the key **regardless of whether the guestlist has a template** (the key is inert without a resolvable template); the link is surfaced later via Generate/Regenerate once a template exists.

## Security & Privacy
Per `briefing-pages.md` §"Security Rules": never render without a valid access key or preview permission; never cross-event/wrong-type; never expose workspace-only data, unrelated attendees, remarks; **store the access key as a bearer secret — do not log the full key (redact the request-body `key` by default; app logs use a non-secret diagnostic reference — see §Logging and Caching Stance), never surface it in lists/exports/activity**, never expose file URLs/storage keys; regeneration invalidates old links. **Because the key is stored directly (not hashed), DB-at-rest protection and redaction are load-bearing controls.** Plus enumeration-safe failures, rate-limit buckets, no-store/no-referrer, in-memory-only client key, observability redaction (`key`/`referer`).

## Logging and Caching Stance
**Logging (access key = bearer credential; best-effort, implementable).** Do **not** log the full access key. On `POST /external/briefing/resolve` the request-body `key` is **redacted by default** in structured logs; application logs use a **short non-secret diagnostic reference** — the resolved `attendeeId` (after lookup), or a short non-reversible fingerprint if a pre-lookup reference is needed — never the key itself. Metadata, activity, and exports **never** carry the key or the briefing URL. It is **acceptable** that the clean external document URL `/b/{accessKey}` appears in edge/CDN/browser history or low-level access logs — that is the accepted cost of clean URLs (it carries only the bearer key, no ambient session). Keep redaction simple (body-field `key` + `referer`); do **not** build key-scanning that blocks implementation.

**Caching (cache the shell, not the attendee data).** The resolved briefing model is personalized and stateful — an attendee can be declined, the access key regenerated, assigned items / template / event-guestlist fields change, and `accessed_at`/`access_count` update on every open — so CDN/browser caching the resolved model is not worth the correctness/security risk:
- **Static `apps/external` assets** (JS/CSS/fonts/images): `Cache-Control: public, max-age=31536000, immutable`.
- **External route document `/b/{accessKey}`**: `Cache-Control: no-store` (recommended; very conservative at most).
- **Personalized API `POST /external/briefing/resolve`**: `Cache-Control: no-store`.
- **Signed media URLs**: keep their own time-bounded expiry (unchanged).

**No HTTP caching of the personalized briefing model in 0037.** ETag/revalidation, if ever wanted, is a separate spec after the access model stabilizes.

## UI Notes
- **Attendee detail** "Briefing access" area: status (link active / not published yet), "Generate/Regenerate briefing link" (`attendee.briefing.manage`; surfaces the link and warns that regenerating invalidates previous links), "Preview briefing" (`attendee.briefing.view`), last-accessed/access-count. The access key itself is never shown in lists/exports.
- **Guestlist settings** keeps briefing-template selection; when unset, attendee briefing entry points are hidden/disabled.
- **External page** (`apps/external` at `external.runsheet.events`, mobile-first 320–414): `/b/{accessKey}` landing (in-memory key, `history.replaceState`, `POST /external/briefing/resolve`); shared typed-node renderer from `@runsheet/template-renderer/react` (external never imports dashboard chrome/auth/session); loading/unavailable/not-published/rate-limited states; reserved `/a`/`/f`/`/o` prefixes not implemented; no dashboard chrome; i18n keys + tokens only.

## Edge Cases
Regenerated key → old links unavailable. Template detached → "not published yet". Attendee moved to a different guestlist → resolves the new guestlist's template (key unchanged); **moved into a no-template guestlist → "not published yet"; moved into an archived-template guestlist → "unavailable" + admin-alert** (a previously-live link can go dark after an unrelated move — expected). Declined after prior open → subsequent opens unavailable. Template archived while live → unavailable + admin-alert. Same template, two attendees → independent personalized renders; hidden branches never cross-leak. Event archived/workspace deactivated → unavailable. Media deleted/replaced between bag-load and URL-mint → the kind/event/uploaded/not-deleted gate is **re-checked at mint time**, so a concurrent delete drops the node rather than leaking a stale signed URL. Existing attendee never issued → no link until "Generate link."

## Acceptance Criteria
- [ ] **Issuance invariant:** every attendee is created with a non-null `access_key` (CSPRNG column default; create retries on the unique collision); there is no generate-on-demand or backfill path; whenever a link is generated or regenerated the access key is surfaced to the authorized member and is treated as a **bearer secret** (full key not logged, never in dashboard lists/exports); regenerating replaces the key and invalidates prior links.
- [ ] **(OQ-E)** If create-time return (option a) is chosen, the create result surfaces the briefing link; otherwise the link is surfaced on first "Generate link." (Either way the invariant above holds.)
- [ ] A valid access key for an Approved attendee renders the guestlist's `briefing_page` personalized to that attendee; `accessed_at`/`access_count` update.
- [ ] Pending/Declined, deleted attendee, archived/deleted event, deactivated workspace → identical generic "unavailable".
- [ ] No-template guestlist → "not published yet" (no alert).
- [ ] Archived/deleted/invalid linked template → generic "unavailable" + server warn/error + admin-alert; archived/deleted/invalid content is **never** rendered.
- [ ] Missing/malformed request body `key`, or a key-generation/internal failure, **fails closed** to generic "unavailable" (no distinct error oracle, no stack/500).
- [ ] Variables resolve only from the `briefing_page` allowlist; off-catalog and missing → empty (no error); conditional hidden branches absent from the response payload.
- [ ] `event_header`/`attendee_details` render read-only; **no order/partner data** appears anywhere.
- [ ] Media resolves to time-bounded URLs scoped to the template's event (gate re-checked at mint time); storage keys never in any response; foreign-event/unresolved media dropped.
- [ ] External surface grants no workspace/event access and never satisfies `requireAuth`; no internal data/remarks/unrelated attendees reachable.
- [ ] Regeneration atomically replaces the access key, invalidates prior links, and records `attendee.access_key_regenerated`.
- [ ] A successful open records a **debounced** `attendee.briefing_opened` (≤1 per attendee per 30-min window) with `{guestlist_id, template_id}` and no secrets; `accessed_at`/`access_count` update every open.
- [ ] Rate-limit buckets enforce at their configured thresholds; the access key is never in the **API** request path or query (POST body only), the request-body `key` is redacted by default in structured app logs, and app logs use a non-secret diagnostic reference (`attendeeId`/fingerprint) — the clean `/b/{accessKey}` URL appearing in edge/CDN/browser/low-level access logs is accepted.
- [ ] Caching is split: static `apps/external` assets `Cache-Control: public, max-age=31536000, immutable`; the `/b/{accessKey}` document and the `POST /external/briefing/resolve` response `Cache-Control: no-store`; signed media keep their own expiry. The personalized briefing model is **not** HTTP-cached in 0037.
- [ ] Template selection happens **only** through `resolveBriefingTemplateForAttendee`; no scattered `briefing_template_id` reads; backend uses `active|archived` (no `draft`).
- [ ] The `0029` negative-schema guard (`apps/api/src/modules/attendees/attendees-schema.integration.test.ts`, which currently asserts the briefing columns/SDL do **not** exist) is updated: `access_key`/`accessed_at`/`access_count` are present on the table but the **access key is never exposed** in any read SDL/list/export (no `accessKey`/`access_key` field in attendee GraphQL output).

## Test Plan
- **Unit:** key format (`/^[A-Za-z0-9]{24}$/`) + CSPRNG generation + liveness; direct lookup (no hash); variable allow/deny + missing→empty; conditional ALL/ANY + hidden-branch omission; media kind/event/uploaded gating; resolved-model shape (no unresolved refs / storage keys / order-partner data / access key); fallback classification; seam returns. Name pure tests `*.test.ts`.
- **Integration (`*.integration.test.ts`):** end-to-end render via `POST /external/briefing/resolve`; every failure → generic unavailable; **isolation** (a key reaches only its attendee, no internal data, never satisfies `requireAuth`); issuance-at-create; existing-attendee generate/regenerate; the access key is never in the API request path/query (POST body only) and the full key is not in app logs (body `key` redacted, diagnostic ref used); activity actor/metadata + no secrets; rate-limit buckets. (`TEST_DATABASE_URL`.)
- **Frontend logic-only (`*.test.ts`):** typed-node mapping; state reducers; `/b/:accessKey` key-capture + `history.replaceState` scrub + POST-body call. No JSX render tests.
- **Manual:** open via link; Pending/Declined/archived/no-template states; regenerate & re-open; internal preview; path-vs-fragment landing.

## Implementation Phases
- **P1** on-attendee `access_key`/`accessed_at`/`access_count` + unique partial index; CSPRNG key generation + format check; issuance at create + generate/regenerate; `resolveBriefingContext` (direct lookup); `resolveBriefingTemplateForAttendee` seam.
- **P2** `briefing/render/*` bounded by `briefing_page` catalogs; fallback matrix + admin-alerts; internal preview.
- **P3** public `POST /external/briefing/resolve` + buckets + headers + origin carve-out; new `apps/external` app (`external.runsheet.events`) with the `/b/:accessKey` route (in-memory key, `history.replaceState`, POST body) + reserved `/a`/`/f`/`/o` prefixes; isolation tests.
- **P4** debounced activity; observability redaction (`key`); security review.
- **(Follow-up)** interactive downloadable items.

## Open Questions
_All resolved on `2026-06-25` (see Approval Record). Original tradeoffs are retained below so the decision trail stays visible._
- **OQ-C (RESOLVED → `/b/:accessKey`).** Browser-URL shape: path token `/b/:accessKey` (preferred, easier to share/debug) vs fragment `/b#{accessKey}` (lower server-log/referrer risk — the key never leaves the client). **Decision:** `/b/:accessKey` — the landing captures the key in memory, `history.replaceState` scrubs it, then calls `POST /external/briefing/resolve` with body `{ key }` (the key never enters the API path/query). The fragment `/b#{accessKey}` is retained as the documented lower-log-risk alternative an implementer may adopt if referrer/log risk is judged too high.
- **OQ-D (RESOLVED → standalone `apps/external` app).** Public surface is a new non-credentialed `apps/external` runtime app at `external.runsheet.events` (not an `apps/web` route group), starting with attendee briefings (`/b/:accessKey`); the sibling prefixes `/a`/`/f`/`/o` are reserved for future attendee/forms/order-partner surfaces in the same app. `0033` aligns to the same app (`/o`).
- **OQ-E (RESOLVED → key required at create; correction `2026-06-25`).** Issuance model = the access key is **required** and allocated for **every** attendee at create via a CSPRNG column default (generate-on-demand is **not** the model). **Decision:** `access_key` is `not null`; the create mutation retries the whole insert on the ≈2^-143 unique collision (service-layer retry; generation is the schema default). Surfacing the link in the create result is a later dashboard concern (task 08) and does not affect the issuance invariant — the key always exists. No backfill path (only relevant to old deployed data; none on this branch).
- **OQ-F (RESOLVED → regenerate).** Re-share UX = regenerate (returns a new link, invalidates prior). **Decision:** confirmed per `docs/domains/briefing-pages.md` — re-sharing regenerates the access key (new link returned; prior links die; regeneration-only invalidation).
- **OQ-G (RESOLVED → `system` + display-ID label).** Opens actor = `system` + display-ID label (recommended) vs add an `attendee` actor type to the enum. **Decision:** `attendee.briefing_opened` is recorded with `actor_type='system'` + an actor label (attendee display ID); no new `attendee` actor enum value is added.

## Rollout/Migration Notes
Additive attendee columns (`access_key` **not null** via CSPRNG default / `accessed_at` / `access_count`) + unique partial index `where deleted_at is null`; **no backfill** (every create/seed path populates the key; backfill would only matter for old deployed data, of which this feature branch has none — the migration baseline is regenerated rather than altered in place). **Update the `0029` negative-schema guard** `apps/api/src/modules/attendees/attendees-schema.integration.test.ts` (it currently asserts no `briefing_token_hash`/`briefing_last_opened_at`/`briefing_open_count` columns and no `briefingToken|briefingOpenCount|briefingCode` in the SDL): replace those expectations with the new columns `access_key`/`accessed_at`/`access_count` **present on the table but not exposed** in any read SDL/list/export, and assert the access key never appears in attendee GraphQL output. Activate `attendee.briefing_opened`/`attendee.access_key_regenerated`. Register `attendee.briefing.view`/`.manage` permission keys. Stand up the new non-credentialed `apps/external` app at `external.runsheet.events` for the `/b/:accessKey` surface (reserve `/a`/`/f`/`/o`). Mount `POST /external/briefing/resolve` with its own origin allowlist (the `external.runsheet.events` origin) + buckets; don't broaden dashboard CORS. Run `pnpm codegen`/`typecheck`/`test`/`test:integration`/`verify`. Depends on `0031`, `0029`, `0026`, `0004`. Seam is swappable by `0038`.

**Migration baseline (2026-06-25, `feature/briefing-page`, commit `5f2c471`).** The Drizzle migration chain was squashed to a single fresh baseline `0000_youthful_payback.sql` (the old `0004`–`0008` incremental chain was **replaced**, and the long-dropped `domain_events` table was removed from `apps/api` test `truncateAll`). **Fresh test/CI databases apply only `0000_youthful_payback.sql`** via `migrate()`. Any **long-lived** database that already applied the old `0004`–`0007` chain needs a **one-time baseline reconciliation** (mark `0000_youthful_payback` as already-applied in `drizzle.__drizzle_migrations`) before its next `migrate()`. This is expected for the feature branch and is **not a runtime code change**.
