# 0025 — Event Settings and Memberships

## Status

shipped

Shipped via WP-15 (Verified 2026-06-18): the v2 Settings → General redesign (Event
basics + Dates cards, the v1 Status block removed, inline archived `AlertMessage`, and
the reusable `EventBasics*` primitives reused by create-event) is live. Event lifecycle
actions stay in the Settings danger zone (no shell-header menu). The only remaining P3
follow-up is the page-head aggregate Saved/Saving tag (deferred, DIFF-006).

## Implementation Notes

### v1 (shipped)

These bullets reflect the v1 cut that landed in the dashboard. Memberships still matches v1; Settings → General is superseded by v2.

- **Sidebar sub-pages, not tabs.** Settings is an expandable sidebar entry under the `0024` event shell with two sub-pages — **Settings → General** (`settings/index.tsx`) and **Settings → Memberships** (`settings/memberships/index.tsx`) under a shared `settings/route.tsx` layout. There is no in-page tab strip; "tab" below means "sub-page".
- **`0028` primitives did not exist yet.** Because `0028` had not extracted shared event form primitives, `0025` created reusable event primitives under `apps/dashboard/src/modules/events/` (timezone select, image control, date form dialog, slug-change dialog, autosave/date/membership helpers) for `0028` to consume later.
- **Permission gate for General edits = both keys.** The backend and dashboard gate `updateEvent` / `setEventImage` / event-date mutations with **both** `event.settings.manage` and the concrete write key (`event.update`). General edit affordances are enabled only when the viewer holds both keys (`canEditEventSettings`). The Settings nav entry is shown when the viewer holds `event.settings.manage` **or** `event.members.manage` (`canManageEventSettings`); Memberships is gated by `event.members.manage`, matching the backend. This resolves the first Open Question.
- **Obsolete `members/` route redirects.** The standalone event Members section from `0024` was folded into Settings → Memberships; `events/$eventSlug/members` now `replace`-redirects there.

### v2 revision (create-event-aligned redesign)

Forward direction for Settings → General. Memberships is unchanged from v1. The v1 General implementation is replaced, not extended.

- **General re-laid-out to the create-event design.** The page uses the create-event card pattern (`docs/designs/create-event/create-event.filled.png`, `docs/designs/templates/create-event.html`) with two sections only: **Event basics** and **Dates**. The v1 read-only Status block is removed; status remains visible on the `0024` shell header.
- **Standalone archived-notice banner removed.** The v1 banner above the General form is dropped. When the event is archived, an inline `AlertMessage` at the top of the Event basics card communicates the read-only state on this page; the `0024` shell header continues to show the archived badge.
- **New optional fields surfaced.** Settings → General now reads and writes `Event.description` and `Event.location` (both already in SDL `Event` / `UpdateEventInput`; no backend change). Per-field autosave on blur or Enter, identical to name/timezone.
- **Inline date row editor replaces the modal.** `EventDateFormDialog` and the v1 `EventDatesEditor` flat list are removed. Dates are edited as a list of inline rows (name, `starts_at`, `ends_at`, ShowDay pill, duplicate, remove) plus a quick-add chip tray (`+ Show day`, `+ Load-in`, `+ Load-out`, `+ Rehearsal`, `+ Other`).
- **Shared event form components owned by `0025`.** The reusable presentational components `EventBasicsSection`, `EventDateRangesSection`, `EventDateRow`, and `ShowDayToggle` live under `apps/dashboard/src/modules/events/components/`. Two thin wrappers, `EventBasicsSettingsForm` (this spec) and `EventBasicsCreateForm` (future `0028` consumer), own commit semantics — settings commits per field on blur; create buffers a draft and submits once. The sections stay presentational; **no `mode` prop on the sections**. This inverts the v1 note: `0025` now ships the primitives that `0028` will consume.
- **Date row commit boundary.** A new row added through the quick-add chip tray is **client-only** until both `startsAt` and `endsAt` validate (`isEndAfterStart`). Only then does the wrapper call `createEventDate`. Saved rows commit field updates on blur via `updateEventDate`. A user leaving the page with an invalid draft row drops it silently — it never reached the server.
- **Show day is data, not derived.** The ShowDay pill writes `event_dates.is_show_day: boolean` directly. The chip palette (`+ Show day` vs `+ Load-in` etc.) is UI copy that pre-fills `name`. There is no `kind` enum on event dates.
- **Page-level save status.** A single "Saved" / "Saving…" tag in the page head (mirroring `.save-tag` in the create-event reference HTML lines 159–167) communicates autosave activity across all fields and rows on the page. No per-row spinners.
- **Refresh coalescing.** `useEventDates` debounces its post-mutation `refreshEvent` call so a burst of inline-row commits does not trigger a full `EventBySlug` refetch per mutation.

## Context

`0024` introduces the event dashboard shell with a `settings` child route slot; `0028` builds the event **create** flow and **lifecycle** actions (activate/archive/restore/delete). The backend already exposes `updateEvent`, `createEventDate`, `updateEventDate`, `removeEventDate`, the event-membership mutations `grantEventMembership` / `revokeEventMembership`, and the `eventMemberships` query. SDL `UpdateEventInput` already accepts `description` and `location` (`apps/api/schema/event.schema.graphql`).

This spec owns the **Event Settings** page under the `0024` shell. It is the **single user-facing place to edit an existing event's details** (image, name, slug, description, location, timezone, dates) and to manage event memberships. There is intentionally no separate edit form elsewhere: `0028` owns create + lifecycle and *consumes* the shared event form components owned here; `0025` owns editing existing event details + memberships + the reusable component surface.

This is dashboard-first; backend changes are limited to wiring gaps.

## Goals

- Add the event `settings` route under the `0024` shell with a General sub-page and a Memberships sub-page.
- **General sub-page** is the one place to edit an existing event: image, name, slug (with a change-warning), description, location, timezone, and event dates.
- **Memberships sub-page**: list event members; assign an existing workspace user to an event role; change a member's event role; revoke event access.
- **Match the create-event design** for the General sub-page: card layout, inline date row editor with quick-add chip tray, ShowDay pill, inline per-row validation + card-level error/warn banner.
- **Ship reusable event form components** (`EventBasicsSection`, `EventDateRangesSection`, `EventDateRow`, `ShowDayToggle`) so `0028`'s create flow composes them later without duplication.
- Preserve the workspace-owns-users boundary.

## Non-Goals / Out of Scope

- Creating events and lifecycle actions (owned by `0028`). Lifecycle actions live in the `0024` shell header.
- The shell/routing/slug infrastructure (owned by `0024`).
- Inviting workspace users, creating users, deactivating users, workspace role management, pending workspace invitations, account/profile management (workspace-level; specs 0006/0007/0008/0009).
- Event-domain data (guestlists, attendees, items, orders, templates, briefings, check-in, reports). The create-event design shows Guestlists / Items sections; those do **not** belong on Settings → General.
- Guestlist-scoped membership narrowing (future).
- ~~A custom popover-driven datetime picker.~~ **Superseded (range-picker revision):** the inline date row uses the shared `@runsheet/ui` `DatePicker` in `mode="range"` with start/end time inputs (one control per row instead of separate `starts_at` / `ends_at` fields), in both the create flow and Settings → General. See §UI Notes.
- Place lookup / geocoding for the `location` field. It is a plain free-text input.
- Adding a `kind` enum to `event_dates`. The chip palette is UI copy that pre-fills `name`; the boolean `is_show_day` stays the only typed flag.

## Product Docs Consulted

- `docs/product/mvp.md`
- `docs/product/core-flows.md`
- `docs/product/glossary.md` (§"Show Day")

## Domain Docs Consulted

- `docs/domains/events.md` (§"Updating an Event", §"Managing Event Image", §"Managing Event Dates", §"Event Date", §"Event Date Record", §"Event Member", §"Managing Event Memberships", §"Event Membership Record", §"Event Record", §"Event Location", §"Security Rules")
- `docs/domains/users-roles-and-permissions.md` (system event roles, event-scoped permission union, custom event roles with `scope = 'event'`)
- `docs/domains/files.md` (event image via `event_image` kind)
- `docs/domains/activity.md` (§"Event Activity", §"Recording Field Changes")

## Design References

- `docs/designs/create-event/create-event.empty.png` — empty state (basics + dates).
- `docs/designs/create-event/create-event.filled.png` — filled basics + filled dates.
- `docs/designs/create-event/create-event.dates-validation.png` — per-row error/warn states and the card-level banner.
- `docs/designs/create-event/create-event.filled.mobile.png` — mobile stacked layout.
- `docs/designs/templates/create-event.html` — canonical reference markup and v2.5 tokens.

Settings → General borrows the **Event basics** and **Dates** sections of these designs verbatim. The Guestlists, Items, and Create-button footer in the design are **out of scope** for this spec.

## Decisions Applied

- **Single edit surface**: per the approved boundary, all edits to an existing event's image/name/slug/description/location/timezone/dates happen here, through Settings → General. No competing edit form exists in `0028`.
- **Slug edit** follows `0024`: changing the slug is explicit, server-validated for per-workspace uniqueness, and warns that it changes future URLs and does not redirect old ones. A name change never moves the slug.
- **Dates managed via their own operations** (`createEventDate` / `updateEventDate` / `removeEventDate`), not as fields on the event, per `docs/domains/events.md` §"Managing Event Dates"; overlap rejected; last date cannot be removed while operational.
- **Memberships have no update mutation**: a role change is implemented as `revokeEventMembership` + `grantEventMembership` per `docs/domains/events.md` §"Managing Event Memberships".
- **Event roles only** (`scope = 'event'`, system or custom) and **active workspace members only** for grants, per `docs/domains/events.md` invariants.
- **Permission gating**: `event.settings.manage` for General edits; `event.members.manage` for memberships; `event.view` to read. Backend enforcement is authoritative (`docs/domains/events.md` §"Security Rules": check-in staff do not automatically get settings access).
- **Settings → General mirrors the create-event design** (Event basics + Dates). The v1 Status footer and the v1 archived-notice banner are removed; archived state is communicated on this page via an inline `AlertMessage` at the top of the Event basics card, and on the `0024` shell header via its archived badge. Lifecycle actions (activate/archive/restore/delete) live exclusively in the `0024` shell header.
- **Shared event form components live in `0025`** under `apps/dashboard/src/modules/events/components/`. `EventBasicsSection`, `EventDateRangesSection`, `EventDateRow`, and `ShowDayToggle` are presentational. Settings owns the `EventBasicsSettingsForm` wrapper; the future `0028` create flow owns the `EventBasicsCreateForm` wrapper. Commit semantics live in the wrappers, not in a `mode` prop on the sections.
- **Date label storage stays in `event_dates.name`** (free text, optional, per `docs/domains/events.md` §"Event Date Record"). The quick-add chip palette is UI copy that pre-fills `name` (and, for `+ Show day`, additionally sets `is_show_day = true`). The chip palette is not a typed enum.
- **Quick-add chip matrix**: only `+ Show day` sets `is_show_day = true`. `+ Other` writes a `null` name so the placeholder "Untitled" shows. The other chips write the corresponding translated label.
- **Duplicate row = verbatim copy** of `name`, `is_show_day`, `starts_at`, `ends_at`. The user resolves the resulting overlap warning by editing the timestamps. Date-shifting or clearing timestamps would silently produce wrong data in common cases (single-day events, paired load-in / load-out).
- **`description` and `location` ride `event.update`** (backend) and `event.updated` activity (no new types), per `docs/domains/activity.md` §"Event Activity". This spec pins their lengths (`description` ≤ 2000, `location` ≤ 255) per the existing `eventDescriptionSchema` / `eventLocationSchema` in `@runsheet/validation`. Empty string normalizes to `null` at the autosave boundary so clearing a field clears the column.

## Data Model Changes

- None. Uses shipped tables (`events`, `event_dates`, `event_memberships`) and the `events.slug` column added by `0024`. `events.description` and `events.location` columns already exist (`packages/database/src/schema/events.ts`).
- **Existing-data mapping.** Existing `events` rows whose `description` or `location` is `null` render as empty fields. Existing `event_dates` rows render with their stored `name` (or the placeholder "Untitled" when `null`) and the existing `is_show_day` value — there is no remapping.

## API or Handler Changes

Backend: none.

Dashboard wiring:

- **Documents** under `apps/dashboard/src/graphql/`:
  - Extend the `EventBySlug` query selection to include `description` and `location` on `Event`.
  - Extend the `update-event` mutation document to send `description` and `location` and to return them on the result.
  - Existing documents `update-event.ts`, `update-event-date.ts`, `remove-event-date.ts`, `create-event-date.ts`, `grant-event-membership.ts`, `revoke-event-membership.ts` are unchanged in shape.
- **Hooks** under `apps/dashboard/src/modules/events/api/`:
  - `use-update-event.ts` accepts `description` and `location` in its input.
  - `use-event-dates.ts` debounces the post-mutation `refreshEvent` call (trailing-edge timer, ~200 ms) so a burst of inline-row commits does not trigger a full `EventBySlug` refetch per mutation.
  - `use-event-memberships-query.ts` and `use-event-role-options-query.ts` (already present from v1) are unchanged.
- **Settings form plumbing** under `apps/dashboard/src/modules/events/`:
  - `EventSettingsField` widens to `"name" | "slug" | "timezone" | "description" | "location"`.
  - `EventSettingsUpdateInput` gains `description?: string | null` and `location?: string | null`.
  - `EventSettingsAutosaveMessageKey` gains `descriptionInvalid` and `locationInvalid`.
  - `getEventSettingsAutosaveDecision` for `description` / `location` treats empty string as `null` (the validation schemas are `.nullable()`). The `noop` check uses `value.trim() === (savedValue ?? "")`. The `getEventSettingsPostSaveAction` branch for these fields returns `kind: "none"` (neither is shell-visible).
  - Default values in `useEventSettingsForm` coerce `event.description ?? ""` and `event.location ?? ""` so React Hook Form stays in `string` land; the `""`-means-`null` mapping happens at the autosave boundary.
- If wiring reveals `eventMemberships` cannot filter by event or an event-scoped role list query is missing, add the minimal query/argument in `apps/api/src/modules/events` (one resolver per file); otherwise no backend change.

## Permissions

- `event.view` (event-scoped) — read settings/memberships.
- `event.settings.manage` (event-scoped) + `event.update` (event-scoped) — General sub-page edits (image / name / slug / description / location / timezone / dates).
- `event.members.manage` (event-scoped) — grant / revoke / change event memberships.
- No new permission keys.

> Note: `docs/domains/events.md` lists `event.update` and `event.settings.manage` separately. General sub-page edits go through `updateEvent` / `createEventDate` / `updateEventDate` / `removeEventDate`, and the backend requires both `event.update` and `event.settings.manage`. **Resolved:** edit affordances require **both** keys (see Implementation Notes); backend remains the authority. The new fields (`description`, `location`) ride the same gate; the chip tray, duplicate, ShowDay pill, and row remove all consume `canEditEventSettings`.

## Activity Log

- Editing: existing `event.updated` (name / slug / timezone / description / location), `event.image_added` / `event.image_changed` / `event.image_removed`, `event.date_created` / `event.date_updated` / `event.date_removed`. An explicit slug change is recorded in `event.updated` metadata (before/after slug). `description` and `location` changes also land in `event.updated` metadata as field deltas — no new activity types, per `docs/domains/activity.md` §"Event Activity" + §"Recording Field Changes".
- Memberships: existing `event.membership_granted` / `event.membership_revoked` (a role change emits a revoke + a grant row).
- No new activity types. `event.settings_changed` is not added in MVP.

## File Handling, If Relevant

- Event image edit (replace/remove) uses the existing `event_image` file kind via the shipped flow, per `docs/domains/events.md` §"Managing Event Image". This is the home for image edits after creation.

## Token/Code Handling, If Relevant

- None.

## Validation Rules

- **General field validation** (client-side mirrors server enforcement):
  - `name`: required, non-empty (existing `eventNameSchema`).
  - `slug`: normalization + per-workspace uniqueness + reserved-word rejection (existing `eventSlugSchema`; server authoritative; the slug-change confirm dialog gates persistence).
  - `timezone`: required, supported (existing `eventTimezoneSchema`).
  - `description`: optional, max 2000 chars (existing `eventDescriptionSchema`, `.nullable()`). Empty string ≡ `null` at the patch boundary.
  - `location`: optional, max 255 chars (existing `eventLocationSchema`, `.nullable()`). Empty string ≡ `null` at the patch boundary.
- **Date row validation** lives in a new pure helper `validateEventDateRow(row, rows)` returning a tagged union:
  - `missing-start` — error, blocks commit.
  - `missing-end` — error, blocks commit.
  - `end-le-start` — error, blocks commit. Boundary: `endsAt <= startsAt`.
  - `overlap-with-other-rows` — warn, does not block commit. Server enforces hard rejection; the UI warns first so the user can edit before commit. Comparison uses `[startsAt, endsAt)` half-open intervals (adjacent rows that touch at one instant do not overlap), matching `docs/domains/events.md` §"Event Date Record".
  - `last-date` — applies to remove only; the only remaining persisted row cannot be removed while the event is operational. Server authoritative; the UI hides the remove button on the single remaining persisted row pre-emptively. Transient (unsaved) draft rows do not contribute to this check.
  - `ok` — row is valid and may commit.
- **Card-level banner state** lives in another pure helper `getCardBannerState(rowValidations)`:
  - `"error"` when any row has any error → `tone="error"` via `AlertMessage`.
  - `"warning"` when only warnings (overlap) are present → `tone="warning"`.
  - `null` when clean → no banner.
  - Errors take precedence over warnings. Banner copy is keyed by `events.settings.general.dates.banner.error` / `…banner.warning` / `…banner.networkError`.
- **Quick-add chips** are defined by `getChipRowDefaults(kind)`:

  | Chip | `name` source | `is_show_day` | Timestamps |
  |---|---|---|---|
  | `+ Show day` | i18n `events.settings.general.dates.quickAdd.showDay` → "Show day" | `true` | empty |
  | `+ Load-in` | `…quickAdd.loadIn` → "Load-in" | `false` | empty |
  | `+ Load-out` | `…quickAdd.loadOut` → "Load-out" | `false` | empty |
  | `+ Rehearsal` | `…quickAdd.rehearsal` → "Rehearsal" | `false` | empty |
  | `+ Other` | `null` (placeholder "Untitled" shows) | `false` | empty |

  An unknown `kind` falls back to `other` semantics (no row name, `is_show_day = false`). Tests must pin the chosen fallback behavior so it cannot drift.

- **Duplicate row** is defined by `duplicateEventDateRow(row)`: verbatim copy of `name`, `is_show_day`, `starts_at`, `ends_at`. The returned row carries no `id` (it is a transient draft) until it passes `validateEventDateRow` and the wrapper calls `createEventDate`.
- **Memberships**: assignee must be an active workspace member in the event's workspace; role must be `scope = 'event'`; reject duplicate `(workspace_membership_id, event_id, role_id)`; a member may hold multiple distinct event roles (different `role_id`s). Backend already enforces; surface errors clearly.
- **All uniqueness/authorization enforced server-side; never rely on client validation.**

## State Transitions

- No event status transitions here (those are `0028` lifecycle actions). The `0024` shell header surfaces current status and the archived state.
- Membership grant/revoke are row create/delete with activity (no soft delete on `event_memberships`).
- When the event is archived, General edit affordances are disabled (shell read-only rule); the path back to active is the `0028` restore action. An inline `AlertMessage` at the top of the Event basics card states the page is read-only.
- **Archived events are read-only for event memberships.** `grantEventMembership` and `revokeEventMembership` both reject with `INVALID_INPUT` on archived events (via the shared `assertEventEditable` gate). Because role changes are implemented as `revokeEventMembership` + `grantEventMembership`, they are blocked too — restore the event first. The Memberships sub-page mirrors this with `canMutateMemberships = canManage && !isArchived`, hiding the "Add member" button and disabling row actions, plus a "Read-only — event is archived" notice on the members card.
- A date row's lifecycle has two client-side states: **draft** (no `id`, lives in component state only) and **saved** (has an `id`, server-known). Drafts transition to saved when both timestamps validate and `createEventDate` succeeds. Drafts dropped before transition leave no server state.

## UI Notes

- **Route**: `events/$eventSlug/settings/route.tsx` (layout) with a **General** sub-page (`settings/index.tsx`) and a **Memberships** sub-page (`settings/memberships/index.tsx`), surfaced as expandable sidebar entries — mirroring the workspace `settings/` + sub-route pattern.
- **General sub-page** uses the create-event card layout (`docs/designs/create-event/create-event.filled.png`, `docs/designs/templates/create-event.html`):
  - **Event basics card**: image / banner, event name, URL slug (with the slug-change confirm dialog), internal description (multi-line `Textarea`, `rows={2}`), location (single-line `Input`), timezone. The slug input shows the `/events/` prefix as an `InputGroupAddon`. Each field commits on blur or Enter via `useEventSettingsForm`. A page-level "Saved" / "Saving…" tag in the page head (mirroring `.save-tag` in the reference HTML lines 159–167) communicates autosave state across all fields and rows.
  - **Dates card** (per `docs/designs/create-event/create-event.filled.png` and `docs/designs/create-event/create-event.dates-validation.png`): an `EventDateRangesSection` with sorted `EventDateRow` children (sort by `(starts_at, name)` per `docs/domains/events.md` §"Event Date Record"). Each row has, left to right: name input (placeholder "Untitled"), starts datetime, ends datetime, `ShowDayToggle`, duplicate, remove. Below the rows, a **quick-add tray** with a label "Add" and the five chips defined in Validation Rules. The card-level error/warn banner renders above the rows.
  - **Inline validation states** match `docs/designs/create-event/create-event.dates-validation.png`: a row with an error renders the offending field with a red border and an inline error caption; an overlap warn renders an amber chip "Overlaps with …". Brand-new rows from the chip tray render in a neutral "empty" state until the user blurs out (the design's `.dt-field.empty` class).
  - **`ShowDayToggle`** is a `<button type="button" aria-pressed={isShowDay}>` with a visible "Show day" label in both states. Off: neutral outlined chip with dashed tick well (`bg-surface border-border-2 text-text-3`). On: solid green chip (`bg-status-green-soft text-status-green-fg border-status-green/30`) with a filled tick. Keyboard: Enter / Space toggle (native button behavior). It is intentionally **not** a `Switch` primitive — the design is a label-stays-color-flips toggle, not a track-and-thumb switch.
  - **Date inputs (range-picker revision)** use a single shared `DatePicker mode="range"` per row (start + end day plus start/end time inputs) rather than two separate `datetime-local` fields, so a multi-day or cross-midnight span is one control. A blocking error highlights the single picker (the per-field red border collapses onto it); the inline caption names the specific problem. Times are browser-local wall-clock (matching the create flow); the backend stays authoritative on overlap and the at-least-one-date guard.
  - **Archived state**: all field inputs go `readOnly` / `disabled`; the chip tray, duplicate, and remove are hidden; `ShowDayToggle` is `aria-disabled` (focusable for screen-reader inspection but not toggleable). An inline `AlertMessage` at the top of the Event basics card explains the page is read-only and points at the `0024` header for restore. The v1 standalone archived banner is removed; the `0024` shell header still shows the archived badge.
  - Edit affordances gated by `canEditEventSettings` (`event.settings.manage` + `event.update`); read-only when lacking permission or when archived.
- **Memberships sub-page** (unchanged from v1): list current explicit event members (name/avatar, role pill, granted-by/when); "Add member" choosing an existing workspace member + an event-scoped role; per-row change-role (revoke+grant) and revoke with confirmation; empty state noting that Owner/Admin workspace roles already carry workspace-wide event access and are not listed as explicit memberships. Gated by `event.members.manage`.
- **Header boundary**: the `0024` header action menu may link here ("Edit details" → Settings → General) and expose lifecycle actions; it must not open a competing edit form.
- **Mobile** (`max-width: 768px`, Tailwind `md:` breakpoint, matching the design's 760px tolerance — see `docs/designs/create-event/create-event.filled.mobile.png`): card rows stack to a single column. Date rows collapse to a stacked layout — name with duplicate/remove pinned right of the name; Starts and Ends each on a full-width row with a prefix label; ShowDay pill on its own row; per-row error/warn caption at the bottom. Row-action touch targets grow to 44 × 44.
- **Design-token mapping** (raw v2.5 var → dashboard utility). Default to shadcn-named utilities; reach for v2.5-only utilities only where there is no shadcn equivalent, per `packages/ui/CLAUDE.md`.

  | Raw v2.5 var | Dashboard utility | Notes |
  |---|---|---|
  | `--surface` | `bg-card` (or `bg-surface`) | Card background; prefer shadcn-named. |
  | `--surface-2` | `bg-muted` (or `bg-surface-2`) | Subtle alt-row background (quick-add tray). |
  | `--surface-3` | `bg-secondary` (or `bg-surface-3`) | Default pill background. |
  | `--border-1` | `border-border-1` (v2.5-only) | Row dividers inside cards. |
  | `--border-2` | `border-border` | Default outline. |
  | `--border-3` | `border-border-3` (v2.5-only) | Emphasized borders; no shadcn equivalent. |
  | `--text-1` | `text-foreground` | Primary text. |
  | `--text-2` | `text-muted-foreground` (or `text-text-2`) | Secondary text. |
  | `--text-3` | `text-text-3` (v2.5-only) | Tertiary copy / helpers. |
  | `--text-4` | `text-text-4` (v2.5-only) | Separators / glyphs. |
  | `--accent` | `bg-primary` / `border-primary` / `ring-primary` | Brand. |
  | `--accent-soft` (+ `--accent-soft-fg`) | `bg-brand-soft` / `text-brand-soft-fg` | Focus glow / brand chip. |
  | `--ok-soft` (+ `--ok` glyphs) | `bg-status-green-soft` / `text-status-green-fg` | **ShowDay pill on-state.** |
  | `--danger` / `--danger-soft` | `bg-destructive` / `bg-status-red-soft` | Error ring / soft danger chip. |
  | `--warn` / `--warn-soft` | `bg-status-yellow` / `bg-status-yellow-soft` | Overlap warn chip. |

- **Reusable component plan** (kebab filenames, PascalCase exports):
  - `apps/dashboard/src/modules/events/components/event-basics-section.tsx` — `EventBasicsSection` (presentational; props: `control`, `disabled`, `showSlug`, optional `renderInlineStatus(field)`, optional `onCommit(field)` + `onResetField(field)`).
  - `apps/dashboard/src/modules/events/components/event-date-ranges-section.tsx` — `EventDateRangesSection` (presentational; props: `rows`, `onUpdateRow`, `onRemoveRow`, `onDuplicateRow`, `onAddPreset(kind)`, `disabled`, `bannerState`, `lastRemovableRowId`).
  - `apps/dashboard/src/modules/events/components/event-date-row.tsx` — `EventDateRow` (presentational; one inline row).
  - `apps/dashboard/src/modules/events/components/show-day-toggle.tsx` — `ShowDayToggle` (presentational pill toggle).
  - `apps/dashboard/src/modules/events/components/event-basics-settings-form.tsx` — `EventBasicsSettingsForm` (this spec): composes the two sections, wires `useEventSettingsForm` + `useEventDates`. Used by `event-general-settings-page.tsx`.
  - `apps/dashboard/src/modules/events/components/event-basics-create-form.tsx` — `EventBasicsCreateForm` (future `0028` consumer). Mentioned here so the boundary is explicit; `0028` lands the file.
  - Shared pure helpers under `apps/dashboard/src/modules/events/lib/`:
    - `event-date-form.ts` (existing) — extend with `validateEventDateRow`, `duplicateEventDateRow`, `getCardBannerState`. Existing `sortEventDates`, `isEndAfterStart`, `mapEventDateError`, `to/fromDateTimeLocalValue` stay.
    - `event-date-chip.ts` (new) — `getChipRowDefaults(kind)` and a `EventDateChipKind` union.
- **Removed components** (sweep on the implementation PR):
  - `apps/dashboard/src/modules/events/components/event-dates-editor.tsx` — replaced by `EventDateRangesSection`.
  - `apps/dashboard/src/modules/events/components/event-date-form-dialog.tsx` — modal flow is gone.
  - `apps/dashboard/src/modules/events/components/event-archived-banner.tsx` (if it sits above the General form per v1) — replaced by the inline `AlertMessage` inside the Event basics card.
  - Orphan i18n keys under `events.settings.general.dates.removeConfirm.*` and any modal-specific copy are removed; new keys are added for the chip tray, banner, and inline-edit captions.

## Failure States

- **`createEventDate` failure** (network, overlap, validation): the row stays as a transient draft; inline error caption shows the mapped error via `mapEventDateError`; the card-level banner appears with `tone="error"`. No toast. On next valid blur, the wrapper retries automatically.
- **`updateEventDate` failure**: the row stays **dirty** (does not roll back to the saved value); inline error caption shows the mapped error; the card-level banner appears with `tone="error"`. The user re-edits to retry. On success the inline error clears and the banner dismisses.
- **`removeEventDate` failure (last-date guard)**: the row stays; inline `lastDate` caption appears on the row. The UI hides the remove button on the single remaining persisted row pre-emptively, so this path is only reachable via a race.
- **Autosave failure on `description` / `location`**: inline field error from `applyServerError`; no banner. Existing autosave-form error path.
- **Network failure** on any of the above: the in-flight value remains in the form so the user can retry on the next blur; the banner shows generic copy keyed by `events.settings.general.dates.banner.networkError`.
- **Image upload/remove** is unchanged from v1 (`EventImageControl` owns its own error surface).

## Test Plan

Dashboard pure-helper Vitest tests only (`*.test.ts`, no JSX, no jsdom, no React Testing Library, no MSW), per `apps/dashboard/CLAUDE.md`. Co-located with the helper.

- **`event-date-chip.ts`** — `getChipRowDefaults(kind)`:
  - Each of `show-day | load-in | load-out | rehearsal | other` returns the right `{ name, isShowDay }` per the matrix in Validation Rules.
  - Only `show-day` sets `isShowDay: true`.
  - `other` returns `name: null`.
  - Localized chip labels do not leak into `name`; tests assert against the translation-key result, not the rendered string.
  - Unknown kind falls back to `other` semantics.
- **`event-date-form.ts`** — extensions:
  - `validateEventDateRow(row, rows)` returns each tagged union for the matching input: missing-start; missing-end; end-equal-start (error); end-before-start (error); overlap-with-other-rows (closed/open boundary, no overlap when rows touch at exactly one instant); ok; last-date when only one persisted row remains; no last-date when transient rows exist. Row ignores itself when checking overlap.
  - `duplicateEventDateRow(row)` copies `name`, `isShowDay`, `startsAt`, `endsAt` verbatim; the returned row has no `id`; does not crash when `name` is `null` or timestamps are blank.
  - `getCardBannerState(rowValidations)` returns `"error"` when any row has any error, `"warning"` when only warnings, `null` when clean. Errors take precedence over warnings.
  - Existing `mapEventDateError` gains a `missing-end` mapping if a server error ever surfaces it.
- **`event-settings-autosave.ts`** — expansion:
  - `EventSettingsField` widens to include `description` and `location`.
  - `getEventSettingsAutosaveDecision` for `description` / `location`: `noop` when trimmed value equals saved value; `invalid` when over the schema max length; `submit` otherwise. Empty string maps to `null` at the patch boundary; whitespace-only trims to empty and submits as `null`.
  - `getEventSettingsPostSaveAction` returns `kind: "none"` for both new fields.
- **Memberships helpers** (unchanged from v1): role-change orchestration helper (revoke→grant ordering + partial-failure handling); event-role filter helper (`scope === 'event'`).
- **Backend**: existing `updateEvent` / event-date / grant-revoke integration tests cover enforcement (uniqueness, overlap, event-scoped role required, active member required, duplicate rejection, permission gates, last-date guard). No new backend tests are needed unless a new query/argument is introduced.
- **Manual verification** (refresh of v1 list):
  - Open Settings → General; confirm the create-event card layout for Event basics + Dates only; no Status footer; no standalone archived banner; no Guestlists / Items sections.
  - Edit name → blurs to commit; the page-level "Saved" tag flips.
  - Edit description (multi-line) → blurs to commit; clearing it persists as `null`.
  - Edit location (single-line) → blurs to commit; clearing it persists as `null`.
  - Edit timezone → commits on selection.
  - Replace and remove image (unchanged).
  - Add a row via each quick-add chip; confirm the resulting `{ name, isShowDay }` matches the matrix; `+ Other` shows the "Untitled" placeholder.
  - Edit a transient row's starts and ends; first valid blur creates the row (transient → persisted) via `createEventDate`.
  - Toggle the ShowDay pill on a persisted row → commits via `updateEventDate`.
  - Duplicate a row → verbatim copy; resulting overlap warn renders inline; commit blocked until the user edits the duplicate.
  - Remove a row → the last remaining persisted row hides its remove button.
  - Trigger end-before-start, missing-end, missing-start → per-row error caption + card banner with `tone="error"`.
  - Trigger overlap → per-row warn chip + card banner with `tone="warning"`.
  - Change slug → confirm dialog appears; on accept the URL updates and the old slug stops resolving; collision rejected.
  - Verify a check-in-staff user without `event.settings.manage` (or without `event.update`) cannot edit (full read-only view).
  - Archive the event → all fields read-only; chip tray, duplicate, and remove hidden; inline `AlertMessage` shown at the top of the Event basics card.
  - Memberships sub-page is unchanged from v1; smoke-test add / change-role / revoke and the empty state.

## Open Questions

- ~~**Permission for identity edits**~~: **Resolved** — General edit affordances require both `event.settings.manage` and `event.update` (see Implementation Notes v1); backend enforces both keys.
- **General sub-page non-identity config**: any additional per-event settings beyond identity + dates + memberships in MVP, or is the current scope the full surface?
- **Listing implicit access**: whether to surface (read-only) that Owner/Admin workspace roles have workspace-wide event access alongside explicit memberships, to avoid an "empty members" misread.

## Rollout/Migration Notes

- Depends on `0024` (shell + settings route slot + route context). `0028` (event create + lifecycle) is downstream of this revision: post-revision, **`0028` consumes the shared components owned by `0025`** rather than the other way around (see Implementation Notes v2). A companion edit to `docs/specs/0028-event-create-and-lifecycle.md` flips its "extract shared event form primitives" wording to "consume the shared event form primitives owned by `0025`" — see that spec's Goals bullet and "Shared primitives" note for the exact change.
- No data migration. Schema is unchanged. Existing `events.description` / `events.location` rows render as empty when `null`; existing `event_dates` rows render with their stored `name` (or the "Untitled" placeholder) and `is_show_day` value unchanged.
- Dashboard-first; run `pnpm codegen` after the `EventBySlug` and `update-event` document edits land. Run `pnpm verify` before shipping.
- Removed dashboard components: `EventDatesEditor`, `EventDateFormDialog`, and the v1 `EventArchivedBanner` wrapper above the General form (replaced by an inline `AlertMessage` inside the Event basics card). Sweep orphan i18n keys under `events.settings.general.dates.removeConfirm.*` and any modal-specific copy.
