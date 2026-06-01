# 02. Dashboard GraphQL document and hook for `updateMe`

## Goal

Add the only new gql.tada document the account dialog needs:
`UpdateMeMutation`, and the thin hook that wraps it. Reads use the
existing `UserFieldsFragment` over the `me` field on
`AppBootstrapQuery`; no new account query is introduced.

## Context

[Operating manual §9](../../dev/operating-manual.md) requires that
components import hooks only; raw GraphQL documents are not imported
from components.

The viewer (`me`) is already fetched at app boot via
`AppBootstrapQuery`. The account dialog reads from that same source
through `UserFieldsFragment`
(`apps/dashboard/src/graphql/fragments/user.ts`), which already
selects `id email firstName lastName avatar { ...FileFields }`. No
new query document is required for the dialog to render.

Avatar upload is owned by the 0004 hook layer
(`apps/dashboard/src/modules/files/api/use-file-upload.ts` plus the
`setUserAvatar` mutation). 0009 reuses those without duplicating
documents.

## Dependencies

- Task 01 (the backend mutation must exist).

## Scope

- Add `apps/dashboard/src/graphql/mutations/update-me.ts` wrapping
  `updateMe(input)` and selecting the refreshed `User` through
  `UserFieldsFragment`.
- Add `apps/dashboard/src/modules/account/api/use-update-me.ts` —
  thin hook over the mutation that returns the typed setter and
  result.
- Run `pnpm codegen` so `graphql-env.d.ts` regenerates.
- Do **not** add a `queries/account.ts` document or a `useAccount`
  hook. The dialog consumes viewer data from the existing
  bootstrap result (a small selector / `useViewer` helper colocated
  with the account module is fine but optional).

## Non-scope

- Component implementation — owned by tasks 04–07.
- Avatar mutation hook — already in 0004's hook layer; this task
  re-exports / imports it through the account hooks if convenient,
  without duplicating documents.

## Implementation Notes

- Per [operating-manual.md §9](../../dev/operating-manual.md), use
  the `graphql` helper from `@/lib/graphql` and pass referenced
  fragments in the second argument array.
- Hooks live under `apps/dashboard/src/modules/account/api/`.
  Components later import only the hooks.

## Likely Files / Modules

- `apps/dashboard/src/graphql/mutations/update-me.ts` (new)
- `apps/dashboard/src/modules/account/api/use-update-me.ts` (new)
- Optionally `apps/dashboard/src/modules/account/api/use-viewer.ts`
  — a small selector over `useAppBootstrap()` returning the
  authenticated viewer (or null) for the account dialog.

## Acceptance Criteria

- `pnpm codegen` succeeds after the SDL change.
- The new mutation document and hook typecheck.
- Components import only the new hook (verified by tasks 05+).
- No new query document is introduced.

## Test Expectations

- N/A in this task. The hook is a thin wrapper; consumers are
  tested via pure helpers in task 11.

## Permission / Security Notes

- N/A — read/write of caller-scoped data.

## Activity Logging Notes

- N/A.

## Handoff Notes

- Task 05 uses the `useUpdateMe` hook from the Profile tab content.
