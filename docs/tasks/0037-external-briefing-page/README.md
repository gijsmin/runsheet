# 0037 External Attendee Briefing Page — Tasks

Status: **planned** — implementation gated on task **01** (spec alignment + Approval Record).

## Spec

[`docs/specs/0037-external-briefing-page.md`](../../specs/0037-external-briefing-page.md) — Status: **approved** (amended 2026-06-25 → access-key model).

> **Implementation gate:** Tasks 02+ may only begin once task **01** lands the required spec edits
> (surface = `apps/external`, OQ-C…OQ-G resolutions, attendee-details block decision) **and** an
> Approval Record is added to the spec. The task-planner does not plan implementation from an
> unstable spec; these tasks assume task 01 closes the open questions first.

## Overview

`0031` shipped the template **editor** and deferred **all** rendering. `0037` adds the **first runtime
renderer**: an external attendee opens a personalized briefing page via a secure per-attendee
**external access key**; the server resolves + renders the guestlist's selected `briefing_page` template
against that attendee's allowed context only, and a non-credentialed public app renders the
fully-resolved typed model.

This task set delivers:

- **Data + issuance** — on-attendee external-access columns (`access_key`, `accessed_at`,
  `access_count`), unique partial index, access-key issuance at create (link surfaced),
  generate/regenerate. New `@runsheet/auth` access-key helper (CSPRNG, 24 `[A-Za-z0-9]` chars; **not**
  the base64url invitation-token hashing module; the key is stored directly, not hashed).
- **Access + security** — a public `POST /external/briefing/resolve` endpoint (access key in the JSON
  body `{ key }`), enumeration-safe resolution mirroring `invitation-by-token.ts`, rate-limit buckets,
  own-origin carve-out, no-store/no-referrer, fail-closed behavior, **no `requireAuth`**.
- **Resolution + render model** — a single `resolveBriefingTemplateForAttendee` seam, a bounded
  `BriefingData` bag, server-side variable/conditional resolution, dynamic-block expansion, and
  `template_media` URL minting — producing a safe typed render model (no raw HTML).
- **Smart blocks** — a read-only **Attendee details** smart block (new `attendee_details` block kind,
  description-list layout) and the existing **Assigned items** block (date-grouped, read-only).
- **External app** — a **new `apps/external`** runtime app at `external.runsheet.events` (the home of
  public/personal-link surfaces; briefings first) with the `/b/:accessKey` route and a shared
  typed-node renderer.
- **Internal preview + dashboard actions** — preview, generate/regenerate-link UI, and event-scoped
  permissions.
- **Activity + observability** — debounced open tracking, regeneration logging, redaction, admin-alerts.
- **Tests + acceptance** — unit, integration, frontend-logic, manual QA, and the acceptance checklist.

## Core decisions (frozen for these tasks; ratified in task 01)

- **`apps/external` is the new external runtime app** for public / personal-link surfaces. It **starts
  with attendee briefings**. It must be structured so **partner order portals and public forms** can
  be added later — but those are **out of scope** for 0037. This **overrides** spec OQ-D (which
  recommended an `apps/web` route group); task 01 carries the spec edit.
- **Route `/b/:accessKey`** (OQ-C): landing captures the key, scrubs it from the URL
  (`history.replaceState`), keeps it in memory, calls `POST /external/briefing/resolve` with body
  `{ key }`. Fragment `/b#<accessKey>` is the documented lower-log-risk alternative.
- **Issuance** — option (a) surface-link-in-create-result is **recommended**; option (b)
  generate-on-demand is the fallback if the create UX can't surface the link. **Final call made in task
  01.** The access key is **stored directly** as a bearer secret (full key not logged — body `key`
  redacted by default; never in lists / exports); existing attendees are **not** backfilled; re-share =
  **regenerate**.
- **Opens activity actor** = `system` + display-ID label (OQ-G); no new actor enum value.
- **Attendee details** = a **new dedicated `attendee_details` block kind** (preferred). A description
  list is semantically distinct from the existing multi-attendee `attendee_table`. Fallback: extend
  `attendee_table` with `renderMode: "single_attendee_details"`. **No generic description-list block.**
- **App-local typed-node renderer** in `apps/external` (un-shared from `@runsheet/ui` on `2026-06-26`;
  external is its only consumer — see spec Approval Record). `apps/external` never imports dashboard
  chrome/auth/session code; the deferred dashboard preview (task 08) is not implemented.
- **No `briefing_pages` table.** Pages render on demand. **No order/partner data is loaded** anywhere
  in 0037, even for order-sourced attendees.

## Design references

Design source: [`docs/designs/external/briefing/`](../../designs/external/briefing/). **Every frontend
task must validate its UI against these files**, matching them (or intentionally diverging only where
this plan says so — e.g. normal-text-color-only smart blocks because the renderer has no muted color).

- [`docs/designs/external/briefing/briefing.html`](../../designs/external/briefing/briefing.html) —
  **compiled SPA bundle (~1.4 MB)**; the design lives in an embedded JS bundle, **not** hand-readable
  CSS. Open it in a browser to see the live design; do not try to read it as plain CSS.
- [`docs/designs/external/briefing/briefing.png`](../../designs/external/briefing/briefing.png) —
  desktop.
- [`docs/designs/external/briefing/briefing.mobile.png`](../../designs/external/briefing/briefing.mobile.png)
  — mobile.

Per-task references — **05:** all three (attendee-details + assigned-items layout); **06:** all three
(shell states); **07:** all three (full render); **08:** desktop + mobile (internal preview parity +
attendee-detail "Briefing access" area); **10:** all three (visual QA).

## Task order

| # | Task file | Layer | Purpose | Dependencies |
|---|---|---|---|---|
| 01 | [01-spec-alignment-and-open-decisions.md](01-spec-alignment-and-open-decisions.md) | docs | Reconcile surface → `apps/external`; close OQ-C…OQ-G; block decision; spec edit + Approval Record | — |
| 02 | [02-data-model-and-token-issuance.md](02-data-model-and-token-issuance.md) | backend + db | Attendee external-access columns, unique index, issuance/regenerate, guard update | 01 |
| 03 | [03-api-access-and-security.md](03-api-access-and-security.md) | backend | Public `POST /external/briefing/resolve`, `resolveBriefingContext`, buckets, headers, origin carve-out | 02 |
| 04 | [04-template-resolution-and-render-model.md](04-template-resolution-and-render-model.md) | backend | `resolveBriefingTemplateForAttendee` seam + `briefing/render/` + bounded model | 02 |
| 05 | [05-smart-blocks.md](05-smart-blocks.md) | shared + backend + frontend | `attendee_details` + `assigned_items` resolved models + editor insert menu | 04 |
| 06 | [06-external-app-shell.md](06-external-app-shell.md) | frontend | Scaffold `apps/external`; `/b/:accessKey`; landing + states | 03 |
| 07 | [07-external-renderer-and-design-implementation.md](07-external-renderer-and-design-implementation.md) | frontend | Shared typed-node renderer matching the design | 05, 06 |
| 08 | [08-internal-preview-and-dashboard-actions.md](08-internal-preview-and-dashboard-actions.md) | backend + frontend | Internal preview + "Briefing access" UI + permissions | 04, 05, 07 |
| 09 | [09-activity-observability-and-audit.md](09-activity-observability-and-audit.md) | backend | Debounced opens, regeneration log, redaction, admin-alerts | 03, 04 |
| 10 | [10-tests-and-acceptance.md](10-tests-and-acceptance.md) | all | Unit + integration + frontend-logic + manual QA + acceptance checklist | all |

## Dependency graph

```
01 ─► 02 ─┬─► 03 ─┬─► 06 ─► 07 ─► 08
          │       └─► 09
          └─► 04 ─┴─► 05 ─► 07
                  └─► 08
                       all ─► 10
```

## Suggested implementation sequence

1. **01** Ratify decisions; edit spec 0037; add Approval Record (gate for everything else).
2. **02** Attendee columns + unique partial index + issuance/regenerate + guard update.
3. **03 / 04** Public endpoint + access resolution **and** template seam + render model (parallelizable
   after 02; 04 has no dependency on 03).
4. **05** Smart-block resolved models + editor insert menu (after 04).
5. **06** Scaffold `apps/external` + `/b/:accessKey` landing/states (after 03).
6. **07** Shared typed-node renderer + design implementation (after 05 + 06).
7. **08** Internal preview + dashboard "Briefing access" actions (after 04, 05, 07).
8. **09** Debounced activity + observability redaction (after 03, 04).
9. **10** Tests + acceptance + visual QA (after all).

## Cross-spec dependencies

- **0031 (Event Templates):** owns `templates` table, `template_status` (`active`/`archived`, no
  `draft`), `template_type`, `style_configuration`, the shared validation catalogs
  (`packages/validation/src/templates/*`), `template_media` kind, and `event.templates.manage`. This
  spec consumes them and adds the runtime renderer + the new `attendee_details` block.
- **0029 (Attendees / custom fields / item assignment):** owns the attendee create path (extended here
  for issuance), custom-field values, and the **negative-schema guard**
  (`apps/api/src/modules/attendees/attendees-schema.integration.test.ts`) that tasks 02/03/10 update.
- **0026 (Guestlists):** owns `guestlists.briefing_template_id` (the MVP resolution source).
- **0004 (Files):** owns `template_media` + presign/URL minting reused by the renderer.
- **0033 (External Order Portal):** **security parallel** — token-only access, enumeration-safe
  failures, dedicated origin allowlist + rate-limit buckets, no broadening of dashboard CORS. Mirror,
  do not couple.
- **0035 (Check-in & item issuing):** **reserved download seams** — `assigned_items.download_file_id`,
  `issue_source='briefing_page_download'`, `issued_by_actor_type='partner_contact'`. **Not used in
  0037**; download = issue is a follow-up.
- **0038 (Template assignment / segments):** swaps **only** the body of
  `resolveBriefingTemplateForAttendee`. Keep that seam the single point of template selection.
- **0032/0033 (Partner orders):** future order/partner context; **excluded from 0037**.

## Out of scope (global)

Email/order rendering (`attendee_email`/`order_email`/`order_page`) · automated link delivery (manual
copy-link only) · interactive downloadable items (download = issue) · **order/partner context of any
kind** · template assignment / segments / event-default templates (single seam only; no event default
pre-0038) · a `briefing_pages` table or separate access record · a new external/partner actor type ·
related-attendee visibility · multi-language briefing · **generic multi-column layout** · **arbitrary
generic description-list block** · **QR code** · attendee editing · partner-portal management · order
flows · accommodation flows · forms · login/account UI · profile/avatar UI.

## Risks / sequencing notes

- **Migrations write-fenced.** Task 02's columns + the **partial unique index**
  (`where access_key is not null and deleted_at is null`) need
  `drizzle-kit generate --custom`; the SQL body is authored by the **user**, not the agent. `db:check`
  is chain-only and won't catch live drift.
- **`access_key` is `varchar(24)`** — exactly 24 alphanumeric (`[A-Za-z0-9]`) chars, the access key
  **stored directly** as a bearer secret (no hash/HMAC; `TOKEN_SECRET` is not used for access keys). Do
  **not** widen it, and do **not** reintroduce a hash.
- **New `attendee_details` block has shared-validation blast radius** —
  `block-configs.ts` + `block-registry.ts` + `template-type-sets.ts` + the dashboard editor insert
  menu + tests all consume the same allow-lists. Coordinate with the 0031 editor; keep strict + typed
  (no `z.any()`). Fallback to extending `attendee_table` if blast radius is too large (task 01 decides).
- **`apps/external` is greenfield** — model package/tsconfig/build on `apps/web`; keep it
  non-credentialed (no urql/cookies/dashboard chrome).
- **Shared-renderer placement** (`@runsheet/ui` vs a new `packages/briefing-renderer`) is a task-07
  decision; both apps consume it; external must not pull in dashboard-only deps.
- **Node 24 `check:gql` crash** (memory) — run `tsc`/`vitest` directly for dashboard checks
  (`verify:fast` aborts).
- **Integration tests need `TEST_DATABASE_URL`** (memory) — spin up a disposable PG on port 55432;
  suites silently skip otherwise.

## Final validation commands

```bash
pnpm codegen && pnpm typecheck
pnpm test
TEST_DATABASE_URL=postgres://...:55432/... pnpm test:integration
pnpm verify
pnpm ai:check   # agent/spec/task consistency
```

## Completion checklist

- [ ] Spec 0037 edited (surface = `apps/external`, OQ-C…OQ-G, block decision) with Approval Record (01).
- [ ] Attendee external-access columns + unique partial index + repo methods; issuance at create,
      generate/regenerate, no backfill; 0029 negative-schema guard updated (02).
- [ ] Public `POST /external/briefing/resolve` enumeration-safe + fail-closed; buckets/headers/origin
      carve-out; no `requireAuth` (03).
- [ ] `resolveBriefingTemplateForAttendee` single seam; bounded `BriefingData`; variables/conditionals/
      media resolved server-side; typed model, no raw HTML; no order/partner load (04).
- [ ] `attendee_details` + `assigned_items` resolved read-only; empty blocks omit themselves; editor
      insert menu exposes "Attendee details" (05).
- [ ] `apps/external` scaffolded, non-credentialed, `/b/:accessKey` landing scrubs the key; all states (06).
- [ ] Shared typed-node renderer matches the design (720px white box, configurable outer bg, mobile,
      footer); downloads only from explicit blocks; no QR (07).
- [ ] Internal preview parity + "Briefing access" UI (link surfaced at generate time, regenerate
      warning, not-published); `attendee.briefing.view`/`.manage` (08).
- [ ] Debounced `attendee.briefing_opened` + `attendee.access_key_regenerated`; redaction; admin-alerts (09).
- [ ] Unit + integration + frontend-logic green; manual + visual QA vs the 3 design files; acceptance
      checklist satisfied (10).
- [ ] Every design file is referenced by the frontend tasks; `pnpm verify` + integration green.

## Definition of done

- [ ] `pnpm verify` green; integration suite green with `TEST_DATABASE_URL`.
- [ ] External surface grants no workspace/event access and never satisfies `requireAuth`.
- [ ] No raw HTML in the render pipeline; no `dangerouslySetInnerHTML`; no storage keys/signed URLs in
      any response or log; the full access key is not logged (best effort — body `key` redacted, a
      diagnostic reference is used) and never exposed in lists/exports.
- [ ] No order/partner data loaded or rendered; no `briefing_pages` table; no QR; no generic
      multi-column or generic description-list block.
- [ ] Template selection happens **only** through `resolveBriefingTemplateForAttendee`.
