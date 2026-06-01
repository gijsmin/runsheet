# 08. Dashboard GraphQL documents + hooks

## Goal

Extend the dashboard's handwritten gql.tada documents and the
workspace-settings hook to read and mutate the three new fields on
`Workspace` and `UpdateWorkspaceInput`. No UI yet.

## Dependencies

- 04 (SDL + codegen committed so `graphql-env.d.ts` recognizes the
  new fields and the `WorkspaceStartOfWeek` enum).

## Scope

- Extend the workspace fragment / query that powers the workspace
  settings page (typically at
  `apps/dashboard/src/graphql/queries/workspace-settings.ts` or the
  equivalent file). Add the three new fields to the selection set:
  - `defaultTimezone`
  - `defaultLocale`
  - `startOfWeek`
- Extend the `updateWorkspace` mutation document (typically at
  `apps/dashboard/src/graphql/mutations/update-workspace.ts`) so
  the input shape accepts the three new optional fields and the
  selection set returns them on the updated workspace.
- Extend the `useWorkspaceSettings` hook (or whichever hook
  surfaces the settings record to the form) at
  `apps/dashboard/src/modules/workspaces/settings/api/use-workspace-settings.ts`
  so the returned `WorkspaceSettingsRecord` type includes the three
  new nullable fields.
- Extend the mutation hook (typically
  `apps/dashboard/src/modules/workspaces/settings/api/use-update-workspace.ts`)
  so callers can pass `defaultTimezone`, `defaultLocale`, and
  `startOfWeek` (including explicit `null`) in the payload.
- Run `pnpm codegen` to refresh `graphql-env.d.ts` (already done by
  task 04, but re-run if the document changes trigger any drift).
- Run `pnpm typecheck` to confirm gql.tada inference matches the
  SDL.

## Non-scope

- Time & region section UI — task 09.
- Formatting helpers — task 10.
- i18n keys — task 11.
- Tests — task 12.

## Implementation Notes

- Per [operating-manual.md §9](../../dev/operating-manual.md),
  gql.tada documents live under `apps/dashboard/src/graphql/` and
  hooks are the only place that import operation constants from
  `@/graphql/...`. Components never import raw documents.
- Per the same section, queries that reference fragments must pass
  the fragments in the second argument array to the `graphql`
  helper so gql.tada can resolve spreads at the type level.
- The new fields default to `null` on read; `WorkspaceStartOfWeek`
  is a string literal union when surfaced through gql.tada — map
  to a friendly TypeScript alias only if the consuming code reads
  cleaner that way. Otherwise use the gql.tada-inferred type
  directly.
- The mutation type must accept `null` for each new field so the
  UI can clear a value. Confirm this by writing a no-op call
  pattern in the hook that sends `null` and observing the gql.tada
  inference accepts it.

## Likely Files / Modules

- `apps/dashboard/src/graphql/queries/workspace-settings.ts` (or
  the workspace fragment file it spreads — extend whichever holds
  the settings selection set)
- `apps/dashboard/src/graphql/mutations/update-workspace.ts`
- `apps/dashboard/src/modules/workspaces/settings/api/use-workspace-settings.ts`
- `apps/dashboard/src/modules/workspaces/settings/api/use-update-workspace.ts`
  (or its equivalent — verify the actual filename during work)
- `apps/dashboard/graphql-env.d.ts` (regenerated)

## Acceptance Criteria

- The workspace settings query selection set includes
  `defaultTimezone`, `defaultLocale`, and `startOfWeek`.
- The mutation document accepts each of the three input fields,
  including explicit `null`.
- `WorkspaceSettingsRecord` (or the equivalent type exposed by the
  hook) exposes the three fields with their nullable types.
- `pnpm typecheck` passes.
- No component file imports gql.tada documents directly — the
  module boundary at `modules/workspaces/settings/api/` is
  preserved.

## Test Expectations

- N/A in this task. Dashboard unit tests live in task 12.

## Permission / Security Notes

- Frontend permission gating happens in task 09 (UI). This task
  does not introduce any new client-side permission logic. The
  backend remains the security boundary.

## Activity Logging Notes

- N/A in this task. The activity-feed label extension lives in
  task 09.

## Handoff Notes

- Task 09 consumes the extended `WorkspaceSettingsRecord` shape
  and the extended mutation hook to render the autosaving Time &
  region form.
- Task 10 reads the same shape for its pure-helper utilities.
