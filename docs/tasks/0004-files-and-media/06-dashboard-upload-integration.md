# 06. Dashboard upload integration

## Goal

Add dashboard GraphQL documents and a reusable direct-upload hook. Add visible
upload UI only where a current route or surface exists.

## Implementation Notes

- Do not put upload UI in top-level `App.tsx`.
- The generic hook performs only transport:
  `createFileUpload -> fetch(PUT) -> completeFileUpload`.
- The generic hook never calls a linking mutation.
- The PUT request uses exactly the headers returned by the API and never sets
  `Content-Length`.
- User-avatar UI is deferred unless an account/settings surface is introduced
  first.

## Likely Files Touched

- `apps/dashboard/src/graphql/fragments/file.ts`
- `apps/dashboard/src/graphql/fragments/user.ts`
- `apps/dashboard/src/graphql/mutations/create-file-upload.ts`
- `apps/dashboard/src/graphql/mutations/complete-file-upload.ts`
- `apps/dashboard/src/graphql/mutations/set-workspace-logo.ts`
- `apps/dashboard/src/graphql/mutations/set-event-image.ts`
- `apps/dashboard/src/graphql/mutations/set-user-avatar.ts`
- `apps/dashboard/src/modules/files/api/use-file-upload.ts`
- Existing workspace/event/account modules only if a real target surface exists

## Acceptance Criteria

- `FileFieldsFragment` selects public fields only, including `id`, `kind`,
  `status`, `name`, `mimeType`, `sizeBytes`, `url`, `createdAt`, and
  `completedAt`.
- `UserFieldsFragment.avatar` is updated to `avatar { ...FileFields }` after
  the API schema changes.
- Any query or mutation document that spreads `FileFieldsFragment` passes it in
  gql.tada's second argument array.
- `useFileUpload` exposes a small state machine: `idle`, `creating`,
  `uploading`, `completing`, `done`, `error`.
- `useFileUpload` returns the completed file and does not link it.
- Slot-specific hooks/components compose the generic hook with the relevant
  linking mutation only at the call site.
- No dashboard component imports raw GraphQL documents directly.

## Test Requirements

- Run `pnpm codegen`.
- Run `pnpm typecheck`.
- Add Vitest tests only for extracted pure helpers.
- Manual QA should cover at least one existing visible surface if one is wired
  in this task.

## Dependencies

- Depends on tasks 03, 04, and 05.
