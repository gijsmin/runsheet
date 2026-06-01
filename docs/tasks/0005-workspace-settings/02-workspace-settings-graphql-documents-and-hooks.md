# 02. Workspace settings GraphQL documents and hooks

## Goal

Add handwritten gql.tada documents and the React hooks that the Identity form
UI, logo integration, and placeholders will consume. The settings page reads
the active workspace plus viewer permissions, and writes through the existing
`Mutation.updateWorkspace` from 0001 — no new server work is in scope.

## Context

[0005-workspace-settings.md §API or Handler Changes](../../specs/0005-workspace-settings.md)
states there are no new GraphQL types, mutations, queries, or input/payload
objects. The dashboard consumes `Query.workspace(slug)` for the active
workspace and reuses `Mutation.updateWorkspace`. [`docs/dev/operating-manual.md`
§9](../../dev/operating-manual.md) requires handwritten gql.tada documents
under `apps/dashboard/src/graphql/`, hooks under
`apps/dashboard/src/modules/<domain>/api/`, and components that import hooks
only.

## Dependencies

- 01 settings-layout (the index child exists to consume the hooks).
- 0001 core foundation: `Query.workspace`, `Workspace { id, name, slug,
  permissions }`, `Mutation.updateWorkspace`.
- 0004 files and media: `Workspace.logo: File` SDL field is available (read
  here; mutations live in Task 05).

## Scope

- Add gql.tada query fragments and queries for the workspace settings page:
  - `fragments/workspace-settings.ts` — extends the existing workspace fragment
    used by the shell with the fields the settings page needs: `id`, `name`,
    `slug`, viewer `permissions`, and `logo { id, kind, url }` (the `logo`
    selection requires 0004 to have shipped; fall back to omitting the field if
    not yet available, per the spec's rollout notes).
  - `queries/workspace-settings.ts` — operation that fetches the workspace by
    slug for the settings page, importing the new fragment.
  - `mutations/update-workspace.ts` — typed wrapper around the existing
    `updateWorkspace` mutation.
- Add the corresponding hooks under
  `apps/dashboard/src/modules/workspaces/settings/api/`:
  - `use-workspace-settings.ts` — wraps the query and returns the workspace
    plus loading/error state.
  - `use-update-workspace.ts` — wraps the mutation with typed input and
    mapped error codes (`workspace_slug_taken`, `workspace_slug_reserved`,
    `workspace_slug_invalid`) per the spec's error mapping table.

## Non-scope

- Adding any new server SDL or resolver. The spec is explicit: no new types or
  mutations.
- Wiring the documents into UI — Tasks 03–06 own the surface.
- Re-implementing the workspace shell query from 0002. Reuse the existing
  fragment; do not duplicate the workspace summary fields.
- Logo upload, completion, link, and unlink mutations. Those are owned by 0004
  and consumed by Task 05.

## Implementation Notes

- Per [`operating-manual.md` §9](../../dev/operating-manual.md): when a query
  references fragments from other files, pass them in the document's second
  argument array so gql.tada can resolve fragment spreads at the type level.
- Mutations must request only the fields the dashboard re-renders against;
  avoid over-selecting. The settings page re-renders against `id`, `name`,
  `slug`, `logo`, and `permissions`.
- Error mapping helper for `useUpdateWorkspace` should be exported separately
  if reused by a test; do not create a generic error map module — keep the
  helper local to the hook file.
- Hooks must not import `@/lib/graphql` directly; they import the operation
  constants from `@/graphql/...`. Components import hooks only
  ([`operating-manual.md` §9](../../dev/operating-manual.md)).
- If the dashboard GraphQL documents require generated artifacts, run the
  repo's existing codegen command. Do not hand-edit generated GraphQL/type
  files.
- Do not add a "Logo uploads coming soon" guard in this task; the conditional
  rendering belongs to the UI tasks.

## Likely Files / Modules

- `apps/dashboard/src/graphql/fragments/workspace-settings.ts`
- `apps/dashboard/src/graphql/queries/workspace-settings.ts`
- `apps/dashboard/src/graphql/mutations/update-workspace.ts`
- `apps/dashboard/src/modules/workspaces/settings/api/use-workspace-settings.ts`
- `apps/dashboard/src/modules/workspaces/settings/api/use-update-workspace.ts`
- Helper unit tests are co-located beside each helper as `*.test.ts`
  (see Task 08); this task only adds files that the tests will reach.

## Acceptance Criteria

- `pnpm codegen` and `pnpm typecheck` pass with the new gql.tada documents.
- `useWorkspaceSettings(slug)` returns the active workspace with `id`, `name`,
  `slug`, viewer `permissions`, and (when 0004 is shipped) `logo`.
- `useUpdateWorkspace()` exposes a typed `mutate({ name?, slug? })` function
  and returns mapped error codes for `workspace_slug_taken`,
  `workspace_slug_reserved`, and `workspace_slug_invalid`.
- No new server SDL or resolver code is added in this task.
- Components do not yet import the hooks; later tasks will.

## Test Expectations

- Optional Vitest unit test for the error-code mapper co-located beside
  the helper as `*.test.ts`, mapping known GraphQL error codes to
  localized message keys. Otherwise tests for these hooks land in
  Task 08.
- `pnpm --filter @runsheet/dashboard typecheck` must pass.

## Permission / Security Notes

- Backend authorization is mandatory: `updateWorkspace` is permission-checked
  server-side by 0001. The frontend permission read returned in
  `Workspace.permissions` is the convenience signal used by later UI tasks.
- Workspace isolation is enforced server-side. The slug is a routing
  convenience; resolvers re-derive the workspace from a verified membership
  context.
- Permission checks fail closed on the backend regardless of UI state.
- Hooks never log GraphQL variables or workspace identifiers
  ([`operating-manual.md` §11](../../dev/operating-manual.md)).

## Activity Logging Notes

- `updateWorkspace` writes the canonical `workspace.updated` activity row
  with `{ field: { from, to } }` metadata. This is owned by 0001 and not
  re-emitted here. The activity metadata denylist applies — never include
  raw URLs, storage keys, or other secrets even in client-side debugging.

## Handoff Notes

- Tasks 03 (Identity form UI), 04 (Slug change), 05 (Logo integration), and 06
  (Time & region / Danger zone) consume the hooks introduced here.
- If 0004 has not shipped, omit the `logo` selection from the workspace
  settings fragment and document the omission so Task 05 can re-introduce it
  in the same PR that wires the upload flow.
