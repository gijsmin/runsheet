# 05. Linking, query, and delete flow

## Goal

Implement `file(id)`, parent file field resolvers, signed read URLs, linking
mutations, and terminal delete semantics.

## Implementation Notes

- Linked files are visible through the parent entity's visibility rules.
- Direct `file(id)` should not disclose inaccessible rows.
- Linked uploaded files cannot be deleted until unlinked.
- User-avatar activity is deferred in 0004 unless a separate activity-model
  change makes workspace-less activity explicit.
- Delete is terminal from the product perspective; there is no restore.

## Likely Files Touched

- `apps/api/src/core/graphql/loaders/files.ts`
- `apps/api/src/core/graphql/loaders/{index,types}.ts`
- `apps/api/src/modules/files/helpers/visibility.ts`
- `apps/api/src/modules/files/helpers/linking.ts`
- `apps/api/src/modules/files/queries/file.ts`
- `apps/api/src/modules/files/mutations/set-workspace-logo.ts`
- `apps/api/src/modules/files/mutations/set-event-image.ts`
- `apps/api/src/modules/files/mutations/set-user-avatar.ts`
- `apps/api/src/modules/files/mutations/delete-file.ts`
- `apps/api/src/modules/files/resolvers.ts`
- `apps/api/src/db/repositories/{users,workspaces,events}.repo.ts`
- `apps/api/src/modules/events/helpers/activity.ts` if event-image wrappers are needed
- `apps/api/src/modules/files/mutations/{linking,delete}.integration.test.ts`

## Acceptance Criteria

- Add a `fileById` DataLoader that batches through `repos.files.findByIds`.
- `Workspace.logo`, `Event.image`, and `User.avatar` use the loader and return
  `null` for null FK, non-uploaded file, deleted file, or inaccessible file.
- `File.url` returns a signed read URL only for uploaded, non-deleted, visible
  files. Signing failures log safe metadata only and return `null`.
- `setWorkspaceLogo` requires `workspace.update`, validates kind/scope/status,
  updates the FK in a transaction, and writes workspace-scoped `file.linked`,
  `file.replaced`, or `file.unlinked` activity when the FK changes.
- `setEventImage` requires `event.update`, validates kind/scope/status, updates
  the FK in a transaction, writes generic file activity, and writes
  `event.image_added`, `event.image_changed`, or `event.image_removed`.
- `setUserAvatar` targets `ctx.user.id`, validates user-scoped files, updates
  the FK, and writes no generic file activity in 0004.
- `deleteFile` rejects linked rows with `FILE_STILL_LINKED`, already deleted
  rows with `FILE_ALREADY_DELETED`, and inaccessible rows without leaking
  existence.
- `deleteFile` marks the row deleted in the DB, commits, then best-effort
  deletes the object and records `storage_deleted_at` on success.
- All activity writes happen with the transaction's destructured `repos`.

## Test Requirements

- Link, replace, unlink workspace logo.
- Link, replace, unlink event image with companion event activity.
- Link, replace, unlink user avatar with no generic file activity.
- Cross-kind rejection.
- Cross-workspace and cross-event rejection.
- Pending/failed file rejected with `FILE_NOT_UPLOADED`.
- Deleted file rejected with `FILE_ALREADY_DELETED`.
- `file(id)` visibility matrix.
- `File.url` null/non-null behavior.
- Linked delete rejection.
- Unlinked delete success, object delete success, and object delete failure.
- Already-deleted second delete rejection.

## Dependencies

- Depends on tasks 00, 01, 02, 03, and 04.
