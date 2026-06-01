# 03. GraphQL schema and files module scaffold

## Goal

Add the public GraphQL file surface, regenerate GraphQL artifacts, and scaffold
the folder-scoped `files` module without implementing business logic yet.

## Implementation Notes

- File SDL exposes product fields only. Do not expose storage keys, buckets,
  provider names, internal scope FKs, uploader IDs, or storage-delete markers.
- `EVENT_IMAGE` upload input uses `eventId` only; workspace is derived by the
  resolver in task 04.
- Use current module conventions: `module.ts`, `resolvers.ts`, `mapper.ts`,
  `mutations/<name>.ts`, `queries/<name>.ts`.
- Run root `pnpm codegen` after SDL changes.

## Likely Files Touched

- `apps/api/schema/files.schema.graphql`
- `apps/api/schema/{user,workspace,event}.schema.graphql`
- `apps/api/generated/*`
- `apps/api/src/modules/files/module.ts`
- `apps/api/src/modules/files/resolvers.ts`
- `apps/api/src/modules/files/mapper.ts`
- `apps/api/src/modules/files/mutations/*.ts`
- `apps/api/src/modules/files/queries/file.ts`
- `apps/api/src/modules/resolvers.ts`

## Acceptance Criteria

- SDL includes `FileKind`, `FileStatus`, `File`, `UploadHeader`,
  `CreateFileUploadInput`, `CreateFileUploadPayload`, `file`,
  `createFileUpload`, `completeFileUpload`, `setWorkspaceLogo`,
  `setEventImage`, `setUserAvatar`, and `deleteFile`.
- `Workspace.logo`, `Event.image`, and `User.avatar` are `File` fields.
- `CreateFileUploadInput` allows optional `workspaceId` and `eventId`, but
  resolver validation will enforce:
  - `WORKSPACE_LOGO`: `workspaceId` required
  - `EVENT_IMAGE`: `eventId` required and `workspaceId` rejected
  - `USER_AVATAR`: both rejected
- Stub resolvers live one per file and throw a not-implemented `ApiError`.
- `mapper.ts` maps only public fields.
- `modules/files/module.ts` exports only resolver slices.
- `apps/api/src/modules/resolvers.ts` is the only GraphQL composition point.

## Test Requirements

- Run `pnpm codegen`.
- Run `pnpm typecheck`.
- No runtime tests are required until tasks 04 and 05 make behavior real.

## Dependencies

- Depends on tasks 00 and 02.
- Task 01 may land before this, but this scaffold should not call storage yet.
