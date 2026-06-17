# Validation: 0024 - Event Dashboard Shell and Routing

Source spec: `./docs/specs/0024-event-dashboard-shell-and-routing.md` (declared status: ready-for-review)
Task dir: `./docs/tasks/0024-event-dashboard-shell-and-routing/` (01–13)

## Status

- Implementation status: **Complete**
- Confidence: **High**
- Risk level: **Low**

Verification: typecheck/lint/unit PASS; `apps/api` integration PASS incl. `events/queries/event-by-slug.integration.test.ts`, `events/slug.integration.test.ts`; `packages/database` integration PASS incl. `events/slug.integration.test.ts`.

Cleanly implemented and matches the spec's own "Implementation Deviations" section exactly. Slug generation/normalization/collision, not-found-safe slug lookup (missing/forbidden/soft-deleted/cross-workspace all resolve to `null` with no existence leak; UUID-shaped segments resolve as ordinary slugs → not-found), and the event-shell loader + `EventProvider` + sidebar swap are all correct and well-tested. **No defects** — only spec-promotion + two doc updates. **Recommend promoting the spec from `ready-for-review` to `approved`/`shipped`.**

## Scope reviewed

`packages/validation/{reserved-slugs,events/{primitives,schemas,setup}}.ts`; `apps/api/src/modules/events/{event/slug.ts (+test), mutations/{create-event,create-event/event-draft,update-event}.ts, queries/event-by-slug.ts (+integration test), helpers/permissions.ts, mapper.ts, slug.integration.test.ts}`; `event.schema.graphql`; `packages/database/src/schema/events.ts` + `repositories/events/{core,slug.integration.test}.ts` + migration `0000`; dashboard `routes/.../events/$eventSlug/{route,index}.tsx` + `new.tsx` + child routes; `modules/events/{api/use-event-by-slug-query,context/event-context,lib/{event-slug-route,event-nav-items},components/{event-sidebar,event-nav,event-archived-banner,event-section-placeholder}}`; `route-shell/resolver.ts`; `i18n`; `docs/domains/events.md`, `docs/ai/CONVENTIONS.md`.

## Spec/task implementation matrix

All tasks 01–13 + the security AC are **Implemented**; one row is **Different** (out-of-scope lifecycle). Highlights:

| Item | Status | Evidence |
|---|---|---|
| Task 02: reserved slugs (`new`) + `eventSlugSchema` + `event/slug.ts` | Implemented | `reserved-slugs.ts:43-52`; `events/primitives.ts:9-17`; `event/slug.ts` (+ unit tests) |
| Task 03: `events.slug` + unique `(workspace_id, slug)` + repo helpers | Implemented | `schema/events.ts:24,57`; `core.ts` (createIfSlugAvailable/findNonDeletedByWorkspaceAndSlug/existsByWorkspaceAndSlug) |
| Task 04: optional slug input + server-owned gen/validation | Implemented | `create-event.ts:38-41`; `event-draft.ts`; `update-event.ts:42-60` |
| Task 06: `events.slug` NOT NULL | Implemented | `schema/events.ts:24`; migration `0000:281` (squashed — DIFF-1) |
| Task 07: `eventBySlug` + `Event.slug!` + non-throwing `event.view` | Implemented | `queries/event-by-slug.ts:22-26`; `helpers/permissions.ts` resolveEventPermissions |
| Task 08/09: route tree `$eventId→$eventSlug`; UUID not-found-safe; link repointing | Implemented | routeTree.gen.ts: 0 `eventId` / 199 `eventSlug`; `events-index-page.tsx` |
| Task 10: shell states + `EventProvider`/`useActiveEvent` (canonical UUID) | Implemented | `$eventSlug/route.tsx`; `event-context.tsx` |
| Task 11: permission-aware grouped event nav + placeholder children | Implemented | `event-nav-items.ts`; `lib/permissions.ts` |
| Task 12: pure-helper tests | Implemented | `event-slug-route.test.ts`, `event-nav-items.test.ts`, `permissions.test.ts` |
| Security AC: slug never authorization; not-found-safe; UUID never id-lookup | Implemented | `event-by-slug.ts` + integration test |
| createEvent draft→active in one tx | Different | pre-existing 0028 lifecycle, out of 0024 scope |

## Implementation vs spec differences

All **non-defects**:
- **DIFF-1 — Single squashed migration** (`0000_breezy_siren.sql`), not the spec's generated A(nullable)→B(NOT NULL) pair. End state matches exactly. *Spec/tasks outdated* (greenfield squash). Confirm no non-greenfield target needs the two-phase apply (see Open Q).
- **DIFF-2 — Slug-change before/after captured via generic `diffFields`** in `event.updated` metadata (no dedicated handling). *Both acceptable* — slugs are public; meets intent.
- **DIFF-3 — Shell hosts real 0025/0026/0027 content** (Settings/Guestlists/Items pages, attendee sub-nav with counts) beyond bare placeholders, and `guestlist.view`/`item.view` keys already gate the nav. *Both acceptable* — intended cross-spec layering; the 0024 contract underneath is intact.

## Code quality findings

### Critical / High / Medium — none.

### Low
- **CQ-1 (duplication) — `event/slug.ts` near-verbatim copy of `workspace/slug.ts`** (same `-N` suffixing, 60-char cap, candidates loop; only the reserved predicate differs). Task 02 explicitly asked to "mirror exactly," so deliberate. **Rec:** optionally extract a shared `slugCandidates(value, { maxLen, isReserved })` helper. Small change.
- **CQ-2 (dead-code) — `eventSlugForAttempt` exported but only used internally** (production caller is the same module; otherwise only the unit test). Kept for test parity with the workspace twin. **Rec:** make module-private or accept. Not a defect.

## Test coverage findings

- **Existing (strong):** `event/slug.test.ts` (normalization/`-N` cap/reserved/empty-fallback/schema), `slug.integration.test.ts` (derive/suffix/CONFLICT-exhaustion/SLUG_RESERVED/SLUG_TAKEN/soft-deleted-collision/self-exclusion/malformed — all with `path:['slug']`), `event-by-slug.integration.test.ts` (allowed/missing/forbidden/soft-deleted/cross-workspace all not-found-safe), `packages/database events/slug.integration.test.ts`; dashboard `event-slug-route`/`event-nav-items`/`permissions` tests.
- **Missing:** `eventBySlug` under **UNAUTHENTICATED** (the one path allowed to throw); `eventBySlug` against a **deactivated workspace** (the `deactivatedAt` null branch); an explicit **UUID-shaped `eventSlug` → null** case (covered indirectly by "missing slug" but the spec calls it out as a distinct security AC).
- **Recommended:** add those three `eventBySlug` integration cases to lock the security ACs.

## Dead code and duplication

- `event/slug.ts` vs `workspace/slug.ts` duplication (CQ-1); `eventSlugForAttempt` export (CQ-2). Both low/deliberate.

## Readability, comments, and JSDoc

- `event-by-slug.ts` is concise and well-commented; the not-found-safe contract is documented. No changes needed.

## Security, permissions, and data consistency

All **Low / positive**:
- **SEC-1 (authorization):** `eventBySlug` enforces `event.view` via the non-throwing union (`resolveEventPermissions`) and returns `null` for forbidden — no existence leak.
- **SEC-2 (workspace-isolation):** lookup strictly scoped by `(workspace_id, slug)`; same slug in two workspaces resolves correctly; cross-workspace → null. Tested.
- **SEC-3 (race-condition):** derived-slug allocation via `createIfSlugAvailable` (ON CONFLICT DO NOTHING, no tx abort); explicit slug maps unique violation → SLUG_TAKEN; `updateEvent` pre-check + unique-violation backstop. Index-backed race-safe pattern.
- **SEC-4 (validation):** malformed/empty explicit slugs → INVALID_INPUT at the schema boundary; reserved rejected before insert.

## Recommended action plan

1. **Must fix before production:** none.
2. **Should fix soon:** none.
3. **Nice to have:** add the three `eventBySlug` integration cases (UNAUTHENTICATED, deactivated-workspace, UUID-shaped → null); optionally dedupe the slug helper (CQ-1).
4. **Spec/documentation updates:** DIFF-1 (squashed migration note), and **promote the spec from `ready-for-review` to `approved`/`shipped`** — the implementation is complete, matches the Implementation Deviations, and is well-tested.

## Open questions for Gijs

> **All open questions resolved 2026-06-17.** Decisions are recorded in [the overall summary](0000-overall-validation-summary.md#resolved-decisions-2026-06-17-owner) (§Resolved decisions); the questions below are retained as the record of what was decided.


1. **DIFF-1:** Was `0000_breezy_siren.sql` intentionally re-squashed from the original A→B slug migration pair? The "never deploy NOT NULL to legacy rows" caveat is moot for a squashed greenfield migration but should be confirmed before relying on it against any non-greenfield target.
