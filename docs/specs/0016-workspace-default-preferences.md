# Workspace Default Preferences

## Status

shipped

Implementation landed on `main` (workspace fields, validation, GraphQL
surface, Time & region UI, i18n, and activity formatting). The two
verification items that previously held this spec at `shipped-with-gaps`
— DB-backed integration verification and the
[task 13](../tasks/0016-workspace-default-preferences/13-manual-qa.md)
manual QA pass — are now completed and logged; see **Closeout
verification (2026-05-22)** below. The task directory under
[docs/tasks/0016-workspace-default-preferences/](../tasks/0016-workspace-default-preferences/)
is an implementation record plus verification checklist, not a new
source of unimplemented behavior.

## Audit notes (2026-05-21)

- Status as of this audit: `shipped-with-gaps` (superseded 2026-05-22 —
  see **Closeout verification (2026-05-22)**; now `shipped`).
- Evidence:
  - Migration `apps/api/src/db/migrations/0004_married_madripoor.sql`
    adds the `workspace_start_of_week` enum and the three nullable
    columns.
  - GraphQL surface in `apps/api/schema/workspace.schema.graphql`
    (`WorkspaceStartOfWeek` enum + new `Workspace`/`UpdateWorkspaceInput`
    fields).
  - Mutation wiring at
    [apps/api/src/modules/workspaces/mutations/update-workspace.ts](../../apps/api/src/modules/workspaces/mutations/update-workspace.ts),
    patch builder at `…/workspace/patches.ts`, runtime timezone helper at
    `…/workspace/timezone.ts` with unit tests.
  - Backend integration coverage at
    `apps/api/src/modules/workspaces/workspace/resolvers.integration.test.ts`.
  - Dashboard surface at
    [apps/dashboard/src/modules/workspaces/settings/components/time-region-section.tsx](../../apps/dashboard/src/modules/workspaces/settings/components/time-region-section.tsx)
    with activity-feed labels in `…/activity/lib/activity-feed.ts`.
- Remaining gaps (closed 2026-05-22): see **Closeout verification
  (2026-05-22)** below.

## Closeout verification (2026-05-22)

Both outstanding gaps are now verified and logged; the spec moves from
`shipped-with-gaps` to `shipped`.

### DB-backed integration verification (`TEST_DATABASE_URL` set)

Command:

```
TEST_DATABASE_URL=postgresql://ado_user:…@…:5432/ado_db_test \
  pnpm --filter @runsheet/api exec vitest run \
  --config vitest.integration.config.ts src/modules/workspaces/
```

Result: **10 files, 116/116 passed** — including
`workspace/resolvers.integration.test.ts` (18 preference tests:
persistence, `INVALID_TIMEZONE`/locale/start-of-week rejection with no
partial update, clear-to-null, no-op short-circuit, single
`workspace.updated` row with snake_case keys, partial patch over null
columns, unauth/forbidden) and `workspace/deactivation.integration.test.ts`
(the 0015 deactivation gate on preference edits).

Supporting suite (same day): `pnpm typecheck` 12/12 packages clean;
`pnpm test` all unit suites pass (api 357, dashboard 604, …);
`VITE_API_URL=https://api.example.invalid pnpm build` 15/15 tasks. The
aggregate `pnpm test:integration` surfaces two **unrelated, pre-existing**
failures outside this spec — `@runsheet/events` publish-domain-event
(cross-package DB parallelism; passes in isolation) and
`@runsheet/database` workspace-billing (a sync/async `.rejects.toThrow`
mismatch). Neither touches workspaces; both are out of this closeout's
scope.

### Manual QA — task 13 (live preview, 2026-05-22)

Runner: agent + preview workflow, dashboard `:3300` → API `:3000`, seeded
`admin@runsheet.events` / `viewer@runsheet.events`. The per-item result log
lives in
[13-manual-qa.md](../tasks/0016-workspace-default-preferences/13-manual-qa.md).
Verified live: empty/null fallback copy; set timezone → autosave →
DB-persisted + one `workspace.updated` row
`{default_timezone:{from:null,to:"Europe/Amsterdam"}}`; inline preview in
a `role=status` / `aria-live="polite"` region; clear-to-null →
`{from:"Europe/Amsterdam",to:null}`; invalid input rejected
(`INVALID_TIMEZONE` path `defaultTimezone`, `INVALID_INPUT` path
`defaultLocale`, enum rejection) with **no partial update** and no
activity rows for failures; Viewer read-only (controls disabled, no Save,
values + fallback visible); mobile 375px stacking; clean console; activity
rows written with snake_case keys and the humanized labels covered by
`activity-feed.test.ts`. Screenshots captured for empty/null, Owner-edit,
and Viewer read-only; the error path was exercised via direct mutation
(the task's devtools method). DB restored to the seeded null state after
QA.

Residuals (non-blocking; acceptance criteria 1–8 are met):

- **Screen-reader announcement quality** was not performed (an agent
  cannot run VoiceOver/NVDA). The ARIA wiring it depends on — three
  `role="status"` / `aria-live="polite"` regions and disabled controls —
  is present in the live DOM and unit-tested. Recommend a human
  VoiceOver/screen-reader spot-check.
- **Read-only uses the native `disabled` attribute** rather than
  `aria-disabled="true"` as the §UI Notes wording suggested. This still
  satisfies acceptance criterion 4 (read-only, values + fallback visible,
  no autosave) and is screen-reader-announced, but native `disabled`
  removes the control from tab order — a minor variance from the spec's
  focusable-but-disabled intent. Optional follow-up.
- **An invalid enum sent as a GraphQL *variable*** (e.g. `startOfWeek:
  "FRIDAY"`) returns a masked `INTERNAL_SERVER_ERROR`, whereas an inline
  literal returns a clean `GRAPHQL_VALIDATION_FAILED`. This is a
  cross-cutting GraphQL-Yoga variable-coercion masking behavior (affects
  any enum input), not specific to 0016, not reachable through the
  combobox-constrained UI, and the mutation is correctly rejected with no
  partial update. Candidate for a separate API-robustness follow-up.

### Event-create forward contract (reaffirmed)

The event-create timezone prefill remains a **forward contract only** — no
event form exists. Event creation MUST prefill `events.timezone` from
`workspace.default_timezone` when non-null, falling back to the viewer's
`Intl.DateTimeFormat().resolvedOptions().timeZone` when null (see §D3, the
Acceptance Criteria forward-contract section, and `events.md`). This
remains an explicit dependency/acceptance criterion for the upcoming event
create/edit spec; 0016 ships no event code.

## Context

[0005-workspace-settings.md](0005-workspace-settings.md) shipped the
`/:workspaceSlug/settings` page with a **Time & region** placeholder.
This spec turns that section into a persisted workspace-preferences
surface. The workspaces domain doc now lists `default_locale`,
`default_timezone`, and `start_of_week` as current workspace record
fields.

Every event carries its own required timezone (`events.timezone`, see
[docs/domains/events.md](../domains/events.md)) and the dashboard
renders dates and times using `Intl.DateTimeFormat`. Workspace-level
defaults are now stored on the workspace row. Existing user profile
`language` and `timezone` fields, introduced by
[0009-user-account-and-profile.md](0009-user-account-and-profile.md),
remain separate from this spec's workspace `default_locale` and
`default_timezone` fields.

This spec promotes workspace-level defaults from "Optional future fields" to a real, persisted, editable shape. Three nullable columns are added to `workspaces`: `default_timezone`, `default_locale`, and `start_of_week`. The existing `updateWorkspace` mutation, the existing `workspace.update` permission, and the existing `workspace.updated` activity type are reused. The disabled Time & region section is rewritten in place into a real, autosaving form.

The new defaults are non-authoritative: the saved `events.timezone` on any event remains the source of truth for that event, and per-user preference editing is intentionally not introduced.

Affected personas: Owner and Admin (write access via `workspace.update`); Event Creator, Guestlist Manager, Check-in Staff, and Viewer (read-only). Portal contacts must not reach this surface ([workspaces.md §Portal Boundary](../domains/workspaces.md)).

## Goals

- Add three optional workspace-level defaults — `defaultTimezone` (IANA), `defaultLocale` (BCP 47, from a curated MVP allowlist), and `startOfWeek` (enum `sunday | monday`) — editable by callers with `workspace.update` from the existing Time & region section in `/:workspaceSlug/settings`.
- Persist the new values as nullable columns on the `workspaces` row, surfaced on the `Workspace` GraphQL type and the `UpdateWorkspaceInput` input.
- Reuse the existing `updateWorkspace` mutation, `workspace.update` permission, and `workspace.updated` activity type so the change is a focused extension, not a parallel surface.
- Rewrite the Time & region section into a real autosaving form (timezone Combobox, locale Combobox, start-of-week Combobox) with permission-aware read-only state and explicit fallback copy when a value is null.
- Document the forward contract that future event creation MUST prefill `events.timezone` from `defaultTimezone` when non-null. The contract lives in this spec; the form itself is owned by a future event-creation spec.

## Non-Goals / Out of Scope

- **Per-user workspace-default overrides.** Existing user profile
  `language` and `timezone` fields are owned by
  [0009-user-account-and-profile.md](0009-user-account-and-profile.md).
  This spec does not add per-user date/number formatting overrides
  for workspace defaults, nor does it let a user override a
  workspace's `default_locale`, `default_timezone`, or
  `start_of_week`.
- **Per-event override changes.** Events already own [`events.timezone`](../domains/events.md); this spec does not change that.
- **UI text language switching.** The dashboard is English-only ([`packages/i18n/src/types.ts` — `locales = ["en"]`](../../packages/i18n/src/types.ts)). `defaultLocale` does not switch UI language.
- **Email template language selection.** Per-locale email rendering depends on [0010-transactional-email-infrastructure.md](0010-transactional-email-infrastructure.md) supporting per-locale templates. Email locale routing is a future 0010 follow-up.
- **12-hour vs 24-hour as a separate field.** Display hour format is derived from `defaultLocale` via `Intl.DateTimeFormat` and is not modeled as a distinct setting.
- **Currency, fiscal year, reporting periods, default event-name format.** [`docs/product/vision.md`](../product/vision.md) excludes accounting/invoicing; these are not added by this spec.
- **Onboarding/creation-time prompts** for the three defaults. Workspace creation does not require them; columns are nullable. Future onboarding work belongs to a separate spec.
- **Backfill of existing workspaces.** Existing rows remain null on migration; behavior is unchanged until a value is explicitly set.
- **Event-creation UI changes.** The new-event form does not exist today (`apps/dashboard/src/routes/_app/$workspaceSlug/events/$eventId.tsx` is an `UnfinishedRouteState`). This spec records the prefill contract but ships no event-form code.
- **Reports formatting integration.** No reports surface exists. Reports honoring the new defaults is deferred to a future reports spec.
- **Timezone abbreviation / DST rendering policy** beyond what `Intl.DateTimeFormat` already produces.
- **New permission keys, new activity types, new mutations.** This spec extends the existing primitives only.

## Product Docs Consulted

- [docs/README.md](../README.md)
- [docs/product/mvp.md](../product/mvp.md) §Workspaces
- [docs/product/vision.md](../product/vision.md)
- [docs/product/glossary.md](../product/glossary.md) — workspace, workspace settings
- [docs/product/core-flows.md](../product/core-flows.md) §Flow 1: Workspace Setup

## Domain Docs Consulted

- [docs/domains/workspaces.md](../domains/workspaces.md) §Workspace Settings, §Workspace Record, §Workspace Update, §Activity History, §Security Rules
- [docs/domains/users-roles-and-permissions.md](../domains/users-roles-and-permissions.md) §User Record, §Workspace Permissions, §Authorization Rules
- [docs/domains/events.md](../domains/events.md) §Event Record, §Creating an Event, §Invariants
- [docs/domains/activity.md](../domains/activity.md) §Workspace Activity, §Recording Field Changes, §Security Rules
- [docs/domains/reports.md](../domains/reports.md) — referenced only; no current consumption.
- [docs/ai/CONVENTIONS.md](../ai/CONVENTIONS.md) §Data Model Naming, §Activity Conventions, §Permission Naming, §MVP Versus Future
- [docs/dev/operating-manual.md](../dev/operating-manual.md) §4, §5, §7, §9, §12, §13

## Decisions Applied

- **D1 — Field set.** Ship `defaultTimezone`, `defaultLocale`, and `startOfWeek`. Defer default event-name format, currency, fiscal year, and reporting-period customization. 12h/24h is **not** a separate field; it is derived from `defaultLocale` via `Intl.DateTimeFormat`.
- **D2 — Override hierarchy / authority.** Workspace defaults are *defaults*, not overrides on persisted event state. Saved `events.timezone` remains authoritative for that event. Per-user preferences are out of scope and must not be introduced now. Future user preferences may affect viewer-side display formatting only unless a later spec changes persisted event semantics.
- **D3 — Event creation (forward contract).** Future event-creation work MUST prefill `events.timezone` from `workspace.default_timezone` when non-null, falling back to the viewer's `Intl.DateTimeFormat().resolvedOptions().timeZone` when null. The user may change the value before save. Existing events are never backfilled or mutated. This spec ships no event-form code.
- **D4 — Reports / activity rendering.** Reports surface does not exist; future report formatting consuming the defaults is documented as a forward contract only. The workspace activity feed continues using the viewer's browser locale and timezone for rendering, exactly as today.
- **D5 — Locale scope.** `defaultLocale` affects date and number formatting only. It does **not** switch UI language. It does **not** select email template language in MVP. Email localization remains future and depends on [0010-transactional-email-infrastructure.md](0010-transactional-email-infrastructure.md).
- **D6 — Validation.**
  - Timezone: nullable string. `@runsheet/validation` owns the syntactic schema only (trimmed, max-length, nullable, mirroring the existing `trimmedNullableTimezone`). Runtime IANA validation happens server-side in `apps/api/src/modules/workspaces/workspace/timezone.ts` using `new Intl.DateTimeFormat(undefined, { timeZone: value })` constructor validation, mirroring the [`apps/api/src/modules/users/mutations/update-me.ts`](../../apps/api/src/modules/users/mutations/update-me.ts) precedent.
  - Locale: curated allowlist exported from `@runsheet/validation` as a Zod enum. The same values back the dashboard dropdown. Do not use `Intl.supportedValuesOf("calendar")`. Do not introduce broad `Intl.Locale` parsing for MVP.
  - Start of week: persisted finite-state enum with values `sunday`, `monday` — not an integer 0–6. The DB enum lives at `apps/api/src/db/enums/workspaces.ts` as `workspaceStartOfWeekValues = ["sunday", "monday"] as const`, re-exported from `src/db/enums/index.ts`. The GraphQL enum is `WorkspaceStartOfWeek`. This follows [operating-manual.md §7 and §12](../dev/operating-manual.md) for persisted finite-state values.
- **D7 — UI placement.** Enable the existing Time & region section in `/:workspaceSlug/settings`. Rewrite `time-region-section.tsx` **in place** — the existing implementation is cosmetic placeholder code, not a real form. Editable for callers with `workspace.update`; read-only for callers without it. Reuse autosave conventions from `WorkspaceSettingsForm`. Reuse the searchable Combobox pattern from [`apps/dashboard/src/modules/account/components/timezone-field.tsx`](../../apps/dashboard/src/modules/account/components/timezone-field.tsx). Do not add a new route.
- **D8 — Activity.** Reuse `workspace.updated`. Do not add a `workspace.preferences_changed` type. Field-delta metadata keys are snake_case DB column names — `default_timezone`, `default_locale`, `start_of_week` — matching the existing `logo_file_id` precedent. One activity row per `updateWorkspace` mutation; multi-field updates collapse into one row. Do not log derived preview strings. Do not log the viewer's browser locale or timezone.
- **D9 — Null / default behavior.** All three DB columns are nullable. Existing workspaces remain null on migration; no backfill. Values can be cleared back to null through the form. Null `defaultTimezone` ⇒ the future event form falls back to the viewer's browser timezone. Null `defaultLocale` ⇒ formatting follows the viewer/browser locale. Null `startOfWeek` ⇒ locale/browser fallback. The UI displays explicit fallback copy (see §UI Notes), not empty values.
- **D10 — Workspace creation defaults.** New workspaces do not require these fields. No backend browser-guessing. Columns remain nullable at creation. Future onboarding prompts may set them later but are out of scope here.
- **D11 — API shape.** Extend the existing `UpdateWorkspaceInput` and `updateWorkspace` mutation. Reuse `workspace.update` permission. No new permission key. Generalize the existing "at least one field" `.refine` on `updateWorkspaceInputSchema` to accept any of `name`, `slug`, `defaultTimezone`, `defaultLocale`, or `startOfWeek`. **Explicit `null` counts as an intentional supplied value** that clears the preference; an absent (`undefined`) key is a no-op for that field.
- **D12 — Naming.** GraphQL fields on `Workspace` are `defaultTimezone: String`, `defaultLocale: String`, `startOfWeek: WorkspaceStartOfWeek`. Mirrored on `UpdateWorkspaceInput` as optional/nullable. DB columns are `default_timezone text NULL`, `default_locale text NULL`, `start_of_week workspace_start_of_week NULL`. Activity metadata keys use the snake_case DB column names, not the GraphQL field names.
- **D13 — Formatting helper ownership.** Dashboard-local helpers only — co-located beside the section under `apps/dashboard/src/modules/workspaces/settings/lib/`. No new shared package. Backend validates input only; it does not format display values.
- **D14 — Option sources.** Timezone dropdown reuses [`getTimezoneOptions()` from `apps/dashboard/src/modules/account/lib/timezone-options.ts`](../../apps/dashboard/src/modules/account/lib/timezone-options.ts). Locale dropdown reads the curated values exported by `@runsheet/validation`. Start-of-week dropdown reads the GraphQL enum / local mapping. No external dependency.

## Data Model Changes

Three nullable columns are added to `workspaces`:

- `default_timezone text NULL` — IANA timezone identifier (for example `Europe/Amsterdam`). Validated at write time by the runtime helper described in §Validation Rules.
- `default_locale text NULL` — BCP 47 locale tag (for example `en-US`, `en-GB`, `nl-NL`). Validated against a curated allowlist defined in `@runsheet/validation`.
- `start_of_week workspace_start_of_week NULL` — Postgres enum with values `sunday`, `monday`.

The Postgres enum `workspace_start_of_week` is introduced. Its values live at `apps/api/src/db/enums/workspaces.ts`:

```ts
export const workspaceStartOfWeekValues = [
  "sunday",
  "monday",
] as const;
export type WorkspaceStartOfWeek = (typeof workspaceStartOfWeekValues)[number];
```

The enum is re-exported from `src/db/enums/index.ts`, consumed by the Drizzle schema for `pgEnum("workspace_start_of_week", workspaceStartOfWeekValues)`, and mirrored as a GraphQL enum `WorkspaceStartOfWeek`. This follows [operating-manual.md §7 and §12](../dev/operating-manual.md): persisted finite-state values live under `src/db/enums/` and are imported by both schema and resolvers, never duplicated as string unions.

A single additive Drizzle migration is generated via `pnpm db:generate`. There is no backfill; existing `workspaces` rows are left with all three columns set to NULL.

The existing `workspaces` columns (`id`, `name`, `slug`, `logo_file_id`, `created_at`, `updated_at`) are unchanged.

## API or Handler Changes

The GraphQL surface gains three nullable fields on the `Workspace` type and three matching optional/nullable fields on the `UpdateWorkspaceInput` input. The `WorkspaceStartOfWeek` enum is added:

```graphql
enum WorkspaceStartOfWeek {
  SUNDAY
  MONDAY
}

type Workspace {
  # ... existing fields
  defaultTimezone: String
  defaultLocale: String
  startOfWeek: WorkspaceStartOfWeek
}

input UpdateWorkspaceInput {
  name: String
  slug: String
  defaultTimezone: String
  defaultLocale: String
  startOfWeek: WorkspaceStartOfWeek
}
```

The existing mutation signature does not change:

```graphql
updateWorkspace(workspaceId: ID!, input: UpdateWorkspaceInput!): Workspace!
```

The existing resolver at `apps/api/src/modules/workspaces/mutations/update-workspace.ts` is extended with the following behavior, preserving its current structure (`requireWorkspacePermission` → `parseInput` → load current → `buildWorkspacePatch` → `diffFields` → no-op short-circuit → transaction → `recordWorkspaceUpdated` → mapper):

1. After Zod validation, if `defaultTimezone` is present and non-null, call the runtime timezone helper (`apps/api/src/modules/workspaces/workspace/timezone.ts`). The helper throws an `INVALID_TIMEZONE` `ApiError` (`path: ["defaultTimezone"]`) if `new Intl.DateTimeFormat(undefined, { timeZone: value })` throws.
2. The locale validation is enforced by the Zod enum at `@runsheet/validation`; resolver code does not re-validate the locale list at runtime.
3. The start-of-week validation is enforced by the GraphQL enum and the matching Zod schema; resolver code does not re-validate.
4. `buildWorkspacePatch` is extended to forward each of the three new keys when present in the parsed input. Explicit `null` is preserved (clears the column); `undefined` is dropped (no-op for that field).
5. `diffFields` continues to compute the per-field `{ from, to }` deltas. The new fields participate naturally; unchanged keys are excluded.
6. If the diff is empty, the resolver short-circuits without writing activity, exactly as today.
7. Otherwise the transaction writes the patch via `repos.workspaces.update(workspaceId, patch)` and records one `workspace.updated` activity row via `recordWorkspaceUpdated(repos, { workspaceId, actorUserId, workspaceName, changes })`. The `changes` metadata uses snake_case keys exclusively.

The repository at `apps/api/src/db/repositories/workspaces.repo.ts` is extended so `UpdateWorkspaceInput` (the repo-local type) and the `update` method's set patch include the three new columns. The mapper at `apps/api/src/modules/workspaces/workspace/mapper.ts` is extended so `toGraphQLWorkspace` exposes the three new fields directly from the row.

The dashboard adds handwritten gql.tada documents that extend the existing workspace fragment with the three new fields and accept them in the `updateWorkspace` mutation payload per [operating-manual.md §9](../dev/operating-manual.md). No new hook files are required; the existing `useWorkspaceSettings` / `useUpdateWorkspace` shape is extended.

## Permissions

Backend authorization is mandatory. Frontend permission checks are convenience only. The backend evaluates every mutation through the workspace-scoped sequence in [0001-core-foundation.md §Permission Rules](0001-core-foundation.md) via `requireWorkspacePermission(ctx, workspaceId, "workspace.update")`.

Workspace isolation is enforced server-side. The mutation derives `workspaceId` from a verified membership context. The frontend never persuades the backend of a workspace identity.

Action → permission key (all keys already exist in [0001-core-foundation.md §Permission catalog](0001-core-foundation.md)):

| Action | Permission key | Scope |
|---|---|---|
| View Time & region values | `workspace.view` | workspace |
| Update `defaultTimezone` / `defaultLocale` / `startOfWeek` | `workspace.update` | workspace |

**No new permission key is introduced.** `workspace.manage_settings` is reserved for a future toggles surface and is not exercised here.

Frontend permission-aware UI (convenience only):

- Render the Time & region section read-only when the viewer lacks `workspace.update`. Do not hide the section.
- Disable autosave wiring (no `commitField` call) when the viewer lacks `workspace.update`.

Self-lockout prevention: preference edits do not touch role or membership state. No additional guard is needed.

Workspace deactivation interaction: once [0015-workspace-deactivation-and-deletion.md](0015-workspace-deactivation-and-deletion.md) ships, the standard `requireWorkspacePermission` rejects deactivated workspaces by default. Preference editing inherits that gate automatically; this spec does not use the `allowDeactivated: true` opt-out.

## Activity Log

Per [activity.md §Workspace Activity](../domains/activity.md) and [0001-core-foundation.md §Activity Log](0001-core-foundation.md), successful updates record:

- `workspace.updated` — target: workspace. Metadata uses the `{ field: { from, to } }` shape directly at the metadata top level. Field-delta keys are the **snake_case DB column names**:
  - `{ "default_timezone": { "from": null, "to": "Europe/Amsterdam" } }`
  - `{ "default_locale": { "from": "en-GB", "to": "nl-NL" } }`
  - `{ "start_of_week": { "from": null, "to": "monday" } }`
  - Combined update example: `{ "default_timezone": { "from": null, "to": "Europe/Amsterdam" }, "default_locale": { "from": null, "to": "en-GB" } }`
  - Clear example: `{ "default_locale": { "from": "en-NL", "to": null } }`

Activity rules:

- **One activity row per `updateWorkspace` mutation.** Multi-field changes are collapsed into a single row whose metadata contains every changed field.
- No new activity type is introduced. The `logo_file_id` precedent from 0005 is followed.
- Do **not** include derived preview strings (e.g. `"12:00 PM GMT+2 in Europe/Amsterdam"`).
- Do **not** include the viewer's browser locale or timezone.
- Activity creation runs inside the same transaction as the column update via the existing `recordWorkspaceUpdated` helper.
- Metadata constraints in [activity.md §Security Rules](../domains/activity.md) and [CONVENTIONS.md §Activity Conventions](../ai/CONVENTIONS.md) continue to apply; the new field values are plain strings and never sensitive.

## File Handling, If Relevant

Not applicable. This spec does not introduce or consume file kinds, ownership, or upload mechanics.

## Token/Code Handling, If Relevant

Not applicable. This spec does not introduce or consume token-based credentials.

## Validation Rules

Validation is implemented in two layers:

**Layer 1 — `@runsheet/validation` (portable, Zod):**

- `workspaceLocaleSchema = z.enum([...])` — curated MVP allowlist; values exported as `workspaceLocaleValues` for the dashboard dropdown.
- `workspaceStartOfWeekSchema = z.enum(["sunday", "monday"])` — values exported as `workspaceStartOfWeekValues` and mirror the DB enum.
- Timezone uses the existing `trimmedNullableTimezone` shape: trimmed string, max length 64, `null` after trim coercion. Syntactic only — no runtime IANA membership check at this layer (per operating-manual §12 portability rules; `@runsheet/validation` is consumed by the dashboard).
- `updateWorkspaceInputSchema` is extended to accept `defaultTimezone`, `defaultLocale`, and `startOfWeek` as optional/nullable. The existing `.refine` that requires at least one field present is generalized to accept any of `name`, `slug`, `defaultTimezone`, `defaultLocale`, or `startOfWeek`. **Explicit `null` counts as an intentional supplied value** (clears the preference); only `undefined` is treated as "field not provided."

**Layer 2 — API-local runtime helper:**

- `apps/api/src/modules/workspaces/workspace/timezone.ts` exports `assertValidTimezone(value: string): void` (and/or a non-throwing variant) which calls `new Intl.DateTimeFormat(undefined, { timeZone: value })` inside a `try`/`catch`, throwing an `ApiError` with code `INVALID_TIMEZONE` and `path: ["defaultTimezone"]` on failure. This mirrors the existing `update-me.ts` precedent.
- The helper is called from `update-workspace.ts` only when `parsed.defaultTimezone` is a non-null string.
- The helper is not exposed through `@runsheet/validation`; it lives in the workspaces module and is server-only.

Locale and start-of-week values are fully validated by Zod and GraphQL enums; no additional server-side validation is required.

Existing `name` and `slug` validation behavior is unchanged.

## State Transitions

Not applicable. The new fields are scalar preferences with no lifecycle states. Values transition freely between `null`, any allowed value, and back to `null`.

## UI Notes

### Route

- `/:workspaceSlug/settings` — workspace settings index page, owned by [0005-workspace-settings.md](0005-workspace-settings.md). This spec rewrites the Time & region section inside the same page. **No new route.**

### Component

`apps/dashboard/src/modules/workspaces/settings/components/time-region-section.tsx` is rewritten in place. The existing component is cosmetic placeholder code (hard-coded options, `onValueChange={() => undefined}`, custom DropdownMenu); it is replaced with a real autosaving form that mirrors `WorkspaceSettingsForm`'s shape. The file path and the index-page composition (`workspace-settings-index-page.tsx`) do not change.

### Section structure

Inside the existing `SettingsPanel` / `SettingsPanelGroup`:

1. **Default timezone** row — searchable `Combobox` from `@runsheet/ui` (the same shape as [`apps/dashboard/src/modules/account/components/timezone-field.tsx`](../../apps/dashboard/src/modules/account/components/timezone-field.tsx)). Options come from [`apps/dashboard/src/modules/account/lib/timezone-options.ts` `getTimezoneOptions()`](../../apps/dashboard/src/modules/account/lib/timezone-options.ts). The Combobox supports a "Clear" affordance writing `null`.
2. **Default locale** row — searchable `Combobox`. Options come from the curated `workspaceLocaleValues` exported by `@runsheet/validation`. "Clear" writes `null`.
3. **Start of week** row — `Combobox` (or short `Select`) with two options: `sunday` → "Sunday", `monday` → "Monday". "Clear" writes `null`.

### Autosave

Each row autosaves on `Combobox` value change via a `commitField(...)` call matching the identity form's pattern (`useAutosaveForm`-style). Per-field `savingField` / `savedField` indicators are rendered using `SettingsInlineStatus`. One `workspace.updated` activity row is written per mutation; the backend collapses multi-field rapid changes into a single row only when they arrive in the same `updateWorkspace` payload. The dashboard fires one mutation per field commit, so each user action produces its own activity row — consistent with the identity-form behavior.

### Permission gating

The viewer's permissions come from `workspace.permissions.includes("workspace.update")`. When false:

- The form is rendered with `readOnly = true`; Combobox triggers are disabled (`aria-disabled="true"`).
- No `commitField` call is wired.
- Current values (or the null-fallback copy below) are visible.

The frontend gate is a convenience; the backend re-checks `workspace.update` and would reject any direct mutation.

### Fallback copy when a value is `null`

- **Default timezone**: "Uses browser default" as the Combobox empty-state label; helper text references the viewer's resolved timezone for clarity.
- **Default locale**: "Uses viewer locale"; helper text states "Dates and numbers will be formatted for the viewer's locale."
- **Start of week**: "Uses locale default"; helper text states "Calendars will start the week based on the viewer's locale."

The null-state UI is informative, not empty. "Not set" is acceptable as a secondary read-only-mode label for callers without `workspace.update`.

### Inline preview

Under the timezone row only, render a single contextual preview showing the current formatted time in the effective timezone, for example "{time} in {resolvedTimezone}". Use a dashboard-local helper (see §D13 location below). Do not render previews under the locale or start-of-week rows; they would be noise.

### i18n

All copy lives under the `workspaceSettings.timeRegion.*` namespace in `@runsheet/i18n`. Add per-field keys for `label`, `helper`, `fallback`, and (for timezone only) `preview`. Add start-of-week option labels under `workspaceSettings.timeRegion.startOfWeek.options.{sunday,monday}`. **Remove the existing placeholder `comingSoon` keys** that the old non-functional section relied on. No runtime locale switching is introduced.

### Activity feed labels

Extend `FIELD_LABELS` in [`apps/dashboard/src/modules/workspaces/activity/lib/activity-format.ts`](../../apps/dashboard/src/modules/workspaces/activity/lib/activity-format.ts) with entries for the three new snake_case keys:

- `default_timezone` → "Default timezone"
- `default_locale` → "Default locale"
- `start_of_week` → "Start of week"

This prevents the generic underscore-humanizer from rendering the labels verbatim.

### Loading, empty, error

- **Loading**: per-row skeleton inside the existing settings page skeleton; controls disabled while loading.
- **Empty / no results**: not applicable; the workspace always exists for the active route.
- **Error**: mutation errors raise the existing destructive toast; field-scoped validation errors render under the offending input. The known error codes are `INVALID_TIMEZONE`, plus the Zod-derived validation errors for locale and start-of-week.

### Mobile

Rows stack vertically. Combobox triggers go full-width on narrow screens. No sticky save footer (autosave).

### Keyboard and focus

- Tab order: timezone → locale → start-of-week → (next section, Danger zone).
- Combobox keyboard behavior (open with Enter/Space, navigate with arrow keys, close with Escape, select with Enter) is supplied by `@runsheet/ui`. No additional keymap.

### Accessibility

- Each row is wrapped in `SettingsPanelRow` with `aria-labelledby` pointing at the row label.
- Helper copy and inline preview are associated via `aria-describedby`.
- Read-only state announces `aria-disabled="true"` and uses the same value rendering as the editable state (no visual-only difference).
- The timezone preview is rendered with `role="status"` and `aria-live="polite"` so screen readers announce changes when the value updates.

### What this controls today

The dashboard surface displays one explanatory sentence under the section title to set expectations: "These workspace defaults are stored on the workspace record. Future event creation will use the default timezone to prefill new events; reports and the activity feed continue to use viewer-local formatting." This prevents the expectation that flipping the switch reshapes display globally.

## Test Plan

Test surfaces are constrained by the repo's existing conventions: API tests live in `apps/api/src/**` co-located with sources; integration tests use the suffix `*.integration.test.ts`; dashboard tests are **Vitest-only `*.test.ts` for pure logic** — no `*.test.tsx`, no React Testing Library, no jsdom, no MSW ([operating-manual.md §13](../dev/operating-manual.md), [apps/dashboard/CLAUDE.md](../../apps/dashboard/CLAUDE.md)).

### Backend integration tests

Extend `apps/api/src/modules/workspaces/workspace/resolvers.integration.test.ts` (or the equivalent test owner):

- Accepts valid IANA `defaultTimezone` (for example `Europe/Amsterdam`); the column persists and the mapper exposes it on `Workspace`.
- Rejects an invalid timezone (for example `Mars/Olympus_Mons`) with `INVALID_TIMEZONE` and `path: ["defaultTimezone"]`.
- Accepts an allowlisted `defaultLocale` (for example `en-US`, `nl-NL`); the column persists.
- Rejects an unsupported locale (for example `xx-ZZ`) with `INVALID_INPUT` and `path: ["defaultLocale"]`.
- Accepts each `startOfWeek` value (`sunday`, `monday`); the column persists.
- Rejects an invalid start-of-week (for example `friday`, or an empty string).
- Caller without `workspace.update` is rejected `FORBIDDEN`.
- Cross-workspace caller (member of A, payload targets B) is
  rejected without leaking workspace existence. Current resolver
  behavior is `NOT_FOUND`.
- Unauthenticated caller is rejected `UNAUTHENTICATED`.
- Successful update writes exactly one `workspace.updated` activity row whose metadata contains only the changed field deltas under snake_case keys.
- Combined `name` + `defaultTimezone` + `startOfWeek` update writes one activity row containing all three field deltas.
- No-op repeat (same value) writes no activity row; the resolver returns the workspace unchanged.
- Clearing a field (explicit `null` in the input) persists `null` and writes a `{ "from": "...", "to": null }` delta.
- Pre-existing workspace with all three columns null updates cleanly on a partial patch (no constraint crash).
- Deactivated workspace rejects preference edits via the central guard introduced by [0015](0015-workspace-deactivation-and-deletion.md).

### Validation unit tests

Co-locate beside `packages/validation/src/index.ts` (or in a focused `workspace-preferences.test.ts`):

- `updateWorkspaceInputSchema.parse` succeeds for each new field individually and in combination.
- The generalized `.refine` accepts `{ defaultTimezone: "Europe/Amsterdam" }` alone and still rejects empty `{}`.
- Explicit `null` for any new field passes the `.refine` (clearing is a supplied value).
- Locale allowlist parse failure for `xx-ZZ` has `issue.path === ["defaultLocale"]`.
- `workspaceStartOfWeekSchema` parse failure for an unknown literal.
- Timezone syntactic schema trims whitespace, max-length-limits to 64, coerces empty/whitespace-only to `null`.

### Backend pure unit tests

- `buildWorkspacePatch` forwards the three new keys only when present; preserves `null`; drops `undefined`.
- `diffFields` returns `{ from: null, to: "Europe/Amsterdam" }` for null→value and `{ from: "Europe/Amsterdam", to: null }` for value→null on each new field.
- `diffFields` omits unchanged keys when the patch repeats the current value.
- Timezone helper: `assertValidTimezone("Europe/Amsterdam")` is a no-op; `assertValidTimezone("Mars/Olympus_Mons")` throws an `ApiError` with code `INVALID_TIMEZONE` and `path: ["defaultTimezone"]`.

### Dashboard unit tests (Vitest `*.test.ts` only)

Co-located beside helpers under `apps/dashboard/src/modules/workspaces/settings/lib/`:

- Autosave decision/payload computation: a field with the same value as the saved record does not queue autosave; a valid changed field returns the single-field `updateWorkspace` payload; clearing returns `{ field: null }`.
- Default-value / fallback resolver: given workspace value `null`, returns `{ effective: browserDefault, source: "browser" }`; given a workspace value, returns `{ effective: value, source: "workspace" }`.
- Error mapping for the new server-side codes (`INVALID_TIMEZONE` plus locale and start-of-week Zod errors) to localized i18n keys.
- Activity-feed humanizer covers `default_timezone`, `default_locale`, `start_of_week` via the extended `FIELD_LABELS`.

No `*.test.tsx`, no RTL, no jsdom, no MSW.

### Manual QA (preview workflow)

- An Owner / Admin updates each preference individually; values persist; activity feed shows one row per change with the right humanized delta.
- Clearing each value via the form writes `null`; the documented fallback copy appears.
- A Viewer sees read-only values (or fallback copy when null); no autosave; no Save button.
- Browser locale fallback still drives date rendering when `defaultLocale` is `null`.
- Save/cancel/loading/error states (including the `INVALID_TIMEZONE` toast).
- Keyboard tab order is timezone → locale → start-of-week; Combobox keyboard works end to end.
- Mobile layout: rows stack; Combobox triggers go full-width.
- Screen reader announces "Uses browser default" / "Uses viewer locale" / "Uses locale default" via `aria-describedby` and the `role="status"` / `aria-live="polite"` preview region.
- After updates land, the workspace activity feed shows the new entries with the documented snake_case field labels (`default_timezone` → "Default timezone", etc.).

### Deferred / cannot be tested today

- New-event form prefill from `defaultTimezone` — no form yet. Will be tested when the future event-creation spec implements its form.
- Reports formatting using workspace defaults — no reports surface yet.
- Per-locale email rendering — gated on 0010 follow-up work.
- Per-user override behavior — separate future spec.

## Acceptance Criteria

Ships in this slice today:

1. A caller with `workspace.update` can set, change, and clear `defaultTimezone`, `defaultLocale`, and `startOfWeek` from the Time & region section in `/:workspaceSlug/settings`; values persist on the `workspaces` row.
2. Invalid input (non-IANA timezone, locale outside the curated allowlist, unknown start-of-week) is rejected with a field-level error; no partial update occurs.
3. When a field is null, the UI displays the documented fallback copy ("Uses browser default" / "Uses viewer locale" / "Uses locale default"), not an empty value.
4. A caller without `workspace.update` sees the section read-only with the same values and fallback copy; no autosave is queued.
5. Every successful update writes exactly one `workspace.updated` activity row whose metadata contains only the changed fields under snake_case keys (`default_timezone`, `default_locale`, `start_of_week`); no derived previews, no viewer locale, no other content.
6. Existing workspaces created before this spec render identically until any of the three fields is explicitly set; no behavior change for unset values.
7. Unauthenticated, cross-workspace, and unauthorized mutation attempts are rejected by the existing guards.
8. The dashboard activity feed renders the new field deltas with the documented labels ("Default timezone", "Default locale", "Start of week").

Forward contract — **not** part of this spec's acceptance:

- Future event creation MUST prefill `events.timezone` from `defaultTimezone` when non-null, falling back to the viewer's browser timezone when null. Tested when the event-creation spec ships its form.
- A future reports surface SHOULD honor `defaultTimezone`, `defaultLocale`, and `startOfWeek` for operational consistency. Tested when reports ship.
- Per-locale email rendering depends on [0010-transactional-email-infrastructure.md](0010-transactional-email-infrastructure.md) supporting per-locale templates.
- Per-user overrides depend on a future "Account preferences" spec.

## Required Amendments

When this spec lands, the following docs must be amended. Task `01-amend-existing-docs.md` owns the changes.

| File | Section | Change |
|---|---|---|
| [docs/specs/0001-core-foundation.md](0001-core-foundation.md) | §Non-Goals | Qualify the workspace-preferences/timezone exclusion so the three nullable columns introduced by 0016 are permitted (mirroring the qualification pattern from 0015). |
| [docs/specs/0005-workspace-settings.md](0005-workspace-settings.md) | §Decisions Applied | Replace the "Time & region section renders disabled placeholders" sentence with a pointer to 0016: "Time & region section becomes interactive per 0016; fields are persisted through the existing `updateWorkspace` mutation." |
| [docs/specs/0005-workspace-settings.md](0005-workspace-settings.md) | §Non-Goals / Out of Scope | Remove the "Default workspace timezone" and "Start of week" bullets (now in scope via 0016); leave "First month of fiscal year" deferred. |
| [docs/specs/0005-workspace-settings.md](0005-workspace-settings.md) | §Open Questions | Remove the "Workspace default timezone" and "Start of week and fiscal year" bullets; add a one-line "resolved via 0016" pointer matching the 0014/0015 amendment pattern. |
| [docs/specs/0005-workspace-settings.md](0005-workspace-settings.md) | §UI Notes → Time & region | Replace "All fields render as disabled placeholders…" with a sentence pointing at 0016 for the interactive behavior; preserve the section name. |
| [docs/specs/0005-workspace-settings.md](0005-workspace-settings.md) | §Design References note | Update the "Time & region remains a disabled placeholder" sentence to reflect that the section is now interactive. |
| [docs/domains/workspaces.md](../domains/workspaces.md) | §Workspace Record → "Optional future fields" | Promote `Default locale` and `Default timezone` out of "Optional future fields" into the main suggested fields list; add `Start of week`. Note that defaults are pre-fill values; `events.timezone` remains authoritative. |
| [docs/domains/workspaces.md](../domains/workspaces.md) | §Workspace Settings examples | Reconcile drift with the Workspace Record list: ensure `Default locale`, `Default timezone`, and `Start of week` all appear. |
| [docs/domains/workspaces.md](../domains/workspaces.md) | §Workspace Update examples | Add "Update default timezone / locale / start of week" to the example list. |
| [docs/domains/activity.md](../domains/activity.md) | §Workspace Activity catalog | Add a one-line note under `workspace.updated` that field-delta metadata may include snake_case `default_timezone`, `default_locale`, and `start_of_week` keys, matching the `logo_file_id` precedent. |
| [docs/domains/events.md](../domains/events.md) | §Creating an Event | Add a sentence: "When a workspace `default_timezone` exists, the future new-event form pre-fills it. The saved value on the event row is authoritative once persisted." (Forward contract; does not change event-domain invariants.) |

**No change** is required to:

- [docs/domains/users-roles-and-permissions.md](../domains/users-roles-and-permissions.md) — user-level Locale/Timezone remain "Optional future fields"; per-user preferences are explicitly out of scope here.
- [docs/domains/reports.md](../domains/reports.md) — reports surface does not currently cite workspace defaults; premature.
- [docs/product/glossary.md](../product/glossary.md) — workspace field names follow the `logo_file_id` precedent of staying in domain docs.

## Rollout/Migration Notes

- **Single additive Drizzle migration** generated via `pnpm db:generate` after the schema and enum changes land. No backfill; existing rows have all three columns set to NULL.
- **No feature flag** is required. The disabled Time & region section is rewritten into a live, autosaving form by this spec's task work; there is no gradual rollout.
- **Codegen**: `pnpm codegen` must run after the SDL change (new enum, new fields on `Workspace`, new fields on `UpdateWorkspaceInput`). Dashboard gql.tada documents are regenerated as part of the same step.
- **Independent of [0010](0010-transactional-email-infrastructure.md)** — email locale routing is a future 0010 follow-up.
- **Independent of [0013](0013-workspace-activity-feed.md)** — the existing activity feed automatically renders the new field deltas once the activity-format `FIELD_LABELS` map is extended.
- **Depends on [0015](0015-workspace-deactivation-and-deletion.md)** only insofar as the central deactivation guard, once 0015 ships, will gate preference edits on active workspaces only. This spec does not use `allowDeactivated: true`.
- **i18n**: extend `workspaceSettings.timeRegion.*` in `packages/i18n/src/locales/en/workspace-settings.ts` (and any active locales). Remove the obsolete `comingSoon` keys.

## Implementation Tasks

See [docs/tasks/0016-workspace-default-preferences/](../tasks/0016-workspace-default-preferences/) for the full ordered task list. The directory follows the convention established by [0014](../tasks/0014-member-self-leave-and-ownership-transfer/) and [0015](../tasks/0015-workspace-deactivation-and-deletion/), with `01-amend-existing-docs.md` as the alignment task and thirteen task files in total.

Before event dashboards? **No.** Workspace preferences are a polish improvement and are not a prerequisite for event dashboards. Event dashboards continue using the per-event `events.timezone` as the authoritative value, exactly as today.

## Open Questions

None blocking. Forward links only:

- **Per-user date/number preference overrides.** Existing account
  profile `language` and `timezone` fields are shipped by 0009. A
  future account-preferences spec may define additional per-user
  date/number formatting overrides, but this spec does not commit to
  that shape.
- **Onboarding-time prompts.** Future workspace onboarding may prompt for the three defaults; out of scope here.
- **Per-locale email templates.** Depends on [0010-transactional-email-infrastructure.md](0010-transactional-email-infrastructure.md) extending its template engine for per-locale rendering.
- **Reports default formatting.** Depends on a future reports spec.
