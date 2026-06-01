# 05. Resolvers + DataLoaders

## Spec Section

[0026 §API or Handler Changes](../../specs/0026-guestlists-and-custom-fields.md),
§Permissions.

## Goal

Implement the guestlist + custom-field resolvers (one per file) with permission checks, input parsing, transactions where needed, and DataLoaders for batch resolution.

## Dependencies

- 03 (repos), 04 (SDL + generated types), 06 (permission keys + activity type strings).

## Scope

- New module `apps/api/src/modules/guestlists/`:
  - `module.ts` (exports the resolver slice + routes plugin if any).
  - `resolvers.ts` (slice composer with `satisfies Pick<MutationResolvers, …>` and `satisfies Pick<QueryResolvers, …>`).
  - `mapper.ts` (DB row → SDL `Guestlist` mapper).
  - `custom-fields/mapper.ts` (DB row → SDL `CustomField`).
  - `custom-fields/validation.ts` (helpers used by both create/update custom-field resolvers).
  - Queries: `queries/guestlists.ts` (by event, filter active/archived), `queries/guestlist.ts` (by id, ownership-chain-checked).
  - Mutations: `mutations/create-guestlist.ts`, `update-guestlist.ts`, `archive-guestlist.ts`, `restore-guestlist.ts`, `reorder-guestlists.ts`, `mutations/create-custom-field.ts`, `update-custom-field.ts`, `archive-custom-field.ts`, `restore-custom-field.ts`, `reorder-custom-fields.ts`.
- Register the slice in `apps/api/src/modules/resolvers.ts`.
- New DataLoaders under `apps/api/src/core/graphql/loaders/`:
  - `guestlists.ts` — `guestlistsByEvent(eventIds)` batch.
  - `custom-fields.ts` — `customFieldsByGuestlist(guestlistIds)` batch.
  - Add to `loaders/index.ts` composer and `loaders/types.ts`.
- Resolvers follow the operating-manual sequence: `requireAuth` → resolve event/guestlist → `requireEventPermission(ctx, { workspaceId, eventId, requiredKey })` → ownership-chain check → mutate (in `ctx.db.transaction` for multi-row writes such as reorder) → `recordActivity(repos, …)` inside the same transaction.
- Plan-gate checks: replace the placeholder `canCreateGuestlist` implementation with repo-backed active/non-deleted guestlist counting for the event before creating; `hasFeature("customFields")` before creating/managing custom fields.

## Non-scope

- Dashboard plumbing (Tasks 07–09).

## Implementation Notes

- Each resolver file: resolver export near the top, local helpers below.
- Reuse `requireEventPermission` from `apps/api/src/modules/events/helpers/permissions.ts`.
- Use `customZodIssue` for typed errors mirroring the events module patterns.
- `reorder` mutations operate on active, non-deleted sibling rows only; inputs include each active sibling exactly once and reject duplicate, missing, unknown, foreign, archived, or deleted ids with `INVALID_INPUT`. Unchanged order succeeds without activity.
- Archive/restore mutations are idempotent: already archived/active rows return the current row without duplicate activity.
- Custom-field mutations denied by the `customFields` plan feature throw `FEATURE_NOT_AVAILABLE` with details `{ feature: "customFields", resource: "custom_fields" }` and HTTP 402.
- Guestlist create over the plan limit throws `PLAN_LIMIT_EXCEEDED` with details `{ resource: "guestlists_per_event", current, limit }`.
- DataLoader batch functions call repo batch helpers (`listByEventIds`, `listByGuestlistIds`) — no `getDb()`.

## Likely Files / Modules

- `apps/api/src/modules/guestlists/...` (full module).
- `apps/api/src/core/graphql/loaders/{guestlists,custom-fields,index,types}.ts`.
- `apps/api/src/modules/resolvers.ts` (registration).

## Acceptance Criteria

- All ten mutations + two queries implemented; one resolver per file.
- DataLoaders registered and used by `Guestlist.customFields` field resolver.
- Placeholder `canCreateGuestlist` is replaced with active/non-deleted, event-scoped counting.
- Exact error codes for plan limit, feature gate, validation, and authorization match the spec.
- Backend integration tests (Task 10) pass.
- `pnpm typecheck` clean; `pnpm codegen:check` clean.

## Test Expectations

- Co-located `*.test.ts` for pure helpers (reorder ordering, options validation refinement).
- Backend integration (`*.integration.test.ts`) covered in Task 10.

## Permission / Security Notes

- Every mutation calls `requireEventPermission` with the specific key from §Permissions.
- Ownership-chain check: custom-field operations verify field → guestlist → event → workspace before mutating.
- Workspace isolation enforced server-side; never trust client-supplied workspace ids without verification.

## Activity Logging Notes

- Each mutation calls `recordActivity(repos, …)` with the canonical type from `core/activity/types.ts`.
- Metadata for `update-guestlist` uses `{ field: { from, to } }` shape per operating manual §4.

## Handoff Notes

- Task 07 builds gql.tada documents that exercise these resolvers.
