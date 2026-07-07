# AI-Validation — Implementation Summary

Fixes for the 2026-07-07 browser validation ([`findings.md`](./findings.md),
[`recommendations.md`](./recommendations.md)). Implemented in phases, one commit
per phase, on a single branch. No PR opened.

**Branch:** `fix/ai-validation` (base `1cae2b6b`; the report docs landed in
`9a1fb13d`).

## Commits

| Commit | Phase |
| --- | --- |
| `ee84d754` fix(validation): refresh mutation feedback and cached lists | 1 — mutation feedback + cache |
| `4add8c70` fix(events): replace overview placeholder and attendee counts | 2 — overview + list counts |
| `f455b477` fix(check-in): resolve duplicate queue keys | 3 — check-in keys |
| `3245b81f` fix(forms): improve invite account and partner validation | 4 — form validation |
| `ec982a30` fix(ui): apply validation quick wins and accessibility polish | 5 — copy/UI/a11y |
| `8fe4f4ea` test(validation): add regression coverage for ai findings | 6 — tests |

## Root-cause note (Phase 1)

The dashboard's **persisted GraphQL operations never request `__typename`**, so
urql's document `cacheExchange` cannot invalidate/refetch by type — every UI
refresh in the app is explicit. An initial `additionalTypenames` attempt was
therefore inert and was replaced with explicit refetches (matching the app's
existing convention) plus a tiny cross-subtree stale signal for the event
sidebar counts, which live in the layout subtree away from the mutation sites.

## Findings fixed

- **AI-VAL-001** — Event Overview now renders a real summary (status, dates,
  location, attendee + guestlist counts, quick actions) instead of the dev
  placeholder. _Browser-verified._
- **AI-VAL-002** — Approve/Decline refetch the detail after resolving, so the
  badge + record summary flip immediately (the optimistic flip no longer reverts
  to stale base data). _Browser-verified: badge + summary + history update live._
- **AI-VAL-003** — Attendee create/delete/move broadcast a refresh so the event
  sidebar counts update; partner create refetches the list before navigating.
  _Browser-verified: sidebar 71→72; partner list Active 6→7._
- **AI-VAL-004** — Extracted the roster dedupe into a tested helper and applied
  it to every page (not just appended ones), so a duplicate server `node.id`
  can't render duplicate queue keys. _Note: the reported warnings did not
  reproduce on single- or multi-day events (open/search/select); this is a
  root-cause guard for the one structural gap, plus a unit test._
- **AI-VAL-005** — Timezone combobox no longer fires a mount-time no-op write, so
  the profile form opens pristine. _Browser-verified via the RHF fiber
  (`isDirty:false`, `dirtyFields:{}`) and the collapsed/inert save bar._
- **AI-VAL-006** — Invite defaults to the least-privilege role (Viewer), not
  Owner. _Browser-verified + unit test._
- **AI-VAL-007** — Malformed invite email now shows the inline error + sets
  `aria-invalid` (added `noValidate` so the Zod guard runs). _Browser-verified._
- **AI-VAL-008** — Partner website is validated (http(s) URL with a dotted host)
  and normalized to `https://` on save. _Browser-verified + unit test._
- **AI-VAL-009** — "Delete event" renamed to "Hide event" (label/button/dialog),
  helper distinguishes it from Archive, trash icon → eye-off. _Browser-verified._
- **AI-VAL-010** — Events list "Attendees" column shows real counts via a new
  batched, permission-gated `Event.attendeeCount` DataLoader. _Browser-verified:
  Riverside 72, Upclose 430, Aurora 9._
- **AI-VAL-011** — Create-attendee Draft summary flags an invalid email and
  disables Create proactively. _Browser-verified + unit test._
- **AI-VAL-012** — Under a status filter, only the selected status group renders
  (no siblings with contradictory unfiltered counts). _Browser-verified._
- **AI-VAL-015** — Section headings separate the count ("Assigned items 3") and
  the badge uses `itemCount` so it matches the body summary.
- **AI-VAL-016** — Read-only detail shows "—" for empty optional fields instead
  of the input placeholder.
- **AI-VAL-017** — Added activity labels for attendee dates, event activation,
  and guestlist events that previously read "Recorded activity".
- **AI-VAL-019** — The empty status groups are dropped when the result set is
  empty, so the empty-state card stands alone. _Browser-verified._
- **AI-VAL-020** — Member/invite row avatars are decorative (no longer repeat
  the name/email in the accessible name).
- **AI-VAL-022** — Success/failure toasts already existed on all five write
  actions; the Approve fix (002) makes the confirmation visibly land.
- **AI-VAL-027** — A never-saved template shows "Not saved yet" instead of "All
  changes saved".
- **AI-VAL-028** — "1 specific event" is now singular.
- **AI-VAL-029** — Removed the stray "Save changes" label from the create-partner
  drawer footer.
- **AI-VAL-032** — Destructive confirm dialogs use `role="alertdialog"`.
  _Browser-verified: "Hide this event?" reports `alertdialog`._

## Partially fixed

- **AI-VAL-014** — The invite-email field was already wired with
  `aria-invalid`/`aria-describedby`; the partner-create form error now announces
  via `role="alert"`. Full per-field `aria-describedby` on the partner form is
  not wired because its single error is form-level (name **or** website).

## Intentionally deferred

- **AI-VAL-013** (combobox leaks raw UUID/enum to the a11y tree) — the stray
  input is rendered by the shared `@base-ui/react` Select/Combobox primitive; a
  change there is high blast radius and needs a base-ui-version-specific fix.
- **AI-VAL-018** (date/time formatting) — no central formatter exists; ~30
  surfaces roll their own `Intl` — a real refactor, out of scope for quick wins.
- **AI-VAL-021** (briefing "PARTNER" label) — product/terminology decision; the
  hardcoded label may be intended and the "Crew" value is a separate data concern.
- **AI-VAL-023** (attendee list virtualization) — performance, unverified at
  scale.
- **AI-VAL-024** (bulk actions / mobile checkbox-square) — product decision.
- **AI-VAL-025** (`/auth/refresh` 401 twice pre-auth) — auth-flow-sensitive; the
  duplicate 401 is largely browser-level console noise amplified by dev
  StrictMode, not safe to change as a quick win.
- **AI-VAL-026** (dirty-close discard confirm) — needs a cross-component dirty
  registry between the account dialog and the deep profile form; the 005 fix
  removes the false-dirty that triggered the report.
- **AI-VAL-030** (draft chip but saved Approved) — product confirmation.
- **AI-VAL-031** (marketing hero glyphs) — likely a mid-animation screenshot
  artifact.

## Checks run (all green)

- Typecheck: `@runsheet/dashboard`, `@runsheet/api`, `@runsheet/ui` — pass
  (`check:gql` skipped; it crashes on Node 24).
- Unit tests: dashboard **1696 passed** (244 files), api **661 passed** (108
  files).
- `biome check .` — clean (3351 files).
- `pnpm codegen:check` — no drift (SDL + persisted manifest + gql.tada in sync).
- Storybook stories: **948 passed**. 15 pre-existing failures in
  `block-editor.stories.tsx` (Tiptap content not hydrating in the headless
  runner) — in `templates/editor/core/`, which this work did not touch and which
  imports none of the changed components; unrelated to these changes.

## Browser verification

Driven with Playwright against the running dev app (dashboard :3300, API :3000,
seeded DB): login/session, events list counts, event overview, attendee
approve, create attendee (+ sidebar count), create partner (+ list count),
invite (default role + malformed email), account profile (pristine), partner
website rejection, create-attendee email summary, check-in (open/search/select),
event settings (Hide-event copy + `alertdialog` role), status-filtered attendee
groups, and empty-state group hiding.

## Backend change (Phase 2)

`AI-VAL-010` added one API field: `Event.attendeeCount: Int` backed by a batched
`attendeeCountByEventId` DataLoader (sibling of the existing guestlist count
loader), permission-gated and not-found-safe (null → "—" without `attendee.view`,
so a list never 403s a whole page). Generated artifacts were regenerated via
`pnpm codegen`.

## Risks / follow-up

- **AI-VAL-004** is a guard, not a reproduced fix — if door staff still see
  duplicate-key warnings, capture the exact event/filter to find the source.
- **AI-VAL-013 / AI-VAL-014 (full) / AI-VAL-018 / AI-VAL-025 / AI-VAL-026** remain
  as the systemic a11y/formatting/auth follow-ups.
- Test artifacts left in the dev DB by browser verification (partners
  "Phase1 Verify Partner"; attendees CRW-71/CRW-72; CRW-10 approved). Reseed
  (`pnpm db:reset`) to clear.
