# 10. Tests and acceptance

## Objective

Pull together the cross-cutting test suite and the final acceptance checklist for 0037 — unit,
integration, frontend-logic, and manual/visual QA against the design files — and verify every spec
acceptance criterion plus the design-specific criteria are met.

## Source files & docs

- Spec §"Acceptance Criteria" (17 items), §"Test Plan", §"Edge Cases".
- Design files for visual comparison:
  [`briefing.html`](../../designs/external/briefing/briefing.html),
  [`briefing.png`](../../designs/external/briefing/briefing.png),
  [`briefing.mobile.png`](../../designs/external/briefing/briefing.mobile.png).
- All prior tasks (01–09) — this task aggregates and fills gaps; most tests live with their tasks.
- Memory: integration suites need `TEST_DATABASE_URL` (disposable PG on port 55432) or they silently
  skip; Node 24 `check:gql` crashes — run `tsc`/`vitest` directly; verify a11y contrast **at rest**.

## Scope

1. **Unit (`*.test.ts`, pure):** key format/liveness; variable allow/deny + missing→empty;
   conditional `ALL`/`ANY` + hidden-branch omission + stale-id→false; media kind/event/uploaded gating;
   resolved-model shape (no unresolved refs, no storage keys, **no order/partner data**); fallback
   classification; seam returns; smart-block models (grouping, "All event days", quantity aggregation,
   empty→omit, missing→omit, notes); debounce window; redaction builder.
2. **Integration (`*.integration.test.ts`, `TEST_DATABASE_URL`):** end-to-end render for an Approved
   attendee; **every** failure condition → byte-identical generic `unavailable`; **isolation** (a key
   reaches only its attendee, exposes no internal data, never satisfies `requireAuth`); issuance at
   create; existing-attendee generate + regenerate; activity actor/metadata + no secrets;
   rate-limit buckets at thresholds; the **updated 0029 negative-schema guard** passes (access columns
   present; order/download absent; access key absent from SDL); preview parity with the public render;
   the API response + `/b/:accessKey` document are `no-store` while static assets are `immutable`, and
   app logs redact the body `key` (diagnostic ref used).
3. **Frontend logic-only (`*.test.ts`):** typed-node → component mapping; landing/state reducers
   (key-scrub, POST body set, state transitions); "Briefing access" state mapping + surfaced link.
   **No JSX render tests.**
4. **Manual + visual QA:** open via a real link; walk Pending/Declined/archived/no-template/rate-limited
   states; regenerate and re-open (old link dead); internal preview; path-vs-fragment landing. **Visual
   comparison** of the rendered page against `briefing.png` / `briefing.mobile.png` and the live
   `briefing.html` (desktop card shape/width/spacing/footer; mobile single-column; attendee-details
   description-list; assigned-items grouped list; button/file/callout/image treatments; absence of
   dashboard/profile styling). If Storybook stories exist for the app-local template renderer, run story
   tests as the automated visual proxy.

## Out of scope

- Implementing the features under test (tasks 02–09).
- Performance/load testing; cross-browser matrix beyond the design's mobile + desktop targets.

## Implementation notes

- Most tests are authored alongside their owning task; this task ensures coverage is complete and adds
  the cross-cutting isolation/enumeration/visual passes that don't belong to a single task.
- Run the full gate: `pnpm codegen && pnpm typecheck`, `pnpm test`,
  `TEST_DATABASE_URL=… pnpm test:integration`, `pnpm verify`, `pnpm ai:check`.

## Acceptance criteria — spec (must all hold)

- [ ] **Issuance invariant:** access key generated + stored directly at create; existing attendees not
      backfilled; any generated/regenerated link is surfaced and the key is a bearer secret (never
      logged, never in lists/exports). (OQ-E option a/b per task 01, invariant holds either way.)
- [ ] Valid access key for an Approved attendee renders the guestlist's `briefing_page` personalized to
      that attendee; `accessed_at` / `access_count` update.
- [ ] Pending/Declined, deleted attendee, archived/deleted event, deactivated workspace → identical
      generic "unavailable".
- [ ] No-template guestlist → "not published yet" (no alert).
- [ ] Archived/deleted/invalid linked template → generic "unavailable" + server warn/error +
      admin-alert; such content is **never** rendered.
- [ ] Missing/malformed request body `key`, or a key-generation/internal failure → **fails closed** to
      generic "unavailable" (no oracle, no stack/500).
- [ ] Variables resolve only from the `briefing_page` allow-list; off-catalog + missing → empty;
      conditional hidden branches absent from the payload.
- [ ] `assigned_items` / `attendee_details` (and `attendee_table`/`credential_summary`) render
      read-only; **no order/partner data anywhere**.
- [ ] Media resolves to time-bounded URLs scoped to the template's event (re-gated at mint); storage
      keys never in any response; foreign-event/unresolved media dropped.
- [ ] External surface grants no workspace/event access and never satisfies `requireAuth`; no internal
      data/remarks/unrelated attendees reachable.
- [ ] Regeneration atomically replaces the access key, invalidates prior links, records
      `attendee.access_key_regenerated`.
- [ ] Successful open records a **debounced** `attendee.briefing_opened` (≤1/attendee/30-min) with
      `{guestlist_id, template_id}` and no secrets; counters update every open.
- [ ] Rate-limit buckets enforce at thresholds; the access key is never in the **API** request path or
      query (POST body only); the body `key` is redacted by default in app logs and a non-secret
      diagnostic reference is used (the clean `/b/{accessKey}` URL in edge/CDN/access logs is accepted).
- [ ] Caching is split: static `apps/external` assets `public, max-age=31536000, immutable`; the
      `/b/{accessKey}` document + `POST /external/briefing/resolve` response `no-store`; signed media
      keep their own expiry; the personalized model is **not** HTTP-cached.
- [ ] Template selection happens **only** through `resolveBriefingTemplateForAttendee`; backend uses
      `active|archived` (no `draft`).
- [ ] The 0029 negative-schema guard is updated to reflect the now-present access columns; the access key is never exposed in the SDL.

## Acceptance criteria — design-specific (must all hold)

- [ ] Desktop: centered **white** content box, **max-width 720px**, configurable outer background,
      optional banner image, **"Powered by Runsheet" footer** — matches `briefing.png`.
- [ ] Mobile: single-column, mobile-first — matches `briefing.mobile.png`.
- [ ] Attendee details = description list (desktop label+value same row / mobile stacked), subtle
      `borderColor` separators, **normal text color only**, missing omitted, long values wrap; **empty
      → block omitted**.
- [ ] Assigned items = date-grouped with **"All event days"** bucket, fixed-width quantity alignment,
      group separators only, notes below name; **empty → block omitted**.
- [ ] Supported blocks (text/heading/callout/button/divider/link/email button/image/file-download)
      render per the design; callout info+warning tones; no dashboard/profile styling.
- [ ] **No QR; no inferred/global ticket CTA** — download buttons render **only** from explicit template
      button/file-download blocks, never inferred from assigned items or attendee state.

## Tests

- The suites in §Scope; final gate commands in §Implementation notes. CI green = unit + integration +
  frontend-logic + `verify` + `ai:check`, with the manual/visual checklist signed off against the
  three design files.

## Dependencies & order

- **Depends on:** all of 01–09. Land last (or incrementally, with each task carrying its own tests and
  this task closing the cross-cutting + visual gaps).
