# 0037 — External Attendee Briefing Page

## Status

approved

Approved by the human reviewer on `2026-06-25T15:52:18Z`: open questions OQ-C/OQ-E/OQ-F/OQ-G are resolved (see Approval Record) and implementation may proceed (P1 → P4). Not yet shipped.

## Approval Record

- Reviewer approval: the human reviewer explicitly approved the frozen decisions below (OQ-C/OQ-E/OQ-F/OQ-G, plus the previously-resolved OQ-D surface and the `attendee_details` block kind) and the promotion of this spec out of `draft`.
- Current branch: `feature/briefing-page`
- Local commit SHA: `10580992233d365e240bc7053858942f13081cd3`
- `origin/main` SHA: `10580992233d365e240bc7053858942f13081cd3`
- Approval date/time: `2026-06-25T15:52:18Z`
- Canonical spec path: `docs/specs/0037-external-briefing-page.md`
- Final status: `approved`
- Resolved decisions summary: **OQ-C** path token `/b/:code` (fragment `/b#<code>` retained as the documented lower-log-risk alternative); **OQ-D** public surface = new non-credentialed `apps/external` app (briefings first; portals/forms later, out of scope); **OQ-E** the raw link is returned **exactly once** — option (a) raw-link-in-create-result is preferred, option (b) generate-on-demand is the fallback if the create UX cannot safely surface a one-time value, and the final implementation call is made in **Phase 1** (contingent, not closed here); **OQ-F** re-share = rotate (new link once; prior links die; rotation-only invalidation); **OQ-G** `attendee.briefing_opened` actor = `system` + display-ID label (no new `attendee` actor enum value); **Attendee-details block** = new dedicated `attendee_details` block kind (option A; `attendee_table` `renderMode:'single_attendee_details'` fallback noted); reaffirmed exclusions — no order/partner data, no `briefing_pages` table, no QR, no generic multi-column layout block, no generic description-list block, no downloadable-item issuing.

## Context
A briefing page is a personalized, attendee-facing page rendered from a `briefing_page` template (`docs/domains/briefing-pages.md`). `0031` deferred all rendering. This spec adds the **first runtime renderer**: an external attendee opens a personalized briefing page via a secure per-attendee briefing code; the server resolves + renders the guestlist's selected briefing template against the attendee's allowed context.

The briefing access model is already canonical (`briefing-pages.md`, `attendees.md`): access lives on the attendee (`briefing_token_hash`, `briefing_last_opened_at`, `briefing_open_count`); the code is issued at attendee creation; raw codes are 24 base64url chars shown once and never persisted; **no time expiry** (rotation-only invalidation); render refuses Pending/Declined and refuses when the guestlist has no template. This spec implements that and establishes the runtime spine orders/email reuse.

## Goals
- Render one attendee's personalized `briefing_page` against allowed context only.
- Issue a per-attendee **briefing code** at creation; store `briefing_token_hash`; return the raw link **once** in the create result.
- Resolve variables, evaluate conditionals (hidden branches omitted server-side), expand dynamic blocks (`attendee_table`, `attendee_details`, `credential_summary`, `assigned_items`) **read-only**.
- Resolve `template_media` `file_id` to derived, time-bounded URLs; never expose storage keys.
- Mobile-first external surface reachable only with a valid code; never grants workspace/event access.
- Internal preview for authorized members; rotate (and thereby revoke) a code; "regenerate & copy link".
- Fail safely; archived/deleted/invalid templates never render; clear "not published yet" fallback.

## Non-Goals / Out of Scope
- Email/order rendering (`attendee_email`/`order_email`/`order_page`).
- **Automated link delivery** (briefing email is not MVP; distribution is manual copy-link).
- **Interactive downloadable items (download = issue):** items render **read-only**; the download/issue mechanic (lazy `downloadable_item_file`, `assigned_items.download_file_id`, `issue_source='briefing_page_download'`, `assigned_item.downloaded`/`issued`) is a **follow-up** reusing seams `0035` reserved.
- **Order/partner context.** Not loaded in 0037 (future seam; 0039). The bounded bag excludes order/partner data even for order-sourced attendees.
- **Template assignment / segments / event defaults.** Resolution is `attendee → guestlist → briefing_template_id` only, through a single seam 0038 swaps. **No event default pre-0038.**
- A `briefing_pages` table or separate access record; new external/partner actor type.
- Related-attendee visibility, multi-language briefing.
- **No QR codes; no generic multi-column layout block; no generic description-list block.** Briefing links are shared as URLs only (no QR). The design's "Attendee details" is the dedicated `attendee_details` smart block (§Rendering Behavior) — there is no generic description-list or multi-column primitive.
- **`apps/external` beyond briefings.** 0037 creates `apps/external` and ships **only** the attendee briefing surface; partner order portals and public forms are future surfaces in the same app, out of scope here.

## Product Docs Consulted
`docs/product/vision.md`, `docs/product/mvp.md` (briefing as future runtime; manual distribution).

## Domain Docs Consulted
`docs/domains/briefing-pages.md`, `docs/domains/attendees.md`, `docs/domains/templates.md`, `docs/domains/files.md`, `docs/domains/activity.md`, `docs/specs/0033-external-order-portal.md`.

## Decisions Applied
- **On-attendee briefing code (canonical).** Add `briefing_token_hash` varchar(24), `briefing_last_opened_at`, `briefing_open_count` to `attendees`. No separate table. Reuse `packages/auth/src/hashing/invitation-token.ts` (`generateInvitationToken`/`hashInvitationToken`/`isInvitationTokenFormat`, `/^[A-Za-z0-9_-]{24}$/`). The stored hash is the **first 24 base64url chars** of `HMAC-SHA256(raw, TOKEN_SECRET)` (`hashInvitationToken` truncation), a value **distinct from** the 24-char raw code, stored in `varchar(24)`.
- **Issuance semantics (clarified).** "Issued at creation" = a code is generated and its hash stored at attendee create, and the **raw link is returned once** in the create mutation result (preferred — option a). If the create flow cannot surface it, fall back to on-demand issuance (option b). **Existing attendees are not hash-backfilled** (a stored hash with no retained raw is unusable); `briefing_token_hash` stays null until the member triggers "Generate briefing link," which issues a code returned once. Re-sharing later = **rotate** (new code returned once; prior links die).
- **No time expiry; rotation-only invalidation** (`briefing-pages.md`).
- **Enumeration-safe resolution.** Bad/unknown/rotated code, Pending/Declined, deleted attendee, archived/deleted event, deactivated workspace → one generic "unavailable" (mirror `apps/api/src/modules/invitations/queries/invitation-by-token.ts`).
- **Single resolver seam.** `resolveBriefingTemplateForAttendee(attendee)` is the **only** place template selection happens — no scattered reads of `guestlists.briefing_template_id`. MVP body reads the column; 0038 replaces **only** this seam.
- **Server-side resolution → safe resolved model.** Resolve variables, evaluate conditionals (hidden branches **omitted server-side**), expand dynamic blocks read-only, mint media URLs; the public client renders typed nodes only (no `dangerouslySetInnerHTML`). Re-run the `content-validation.ts` entry point (`validateTemplateContent`, exact export confirmed at implementation) against `briefing_page` at render and bound reads to the `briefing_page` allowlists (`packages/validation/src/templates/*`).
- **Render gates (canonical).** Reject Pending/Declined; reject no-template guestlist; never render cross-event, wrong-type, **archived**, or **deleted** templates.
- **Status terms.** Backend template status is `active|archived` only — **no `draft`**; any UI "Draft" is a UI-only unsaved state, not used here.
- **Items read-only.** `assigned_items` shows attendee-visible items; no download/issue in 0037.
- **Activity actor.** `attendee.briefing_opened` recorded as `actor_type='system'` + actor label (attendee display ID) — the activity enum is `user|system` only. Adding an `attendee` actor type is deferred (OQ-G).
- **No new RBAC for external access** (briefing code only). Internal preview/manage use new event-scoped keys `attendee.briefing.view`/`attendee.briefing.manage`; template CRUD uses existing `event.templates.manage` (there is no `event.templates.view`).

## Concepts / Terminology
**Briefing code** (product) / **`briefing_token_hash`** (data). **Briefing link** (URL carrying the raw code). **Resolved render model** (fully-resolved tree: no unresolved variables, conditionals evaluated, media as `{url,expiresAt}`, dynamic blocks expanded). **Allowed context** (0037): event, event dates, guestlist, attendee, attendee custom-field values, assigned items (+item/category), template media — **never** workspace-internal data, remarks/notes, unrelated attendees, **or order/partner data**.

## User Flows
1. **Create → issue.** Member creates an attendee → code generated, hash stored, **raw link returned once** in the result.
2. **Generate/regenerate link.** Member opens an attendee → "Generate / Regenerate briefing link" (`attendee.briefing.manage`) → issues (existing attendee) or **rotates** (returns new raw link once, invalidates prior). Hidden/disabled when the guestlist has no template.
3. **Attendee opens.** Open `/b/:code` → landing scrubs code (in-memory, `history.replaceState`) → `GET /api/briefing` with `x-briefing-code` → resolved model → mobile-first render.
4. **Internal preview.** `attendee.briefing.view` → same render path, labeled internal preview, no code required.
5. **Fallbacks.** No template → "not published yet"; bad code / misconfigured template → generic "unavailable."

## Access Model
Credential = briefing code only; resolved scope `{attendeeId,eventId,workspaceId,guestlistId}` never satisfies `requireAuth`.
```
resolveBriefingContext(repos, rawCode, secret):
  if !isInvitationTokenFormat(rawCode): return UNAVAILABLE       # pre-DB; invalid bucket counts here
  a = repos.attendees.findByBriefingTokenHash(hashInvitationToken(rawCode, secret))   # unique index
  if !a or a.deletedAt or a.status in (pending, declined): return UNAVAILABLE
  ev = repos.events.findById(a.eventId)
  if !ev or ev.deletedAt or ev.status=='archived': return UNAVAILABLE
  ws = repos.workspaces.findById(a.workspaceId)
  if !ws or ws.deactivatedAt: return UNAVAILABLE
  repos.attendees.touchBriefingOpened(a.id)                      # last_opened_at + open_count; activity debounced
  return { attendeeId:a.id, eventId:a.eventId, workspaceId:a.workspaceId, guestlistId:a.guestlistId }
```
Leakage controls (mirror `0033`): code never in API path; scrubbed from the URL; in-memory only; redact `x-briefing-code`/`referer`/code-hash in observability.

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
- **Dynamic blocks** (`attendee_table`, `attendee_details`, `credential_summary`, `assigned_items`) expand **read-only** per `block-configs.ts`. **`attendee_details` is a new dynamic block kind this spec adds** — a single-attendee **description list** (selected attendee fields + custom-field values, rendered as `<dl>`), semantically distinct from the multi-attendee `attendee_table` (guestlist row-per-attendee table); it is the block the external design features (fallback if a new kind's blast radius is too large: an `attendee_table` `renderMode:'single_attendee_details'`). No download/issue.
- **Conditionals** (`ALL`/`ANY` over `condition-catalog.ts`: `attendee.status/source`, `attendee.customField.*`, `assignedItems.item/category`, `guestlist.id`) evaluated server-side; **hidden subtrees omitted from output**; stale id → false. (`segment` becomes an evaluable source once 0038C lands.)
- **Images/files** resolve `file_id` via Files domain (kind `template_media`, uploaded, not deleted, **same event**); mint derived time-bounded URL (reuse `apps/api/src/modules/files/resolvers.ts` presign + `WeakMap` cache); unresolved/foreign-event → node dropped; **storage keys never in the model**. Event image via `events.image_file_id`.
- **Sanitization.** No raw HTML in the pipeline: structured JSON, plain text, closed mark enum, hrefs pass `isSafeHref` at persist + re-checked at render. Client renders typed nodes (no `dangerouslySetInnerHTML`). Responses: `Cache-Control: no-store`, `Referrer-Policy: no-referrer`.

## Fallback / Failure Behavior
| Condition | Viewer | Logged / alert |
|---|---|---|
| Bad/unknown/rotated code; Pending/Declined; deleted attendee; archived/deleted event; deactivated workspace | Generic "unavailable" (identical) | invalid bucket / debug; no alert |
| No template (seam → NO_TEMPLATE) | "Briefing isn't published yet"; dashboard hides link entry point | info; no alert |
| Linked template archived/deleted | Generic "unavailable" (never renders archived/deleted) | **warn + admin-alert** |
| Template content invalid | Generic "unavailable" | **error + admin-alert** |
| Required variable missing | renders blank | debug counter (no PII) |
| Media unresolved/foreign-event | renders without asset | debug (`file_id` only) |
| Conditional references stale id | branch hidden | none |
| Missing/malformed `x-briefing-code` header (no header, wrong content-type) | Generic "unavailable" (no distinct error oracle) | invalid bucket; no alert |
| `TOKEN_SECRET` missing / HMAC throws / unhandled internal error | Generic "unavailable" (**fail-closed**; never 500 with a stack, never bypass) | **error + admin-alert** |

**"admin-alert" defined.** An admin-alert is a server-side `error`/`warn` log on a **misconfiguration** path (linked template archived/deleted/invalid; secret/HMAC failure) carrying only non-secret ids (`templateId`/`attendeeId`/`eventId`). It is **never** reachable from the generic-unavailable enumeration path (bad/unknown/rotated code), so probing rotated codes cannot trigger alerts. Routed to the existing observability/alerting channel; no raw code/hash/URL ever included.

## Data Model Changes
- `attendees` (extend): `briefing_token_hash` varchar(24) nullable (24 base64url chars; distinct from the raw code) + **unique partial index** `where briefing_token_hash is not null and deleted_at is null`. A collision is astronomically unlikely (~144 bits); the unique index makes any collision a hard insert failure that is retried at issuance/rotation (never silently overwritten). Plus `briefing_last_opened_at` timestamptz nullable; `briefing_open_count` integer not null default 0.
- No new tables. Reserved/unused in 0037: `assigned_items.{issue_source='briefing_page_download', download_file_id, issued_by_actor_type='partner_contact'}` (download follow-up; `issued_by_actor_type` is the `0035` column name).
- Migrations authored later via `drizzle-kit generate` (no migration in this spec).

## API or Handler Changes
1. **Issuance at create** (extend `0029` create path): generate code, store hash, return raw link **once**. No hash backfill for existing attendees.
2. **`generateBriefingLink(attendeeId)` / `rotateBriefingCode(attendeeId)`** mutations (`attendee.briefing.manage`): issue-or-rotate, return new raw link once, invalidate prior link, record `attendee.briefing_code_rotated` on rotation.
3. **Internal preview query** (`attendee.briefing.view`): resolved model via the same path, labeled.
4. **Public `GET /api/briefing`** (dedicated REST; model `apps/api/src/modules/email/routes/unsubscribe.ts`): `x-briefing-code` header → resolve context → seam → build model → `200 {state:'ok',model}` | `200 {state:'unavailable'|'no_template'}` (enumeration-safe) | `429 {code:'RATE_LIMITED'}`. A **missing/malformed header collapses to the same `200 {state:'unavailable'}`** (no distinct shape → no oracle), and any unhandled error fails closed to `unavailable` (never a 500 with detail). Headers `Cache-Control: no-store`, `Referrer-Policy: no-referrer`, `Vary: Origin`. Own origin carve-out in `build-app.ts` `onRequest`; do **not** touch dashboard CSRF/cookie CORS.
5. **Rate-limit buckets** (mirror `0033`): per-IP `BRIEFING_IP_RATE_LIMIT_PER_MINUTE` (~60), per attendee/hash `BRIEFING_CODE_RATE_LIMIT_PER_MINUTE` (~30), invalid-code/IP/hour `BRIEFING_INVALID_CODE_ATTEMPTS_PER_IP_PER_HOUR` (~60), counted pre-lookup.

**Public transport (concrete; final choice = OQ-C).** Preferred: public URL `/b/:code` → dedicated no-subresource landing that sets `Referrer-Policy: no-referrer` + `Cache-Control: no-store`, keeps the code in memory, `history.replaceState` to strip it, then calls `GET /api/briefing` with `x-briefing-code`. Lower-risk alternative: fragment `/b#<code>` (code never enters the request path/logs). **Surface (OQ-D — RESOLVED):** a **new non-credentialed `apps/external` app** (no urql/cookies) using `@runsheet/ui` — the runtime home for public/personal-link surfaces, **starting with attendee briefings** and structured so partner order portals + public forms can be added later (out of scope here). `0033`'s order portal lives in the same app.

## Permissions
- **External:** none (briefing code only); never grants workspace/event access.
- **Internal (event-scoped, new keys this spec registers in `operational-event-permissions`/permission constants):** `attendee.briefing.view` (preview), `attendee.briefing.manage` (generate/rotate). Template CRUD uses existing `event.templates.manage`. **No `event.templates.view`** is referenced (it doesn't exist).

## Activity Log
- `attendee.briefing_opened` — on successful render; actor `system` + label (display ID); target `attendee`; **metadata `{guestlist_id, template_id}` only**; **debounced** — at most one `attendee.briefing_opened` per attendee per **30-minute window** (keyed off `briefing_last_opened_at`), so refetches/polling don't spam the feed; `briefing_last_opened_at`/`briefing_open_count` still update on **every** open.
- `attendee.briefing_code_rotated` — on rotation; actor = user; metadata `{}`.
- Never in metadata/logs/exports: raw code, hash, briefing URL, signed media URLs (denylist already rejects `/token/i`,`/hash/i`,`/url$/i`,`/storage_key/i`). No attendee PII. Access-denied not recorded in MVP (no canonical string).

## File Handling
`template_media` event-scoped → derived time-bounded URLs at render; event image via `events.image_file_id`; storage keys never returned; no `downloadable_item_file` generation in 0037.

## Token/Code Handling
24 base64url chars, hashed to `attendees.briefing_token_hash`; shown once at issuance/rotation; never persisted raw/logged. Liveness: attendee live + Approved, event not archived/deleted, workspace active. Rotation is the only invalidation (no time expiry).

## Validation Rules
Valid code resolving to a live Approved attendee in a live event/workspace, else generic unavailable; render context bounded to `briefing_page` allowlists; media validated (kind/event/uploaded) before URL minting; internal preview/rotation = event-scoped permission checks.

## State Transitions
Create → code issued (hash stored, raw returned once). Existing attendee → code issued on first "Generate link." Rotate → hash replaced, prior links dead. Pending→Approved enables render; →Declined disables. No expiry transition. Rendering is on-demand (no briefing-page record states).

Rotation is a **single-column atomic update** (last-writer-wins); an open racing a rotation resolves to exactly one of {old-invalid, new-valid}, never a partial state. Create-time issuance always stores the hash **regardless of whether the guestlist has a template** (the hash is inert without a resolvable template); the link is surfaced later via Generate/Regenerate once a template exists.

## Security & Privacy
Per `briefing-pages.md` §"Security Rules": never render without a valid code or preview permission; never cross-event/wrong-type; never expose workspace-only data, unrelated attendees, remarks; never store/expose raw codes/hashes/file URLs/storage keys; rotation invalidates old links. Plus enumeration-safe failures, rate-limit buckets, no-store/no-referrer, in-memory-only client token, observability redaction.

## UI Notes
- **Attendee detail** "Briefing access" area: status (link active / not published yet), "Generate/Regenerate briefing link" (`attendee.briefing.manage`; shows raw link once with an "invalidates previous links" warning), "Preview briefing" (`attendee.briefing.view`), last-opened/open-count.
- **Guestlist settings** keeps briefing-template selection; when unset, attendee briefing entry points are hidden/disabled.
- **External page** (`apps/external`, mobile-first 320–414): typed-node renderer over `@runsheet/ui` (shared with the dashboard internal preview; `apps/external` never imports dashboard chrome/auth/session); loading/unavailable/not-published/rate-limited states; no dashboard chrome; i18n keys + tokens only.

## Edge Cases
Rotated code → old link unavailable. Template detached → "not published yet". Attendee moved to a different guestlist → resolves the new guestlist's template (code unchanged); **moved into a no-template guestlist → "not published yet"; moved into an archived-template guestlist → "unavailable" + admin-alert** (a previously-live link can go dark after an unrelated move — expected). Declined after prior open → subsequent opens unavailable. Template archived while live → unavailable + admin-alert. Same template, two attendees → independent personalized renders; hidden branches never cross-leak. Event archived/workspace deactivated → unavailable. Media deleted/replaced between bag-load and URL-mint → the kind/event/uploaded/not-deleted gate is **re-checked at mint time**, so a concurrent delete drops the node rather than leaking a stale signed URL. Existing attendee never issued → no link until "Generate link."

## Acceptance Criteria
- [ ] **Issuance invariant:** at attendee creation a code is generated and `briefing_token_hash` stored; existing attendees are **not** hash-backfilled (link only via "Generate link"); whenever a link is issued or rotated the raw link is returned **exactly once** and is never re-readable.
- [ ] **(OQ-E)** If create-time return (option a) is chosen, the create result surfaces the raw link once; otherwise the link is surfaced on first "Generate link." (Either way the invariant above holds.)
- [ ] A valid code for an Approved attendee renders the guestlist's `briefing_page` personalized to that attendee; `briefing_last_opened_at`/`briefing_open_count` update.
- [ ] Pending/Declined, deleted attendee, archived/deleted event, deactivated workspace → identical generic "unavailable".
- [ ] No-template guestlist → "not published yet" (no alert).
- [ ] Archived/deleted/invalid linked template → generic "unavailable" + server warn/error + admin-alert; archived/deleted/invalid content is **never** rendered.
- [ ] Missing/malformed `x-briefing-code`, or a `TOKEN_SECRET`/HMAC failure, **fails closed** to generic "unavailable" (no distinct error oracle, no stack/500).
- [ ] Variables resolve only from the `briefing_page` allowlist; off-catalog and missing → empty (no error); conditional hidden branches absent from the response payload.
- [ ] `assigned_items`/`attendee_table`/`attendee_details`/`credential_summary` render read-only; **no order/partner data** appears anywhere.
- [ ] Media resolves to time-bounded URLs scoped to the template's event (gate re-checked at mint time); storage keys never in any response; foreign-event/unresolved media dropped.
- [ ] External surface grants no workspace/event access and never satisfies `requireAuth`; no internal data/remarks/unrelated attendees reachable.
- [ ] Rotation atomically replaces the hash, invalidates prior links, and records `attendee.briefing_code_rotated`.
- [ ] A successful open records a **debounced** `attendee.briefing_opened` (≤1 per attendee per 30-min window) with `{guestlist_id, template_id}` and no secrets; `briefing_last_opened_at`/`briefing_open_count` update every open.
- [ ] Rate-limit buckets enforce at their configured thresholds; responses carry `no-store` + `no-referrer`; code never appears in the API request path or logs.
- [ ] Template selection happens **only** through `resolveBriefingTemplateForAttendee`; no scattered `briefing_template_id` reads; backend uses `active|archived` (no `draft`).
- [ ] The `0029` negative-schema guard (`apps/api/src/modules/attendees/attendees-schema.integration.test.ts`, which currently asserts these columns/SDL do **not** exist) is updated to reflect the now-present briefing columns/SDL.

## Test Plan
- **Unit:** code format/hash/liveness; variable allow/deny + missing→empty; conditional ALL/ANY + hidden-branch omission; media kind/event/uploaded gating; resolved-model shape (no unresolved refs / storage keys / order-partner data); fallback classification; seam returns. Name pure tests `*.test.ts`.
- **Integration (`*.integration.test.ts`):** end-to-end render; every failure → generic unavailable; **isolation** (code reaches only its attendee, no internal data, never satisfies `requireAuth`); issuance-at-create returns once; existing-attendee generate/rotate; activity actor/metadata + no secrets; rate-limit buckets. (`TEST_DATABASE_URL`.)
- **Frontend logic-only (`*.test.ts`):** typed-node mapping; state reducers. No JSX render tests.
- **Manual:** open via link; Pending/Declined/archived/no-template states; rotate & re-open; internal preview; path-vs-fragment landing.

## Implementation Phases
- **P1** on-attendee columns + unique hash index; issuance at create (raw once) + generate/rotate; `resolveBriefingContext`; `resolveBriefingTemplateForAttendee` seam.
- **P2** `briefing/render/*` bounded by `briefing_page` catalogs; fallback matrix + admin-alerts; internal preview.
- **P3** public `/api/briefing` + buckets + headers + origin carve-out; new `apps/external` app with the `/b/:code` route (in-memory token, `replaceState`); isolation tests.
- **P4** debounced activity; observability redaction; security review.
- **(Follow-up)** interactive downloadable items.

## Open Questions
_All resolved on `2026-06-25` (see Approval Record). Original tradeoffs are retained below so the decision trail stays visible._
- **OQ-C (RESOLVED → `/b/:code`).** Path token `/b/:code` (preferred, easier to share/debug) vs fragment `/b#<code>` (lower server-log/referrer risk). **Decision:** `/b/:code` — the landing scrubs the code (`history.replaceState`), keeps it in memory, then calls `GET /api/briefing` with `x-briefing-code`. The fragment `/b#<code>` is retained as the documented lower-log-risk alternative an implementer may adopt if referrer/log risk is judged too high.
- **OQ-D (RESOLVED → standalone `apps/external` app).** Public surface is a new non-credentialed `apps/external` runtime app (not an `apps/web` route group), starting with attendee briefings; partner order portals + public forms are future surfaces in the same app. `0033` aligns to the same app.
- **OQ-E (RESOLVED → option (a) preferred, contingent; option (b) fallback).** Issuance return = raw-once-in-create-result (preferred, option a) vs store-and-only-show-on-demand (option b). **Decision (final implementation call made in Phase 1):** prefer option (a) — return the raw link once in the create result; if the attendee-create UX (`apps/api/src/modules/attendees/mutations/*` + the dashboard create flow) cannot safely surface a one-time value, fall back to option (b) generate-on-demand via "Generate link". The issuance invariant holds either way (raw returned exactly once, never re-readable; existing attendees not hash-backfilled). Not closed here.
- **OQ-F (RESOLVED → rotate).** Re-share UX = rotate (returns new link once, invalidates prior). **Decision:** confirmed per `docs/domains/briefing-pages.md` — re-sharing rotates the code (new raw link returned once; prior links die; rotation-only invalidation).
- **OQ-G (RESOLVED → `system` + display-ID label).** Opens actor = `system` + display-ID label (recommended) vs add an `attendee` actor type to the enum. **Decision:** `attendee.briefing_opened` is recorded with `actor_type='system'` + an actor label (attendee display ID); no new `attendee` actor enum value is added.

## Rollout/Migration Notes
Additive attendee columns + unique partial hash index; **no hash backfill**. **Update the `0029` negative-schema guard** `apps/api/src/modules/attendees/attendees-schema.integration.test.ts` (it currently asserts no `briefing_token_hash`/`briefing_last_opened_at`/`briefing_open_count` columns and no `briefingToken|briefingOpenCount|briefingCode` in the SDL — all now present). Activate `attendee.briefing_opened`/`attendee.briefing_code_rotated`. Register `attendee.briefing.view`/`.manage` permission keys. Stand up the new non-credentialed `apps/external` app for the `/b/:code` surface. Mount `/api/briefing` with its own origin allowlist (the `apps/external` origin) + buckets; don't broaden dashboard CORS. Run `pnpm codegen`/`typecheck`/`test`/`test:integration`/`verify`. Depends on `0031`, `0029`, `0026`, `0004`. Seam is swappable by `0038`.
