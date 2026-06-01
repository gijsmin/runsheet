# 0016 Workspace Default Preferences Tasks

## Spec

[docs/specs/0016-workspace-default-preferences.md](../../specs/0016-workspace-default-preferences.md) — Status: shipped.

Implementation landed on `main`; DB-backed integration verification and
the task 13 manual QA pass are now completed and logged (2026-05-22), so
the spec is `shipped`.

> Audit (2026-05-21): tasks 01–12 `implemented`, task 13 `pending`; spec
> was `shipped-with-gaps` pending DB integration verification and the
> manual QA pass.
>
> Closeout (2026-05-22): DB-backed `src/modules/workspaces/` integration
> suite passes 116/116 with `TEST_DATABASE_URL`; task 13 manual QA ran
> live via the preview workflow and is signed off with three non-blocking
> residuals (human screen-reader spot-check; native `disabled` vs
> `aria-disabled`; masked error on an invalid enum *variable*). Tasks
> 01–13 `done`; spec `shipped`. See the spec's **Closeout verification
> (2026-05-22)** section and [13-manual-qa.md](13-manual-qa.md).

## Overview

Spec 0016 introduces:

- Three nullable columns on `workspaces`: `default_timezone`, `default_locale`, `start_of_week`.
- One new Postgres enum `workspace_start_of_week` (values `sunday`, `monday`), mirrored by a GraphQL `WorkspaceStartOfWeek` enum.
- Three new fields on the `Workspace` GraphQL type and three matching optional/nullable fields on `UpdateWorkspaceInput` — no new mutation.
- A curated workspace-locale allowlist in `@runsheet/validation` plus a server-only runtime IANA timezone helper at `apps/api/src/modules/workspaces/workspace/timezone.ts`.
- A rewrite-in-place of the former cosmetic Time & region section at `apps/dashboard/src/modules/workspaces/settings/components/time-region-section.tsx` into a real autosaving form (timezone Combobox, locale Combobox, start-of-week Combobox).
- Activity-feed label entries for the three new snake_case field-delta keys on the existing `workspace.updated` row shape.
- Doc amendments to 0001, 0005, `workspaces.md`, `activity.md`, and `events.md`.

No new permission key, no new activity type, no new mutation, no event-form code, no reports work, no email-locale routing.

## Task Order

| # | Task file | Purpose | Dependencies | Status |
|---|---|---|---|---|
| 01 | [01-amend-existing-docs.md](01-amend-existing-docs.md) | Docs-only amendments to 0001, 0005, `workspaces.md`, `activity.md`, `events.md` | 0016 spec in progress | implemented |
| 02 | [02-backend-schema-and-enum.md](02-backend-schema-and-enum.md) | Add `workspace_start_of_week` enum values under `src/db/enums/`; extend `workspaces` schema with `default_timezone`, `default_locale`, `start_of_week`; generate Drizzle migration | 01 | implemented |
| 03 | [03-validation-package.md](03-validation-package.md) | Curated `workspaceLocaleSchema` + `workspaceStartOfWeekSchema` in `@runsheet/validation`; reuse `trimmedNullableTimezone` shape; extend `updateWorkspaceInputSchema` and generalize the at-least-one `.refine` | 02 | implemented |
| 04 | [04-backend-graphql-sdl-and-codegen.md](04-backend-graphql-sdl-and-codegen.md) | Add `WorkspaceStartOfWeek` SDL enum, three `Workspace` fields, three optional `UpdateWorkspaceInput` fields; run `pnpm codegen` | 03 | implemented |
| 05 | [05-backend-timezone-validation-helper.md](05-backend-timezone-validation-helper.md) | Add server-only `apps/api/src/modules/workspaces/workspace/timezone.ts` runtime IANA check via `Intl.DateTimeFormat` (mirrors `update-me.ts` precedent) | 04 | implemented |
| 06 | [06-backend-update-workspace-wiring.md](06-backend-update-workspace-wiring.md) | Extend repo `UpdateWorkspaceInput` + `update()` patch, `workspace/patches.ts`, `workspace/mapper.ts`, and `mutations/update-workspace.ts` to validate, persist, diff, and record activity for the three new fields | 05 | implemented |
| 07 | [07-backend-tests.md](07-backend-tests.md) | Backend integration + unit tests per the spec's Test Plan (validation, permission, isolation, activity shape, no-op short-circuit, clear-to-null, combined-field consolidation) | 06 | implemented; DB integration verified 2026-05-22 (116/116) |
| 08 | [08-dashboard-graphql-and-hooks.md](08-dashboard-graphql-and-hooks.md) | Extend dashboard gql.tada documents under `apps/dashboard/src/graphql/` and the workspace-settings hook to read and mutate the three new fields | 04 | implemented |
| 09 | [09-dashboard-time-region-section.md](09-dashboard-time-region-section.md) | Rewrite `time-region-section.tsx` in place: timezone Combobox, locale Combobox, start-of-week Combobox, autosave, permission gating, fallback copy, inline timezone preview; extend activity-feed field labels | 08 | implemented |
| 10 | [10-dashboard-formatting-helpers.md](10-dashboard-formatting-helpers.md) | Co-located dashboard-local helpers: payload builder, default-value/source resolver, error mapper, option mapping (no new shared package) | 08 | implemented |
| 11 | [11-i18n-and-accessibility.md](11-i18n-and-accessibility.md) | Add/remove keys under `workspaceSettings.timeRegion.*`; add per-field labels/helpers/fallbacks/previews/options; a11y polish | 09 | implemented |
| 12 | [12-dashboard-tests.md](12-dashboard-tests.md) | Pure Vitest `*.test.ts` helper tests for autosave decisions, payload builder, fallback resolver, error mapping, and the extended activity-feed humanizer | 09, 10 | implemented |
| 13 | [13-manual-qa.md](13-manual-qa.md) | Preview-workflow manual QA pass against the spec's acceptance criteria | 09–12 | done (2026-05-22) |

## Dependency Graph

```
01 amend-existing-docs
   └── 02 schema + enum
         ├── 03 validation package
         │     └── 04 SDL + codegen
         │           └── 05 timezone helper
         │                 └── 06 update-workspace wiring
         │                       └── 07 backend tests
         └── 04 SDL + codegen ──> 08 dashboard graphql/hooks
                                       ├── 09 time-region UI
                                       │     ├── 10 formatting helpers
                                       │     └── 11 i18n / a11y
                                       └── 12 dashboard tests
                                                 └── 13 manual QA
```

## Suggested Implementation Sequence

1. Land 01 (docs amendments) standalone.
2. Land 02 + 03 + 04 + 05 + 06 in one backend PR (schema, validation, SDL, helper, wiring).
3. Land 07 (backend tests) alongside or immediately after the backend PR.
4. Land 08 (gql.tada + hook extension) before any UI PR.
5. Land 09 + 10 + 11 in one dashboard PR (or 09 alone with 10 and 11 as small follow-ups; the section, helpers, and i18n depend on each other for review).
6. Land 12 alongside the dashboard work.
7. Run 13 (manual QA) before merging to main.

## Cross-Spec Dependencies

- **Depends on 0001** for the workspaces row, the `updateWorkspace` mutation, `requireWorkspacePermission`, `diffFields`, and `recordWorkspaceUpdated`.
- **Amends 0001, 0005, `workspaces.md`, `activity.md`, and `events.md`** (see task 01).
- **Coordinates with 0013** — the existing workspace activity feed renders the new field-delta keys automatically once task 09 extends `FIELD_LABELS`.
- **Coordinates with 0015** — preference edits inherit the deactivation gate via the standard `requireWorkspacePermission`; no `allowDeactivated: true` override is used.
- **Forward dependency for a future event-creation spec** — that spec MUST prefill `events.timezone` from `default_timezone` (see 0016 §Decisions Applied D3).
- **Independent of 0010** — per-locale email rendering is a 0010 follow-up, not part of 0016.
- **Independent of a future reports spec** — reports honoring the new defaults is documented as a forward contract only.

## Out of Scope

The following are explicitly **not** part of this task directory:

- Per-user `defaultTimezone` / `defaultLocale` / `startOfWeek` editing (future "Account preferences" spec).
- New-event-form code — the contract is recorded in 0016 §D3 but the form does not exist today.
- Reports surface formatting integration.
- Email locale routing (waits on 0010 supporting per-locale templates).
- 12-hour vs 24-hour as a separate field (derived from locale).
- Currency, fiscal year, reporting-period customization, default event-name format.
- Onboarding-time prompts for the three defaults.
- Backfill of existing workspaces.
- New permission keys, new activity types, new mutations.
- A new SDL `WorkspaceSettings` type (the three fields land directly on `Workspace`).
- Changes to `users-roles-and-permissions.md` or `reports.md` (see task 01 — no edits to those files).

Any work in those areas must be tracked in a separate future spec.

## Completion Checklist

- [x] All amendments in task 01 are merged and cross-references resolve cleanly.
- [x] `apps/api/src/db/enums/workspaces.ts` exports `workspaceStartOfWeekValues` and re-exports through `src/db/enums/index.ts`.
- [x] `workspaces.default_timezone`, `workspaces.default_locale`, and `workspaces.start_of_week` exist with the documented types and nullability.
- [x] Drizzle migration is additive; no backfill; existing rows continue to behave as before.
- [x] `@runsheet/validation` exports `workspaceLocaleSchema`, `workspaceLocaleValues`, `workspaceStartOfWeekSchema`, and `workspaceStartOfWeekValues`; `updateWorkspaceInputSchema` accepts the three new fields with explicit `null` as a supplied clearing value.
- [x] `Workspace.defaultTimezone`, `Workspace.defaultLocale`, `Workspace.startOfWeek` are exposed; `UpdateWorkspaceInput` mirrors them as optional/nullable; the `WorkspaceStartOfWeek` SDL enum exists.
- [x] `apps/api/src/modules/workspaces/workspace/timezone.ts` rejects invalid IANA timezones via `Intl.DateTimeFormat` and surfaces `INVALID_TIMEZONE` with `path: ["defaultTimezone"]`.
- [x] `mutations/update-workspace.ts` runs the timezone helper, calls `diffFields`, short-circuits on no-op, and records a single `workspace.updated` activity row with snake_case metadata keys on success.
- [x] DB-backed backend integration tests pass with `TEST_DATABASE_URL` (2026-05-22: `src/modules/workspaces/` 116/116).
- [x] Dashboard gql.tada documents read and mutate the three new fields; codegen is committed.
- [x] `time-region-section.tsx` renders three Combobox rows with autosave, permission-aware read-only state, fallback copy, and the inline timezone preview.
- [x] `apps/dashboard/src/modules/workspaces/activity/lib/activity-feed.ts` labels `default_timezone`, `default_locale`, `start_of_week`.
- [x] `@runsheet/i18n` `workspaceSettings.timeRegion.*` is updated; the obsolete `comingSoon` keys are removed.
- [x] All dashboard tests are Vitest `*.test.ts` (no `.tsx`, no RTL, no jsdom, no MSW).
- [x] Manual QA pass against 0016 §Acceptance Criteria is logged (2026-05-22; see [13-manual-qa.md](13-manual-qa.md)).
- [x] No new permission key, no new activity type, no new mutation, no event-form code, no reports code, and no email-locale routing is introduced anywhere in the diff.

## Closeout (2026-05-22) — complete

- DB-backed integration coverage run with `TEST_DATABASE_URL`:
  `pnpm --filter @runsheet/api exec vitest run --config
  vitest.integration.config.ts src/modules/workspaces/` → **116/116** (10
  files, incl. `workspace/resolvers.integration.test.ts` and
  `workspace/deactivation.integration.test.ts`).
- Production dashboard build with a non-local API URL:
  `VITE_API_URL=https://api.example.invalid pnpm build` → **15/15** tasks.
- Task 13 manual QA completed and logged via the preview workflow
  (owner/admin edit, viewer read-only, clear values, error states, mobile,
  keyboard/DOM order + ARIA wiring, non-regression). Signed off with three
  non-blocking residuals — see [13-manual-qa.md](13-manual-qa.md).

No remaining closeout blockers. Spec status: `shipped`.
