# Files and Media

## Status

shipped

This spec is the implementation guide for the files and media foundation.

## Audit notes (2026-05-21)

- Final status: `shipped`.
- Evidence: `apps/api/src/db/schema/files.ts` plus migration creating
  the `files` table with kind/status enums and the seven required
  indexes; linking columns on `users.avatar_file_id`,
  `workspaces.logo_file_id`, `events.image_file_id`; GraphQL surface
  in `apps/api/schema/file.schema.graphql`; mutations under
  [apps/api/src/modules/files/mutations/](../../apps/api/src/modules/files/mutations)
  with tests `upload.integration.test.ts`,
  `link-delete.integration.test.ts`, `complete-file-upload.test.ts`,
  and helper tests `magic-bytes.test.ts`, `validation.test.ts`;
  dashboard hook
  `apps/dashboard/src/modules/files/api/use-file-upload.ts` plus
  `workspace-logo-control.tsx`.
- Remaining gaps: cron-based cleanup, virus scan, and variants remain
  explicitly deferred — not gaps.

## Context

Runsheet needs a shared file model before any operational domain can store uploaded assets. [`docs/specs/0001-core-foundation.md`](0001-core-foundation.md) explicitly defers all file-related concerns and leaves the existing `users.avatar` text column untouched. This spec introduces the shared `files` table, three linking foreign keys on existing tables, an S3-compatible object-storage abstraction, and the GraphQL surface that lets a workspace owner (with `workspace.update`) attach a logo, an event manager (with `event.update`) attach an event image, and any authenticated user set their own avatar.

Uploads run directly from the browser to object storage through a short-lived presigned PUT URL. The API authorizes the upload session, generates the storage key, and validates the object after the browser PUT completes. The API never proxies binary data. A two-step `createFileUpload` → `completeFileUpload` flow keeps the file unusable until validation passes: only `status = 'uploaded'` rows can be linked or receive signed read URLs. Pending and failed rows are stored for retry, audit, and cleanup.

File deletion is terminal. `deleteFile` sets `files.deleted_at` and then attempts a best-effort S3 `DeleteObject`. The database row stays for audit. There is no restore: if a user wants the asset again, they upload it again.

This spec covers:

- The `files` table with `status` (`pending`, `uploaded`, `failed`) and `deleted_at`.
- S3-compatible storage configuration (AWS S3, Cloudflare R2, S3Proxy).
- `createFileUpload` / `completeFileUpload` mutations and the linked upload state machine.
- Linking foreign keys `workspaces.logo_file_id`, `events.image_file_id`, and `users.avatar_file_id`.
- Replacing the text-only `users.avatar` column with `users.avatar_file_id`.
- Terminal `deleteFile` with best-effort S3 cleanup tracked by `storage_deleted_at`.
- Activity types `file.uploaded`, `file.linked`, `file.replaced`, `file.unlinked`, `file.deleted`, plus the event-image companions `event.image_added`, `event.image_changed`, `event.image_removed`.
- GraphQL surface for file upload, linking, deletion, and resolution (with derived signed-URL field `File.url`).

Other file kinds (`template_media`, `downloadable_item_file`, `order_attachment`, `report_export`) belong to later specs.

## Goals

- Let authorized users create direct-to-S3 upload sessions for supported file slots.
- Validate every uploaded object server-side (existence, size, MIME via magic bytes, metadata).
- Let a workspace owner or admin attach and replace a workspace logo through `workspaces.logo_file_id`.
- Let an event member with `event.update` attach and replace an event image through `events.image_file_id`.
- Let any user set their own avatar through `users.avatar_file_id`.
- Make file URLs derive from the file record at read time (short-lived signed URLs), never stored on linking records.
- Record workspace/event-scoped file lifecycle in the activity log without exposing storage keys or signed URLs.
- Keep raw storage keys and bucket names out of all client-facing payloads. Signed URLs appear only in dedicated response fields: `CreateFileUploadPayload.uploadUrl` and `File.url`.
- Allow operational cleanup of expired pending uploads, failed uploads, and deleted files through a future cron, without blocking MVP shipping.

## Non-Goals / Out of Scope

- Backend-mediated multipart upload. Uploads are direct-to-S3.
- A GraphQL `Upload` scalar; no `graphql-multipart-request-spec` plumbing.
- Elevated GraphQL request body limits.
- Virus scanning. Deferred.
- Image resizing or variant generation. Deferred.
- Capturing image dimensions (`width`, `height`) on the file record. The dashboard renders the image and discovers its natural size.
- An `alt_text` field on files. Reintroduce alongside an accessibility spec if needed.
- Per-kind size caps. A single global `FILE_MAX_BYTES` covers MVP.
- `template_media` file kind and Tiptap media-node integration. Owned by the templates spec.
- `downloadable_item_file` file kind and `assigned_items.download_file_id`. Owned by the items spec.
- `order_attachment`, `report_export`, portal uploads.
- File folders, asset library UI, or a broad `files` list query.
- Dedicated `file.*` permission keys (`file.upload`, `file.replace`, etc.). Uploads ride on the linking record's update permission.
- An `archiveFile` mutation. There is no archive state.
- A `restoreFile` mutation. Delete is terminal; no `file.restored` activity.
- A `file.upload_requested` activity. Pending uploads do not produce activity; only successful completion does.
- Hard-delete of storage objects and rows as a product action. Cleanup is operational and out of MVP.
- A public-CDN access path (`S3_PUBLIC_BASE_URL`). MVP always returns signed URLs.
- A local-filesystem storage provider. Local development uses S3Proxy through the same S3 path.
- Synchronous hard-deletion of the previous file when a linking record is replaced or unlinked. The previous file row is left intact for the uploader.

## Product Docs Consulted

- [docs/README.md](../README.md)
- [docs/product/mvp.md](../product/mvp.md)
- [docs/product/glossary.md](../product/glossary.md)
- [docs/product/core-flows.md](../product/core-flows.md)
- [docs/product/vision.md](../product/vision.md)

## Domain Docs Consulted

- [docs/domains/files.md](../domains/files.md)
- [docs/domains/activity.md](../domains/activity.md)
- [docs/domains/workspaces.md](../domains/workspaces.md)
- [docs/domains/events.md](../domains/events.md)
- [docs/domains/users-roles-and-permissions.md](../domains/users-roles-and-permissions.md)
- [docs/ai/CONVENTIONS.md](../ai/CONVENTIONS.md)
- [docs/ai/AGENTS.md](../ai/AGENTS.md)

## Decision Log

- **Storage provider.** Use an S3-compatible object-storage provider through AWS SDK v3. Production may use Cloudflare R2 or another S3-compatible provider; local development uses S3Proxy when storage-backed flows are exercised.
- **Local versus production behavior.** Production startup fails when required storage env is missing. Local development may run without storage until file flows are exercised, but local S3Proxy setup and CORS must be documented before 0004 ships.
- **Environment/config validation.** All storage and file env is read in `apps/api/src/app/config.ts`. Expose storage through `appContext.storage`; do not introduce a broad `appContext.config` object.
- **Upload URL generation.** The API creates a pending row, generates the storage key, and returns a short-lived presigned PUT URL. The browser sends only headers returned by the API. Do not require browser-set `Content-Length`; verify size during completion.
- **Signed read URLs.** All reads are private signed URLs through `File.url`. No public bucket or CDN URL exists in 0004.
- **Public/private policy.** 0004 files are private only.
- **File metadata model.** Store file kind, status, provider, bucket, storage key, original name, MIME, size, uploader, ownership scope, completion/delete timestamps, and cleanup markers. Do not store variants, thumbnails, width, height, or alt text in 0004.
- **Workspace scoping.** Workspace logos carry `workspace_id`. Event images carry `event_id` and denormalized `workspace_id` derived from the event. User avatars carry `user_id` and no workspace scope.
- **Domain linking model.** 0004 links only `workspaces.logo_file_id`, `events.image_file_id`, and `users.avatar_file_id`. Template media and downloadable item files are future specs.
- **Permissions.** Workspace logo upload/link uses `requireWorkspacePermission(ctx, workspaceId, "workspace.update")`. Event image upload/link loads the event, derives `workspaceId`, then uses `requireEventPermission(ctx, { workspaceId, eventId, requiredKey: "event.update" })`. User avatar upload/link is authenticated self-only.
- **Delete semantics.** `deleteFile` is terminal from the product perspective: set `deleted_at`, reject deletes while actively linked, attempt best-effort object deletion after the DB write, and mark `storage_deleted_at` on success.
- **Orphan cleanup.** 0004 defines statuses and indexes needed for cleanup. Scheduled cleanup jobs are required before production use but are not part of the foundation implementation unless explicitly pulled in.
- **MIME, extension, and size validation.** 0004 allows `image/png`, `image/jpeg`, and `image/webp`; validates client extension/name shape; enforces a global `FILE_MAX_BYTES`; verifies magic bytes and exact object size at completion.
- **Image metadata/thumbnails/variants.** Deferred.
- **Activity logging.** 0004 writes file activity only when a workspace scope exists. User-avatar generic activity is deferred because `activity_log.workspace_id` is currently non-null.
- **Virus scanning.** Deferred from 0004. A production readiness decision must explicitly accept that deferral or add scanning before external/untrusted uploads are opened broadly.

## Decisions Applied

- **Direct-to-S3 presigned PUT uploads.** 0004 uses direct-to-storage presigned PUT URLs as the initial implementation path. [docs/domains/files.md](../domains/files.md) is aligned to that direction and keeps broader future file kinds separate.
- **Terminal delete.** `deleteFile` sets `deleted_at` and triggers a best-effort S3 `DeleteObject`. There is no `restoreFile`. Files are replaceable assets, not business records; a deleted file is gone from the product. This narrows the lifecycle in `docs/domains/files.md` §Lifecycle.
- **Activity uses `file.deleted` only.** No `file.restored`. [docs/domains/activity.md](../domains/activity.md) marks `file.restored` as future-only and outside the 0004 mutation surface.
- **`uploaded_by` is a nullable FK to `users.id`.** Portal/system uploads are MVP-out per [docs/domains/files.md](../domains/files.md) §Portal Boundary, so the `actor_type` discriminator is not needed yet. The Files domain doc currently suggests `uploaded_by_actor_type`/`uploaded_by_actor_id`; the follow-up renames it to the MVP simpler form.
- **`event.image.manage` permission is not introduced.** Event-image management rides on `event.update`. [docs/domains/events.md:315](../domains/events.md) defers the decision; [docs/domains/files.md:220](../domains/files.md) allows either. Per AGENTS.md §1 we minimize permission creep.
- **`workspace.update` covers workspace-logo management.** Already introduced in 0001.
- **`template_media` and `downloadable_item_file` are not in the MVP `FileKind` enum.** Each is owned by its respective domain spec, which adds the kind together with the linking column.
- **`users.avatar` text column is dropped in the same migration that adds `users.avatar_file_id`.** The migration verifies the column is empty before dropping it, so any environment with non-null text avatar data stops rather than losing data.
- **`workspace_id IS NULL` for user avatars.** Enforced by CHECK constraint per [docs/domains/files.md](../domains/files.md) §Ownership and Boundaries. Generic avatar activity is deferred because the current activity table requires a workspace.
- **No image dimensions on the file record.** `width`/`height`/`alt_text` deferred. Dashboard renders the image and discovers its natural size.
- **Single global MIME allow-list and size cap.** `image/png`, `image/jpeg`, `image/webp` and `FILE_MAX_BYTES` apply to every MVP kind.
- **Always signed URLs for reads.** No `S3_PUBLIC_BASE_URL` in MVP.
- **S3Proxy is the local development storage backend.** Same `StorageProvider` interface as production.
- **`File.url: String` is nullable.** Null when `status <> 'uploaded'`, when `deleted_at IS NOT NULL`, or when storage is unavailable.
- **`pending` and `failed` files are visible to the uploader only.** Linked uploaded files use the linked record's view rule. Unlinked uploaded files are uploader-only.
- **Replacing a linked file does not delete the previous file.** Cleanup is operational; the previous row remains visible to its uploader.
- **No `upload_status` ambiguity.** The state machine is `status ∈ {pending, uploaded, failed}`; no `pending`/`uploaded` Boolean shadow.

## Data Model Changes

All new tables live in `apps/api/src/db/schema/` and are re-exported from `apps/api/src/db/schema/index.ts`. Repositories live in `apps/api/src/db/repositories/<entity>.repo.ts`. Field names are snake_case.

Foreign-key naming follows 0001's convention: entity-id columns keep the entity name (`workspace_id`, `event_id`, `user_id`); FK columns referring to users by relationship role use short forms (`uploaded_by`).

### New: `files`

| Column                | Type        | Null | Notes                                                                                                       |
| --------------------- | ----------- | ---- | ----------------------------------------------------------------------------------------------------------- |
| `id`                  | uuid        | NO   | Primary key. Generated in application code at `createFileUpload` so the value is embedded in `storage_key`. |
| `workspace_id`        | uuid        | YES  | FK `workspaces.id` ON DELETE RESTRICT. Set for `workspace_logo` and `event_image`; null for `user_avatar`.  |
| `event_id`            | uuid        | YES  | FK `events.id` ON DELETE RESTRICT. Set only for `event_image`.                                              |
| `user_id`             | uuid        | YES  | FK `users.id` ON DELETE RESTRICT. Set only for `user_avatar`.                                               |
| `kind`                | text        | NO   | Application-validated enum. MVP active values: `workspace_logo`, `event_image`, `user_avatar`.              |
| `status`              | text        | NO   | Application-validated enum: `pending`, `uploaded`, `failed`. Defaults to `pending`.                         |
| `storage_provider`    | text        | NO   | E.g. `s3`. Recorded for future multi-provider migrations.                                                   |
| `bucket`              | text        | NO   | Bucket name recorded at `createFileUpload`.                                                                 |
| `storage_key`         | text        | NO   | Server-generated. Embeds `file.id` and a server-side nonce. Never accepted from a client.                   |
| `name`                | text        | NO   | Client-supplied original file name. Trimmed, basename-only, max 255 chars. Informational only.              |
| `mime_type`           | text        | YES  | Client-claimed at create; replaced by the server-detected (magic-byte) MIME at `completeFileUpload`.        |
| `size_bytes`          | integer     | YES  | Client-claimed at create; replaced by `HeadObject.ContentLength` at `completeFileUpload`.                   |
| `uploaded_by`         | uuid        | YES  | FK `users.id` ON DELETE SET NULL. Set at `createFileUpload` to the calling user.                            |
| `upload_expires_at`   | timestamptz | NO   | `created_at + FILE_UPLOAD_TTL_SECONDS`. Used by `completeFileUpload` and future cleanup.                    |
| `completed_at`        | timestamptz | YES  | Set when `status` transitions to `uploaded`.                                                                |
| `deleted_at`          | timestamptz | YES  | Product-delete marker. Once set, the file is terminal.                                                      |
| `storage_deleted_at`  | timestamptz | YES  | Set when the S3 `DeleteObject` for this row's storage key has succeeded.                                    |
| `created_at`          | timestamptz | NO   | `now()`.                                                                                                    |
| `updated_at`          | timestamptz | NO   | `now()` at every write.                                                                                     |

For pending rows the metadata claimed at create time (`mime_type`, `size_bytes`) is stored only for diagnostic purposes; the authoritative values are written at completion from S3's `HeadObject` and magic-byte detection.

The `name` column is the original client-supplied filename, normalized to a basename, trimmed, and capped at 255 characters. It is informational metadata only: it is never used for storage keys, authorization, object lookup, or MIME inference. If Runsheet later needs a user-editable display label or caption for files, that belongs in a separate field (for example `display_name`) or in domain-specific metadata; do not redefine `name`.

**Indexes:**

- `files_storage_identity_idx` unique on `(storage_provider, bucket, storage_key)`. Composite uniqueness survives future bucket/provider migrations.
- `files_workspace_kind_idx` on `(workspace_id, kind)` where `workspace_id IS NOT NULL`.
- `files_event_kind_idx` on `(event_id, kind)` where `event_id IS NOT NULL`.
- `files_user_kind_idx` on `(user_id, kind)` where `user_id IS NOT NULL`.
- `files_uploaded_by_idx` on `(uploaded_by)`.
- `files_pending_expiry_idx` partial on `(status, upload_expires_at)` where `status = 'pending'`. Backs future cleanup of abandoned uploads.
- `files_storage_cleanup_idx` partial on `(deleted_at, storage_deleted_at)` where `deleted_at IS NOT NULL AND storage_deleted_at IS NULL`. Backs future cleanup retries.

**CHECK constraints:**

- Kind-to-scope match:
  - `kind = 'workspace_logo'` → `workspace_id IS NOT NULL AND event_id IS NULL AND user_id IS NULL`.
  - `kind = 'event_image'` → `workspace_id IS NOT NULL AND event_id IS NOT NULL AND user_id IS NULL`.
  - `kind = 'user_avatar'` → `user_id IS NOT NULL AND workspace_id IS NULL AND event_id IS NULL`.
- Status enum: `status IN ('pending','uploaded','failed')`.
- Uploaded rows carry core metadata: `status <> 'uploaded' OR (mime_type IS NOT NULL AND size_bytes IS NOT NULL AND size_bytes > 0)`.
- Positive size: `size_bytes IS NULL OR size_bytes > 0`.
- Completion timestamp implies status: `completed_at IS NULL OR status = 'uploaded'`.
- Storage delete implies product delete: `storage_deleted_at IS NULL OR deleted_at IS NOT NULL`.

### Modified: `users`

- `DROP COLUMN avatar` (text).
- `ADD COLUMN avatar_file_id uuid REFERENCES files(id) ON DELETE SET NULL`.

The migration includes a precondition assertion: `SELECT COUNT(*) FROM users WHERE avatar IS NOT NULL` must be 0. If it is non-zero, the migration aborts.

### Modified: `workspaces`

- `ADD COLUMN logo_file_id uuid REFERENCES files(id) ON DELETE SET NULL`.

Linking invariant (enforced in the resolver, not the DB):

- `files.kind = 'workspace_logo'`
- `files.workspace_id = workspaces.id`
- `files.event_id IS NULL AND files.user_id IS NULL`
- `files.status = 'uploaded'`
- `files.deleted_at IS NULL`

### Modified: `events`

- `ADD COLUMN image_file_id uuid REFERENCES files(id) ON DELETE SET NULL`.

Linking invariant (resolver-enforced):

- `files.kind = 'event_image'`
- `files.workspace_id = events.workspace_id`
- `files.event_id = events.id`
- `files.user_id IS NULL`
- `files.status = 'uploaded'`
- `files.deleted_at IS NULL`

### Repository: `files.repo.ts`

Exports a factory `createFilesRepository(db)` whose methods close over `db`,
matching the repository pattern in `docs/dev/operating-manual.md`:

- `findById(id)` → `File | null`.
- `findByIds({ ids })` → `File[]`.
- `findByStorageIdentity({ provider, bucket, storageKey })` — internal cleanup; never used by user-facing API.
- `insertPending(input)` — inserts a row with `status = 'pending'`.
- `markUploaded(id, { mimeType, sizeBytes })` — guarded update (`WHERE id=$id AND status='pending' AND deleted_at IS NULL`); returns the affected-row count.
- `markFailed(id)` — guarded update from `pending` to `failed` (`WHERE id=$id AND status='pending'`).
- `markDeleted(id)` — guarded update setting `deleted_at` (`WHERE id=$id AND deleted_at IS NULL`).
- `markStorageDeleted(id)` — sets `storage_deleted_at` for an already-deleted row.
- `findActiveFileReferences(id)` → `Array<{ targetType, targetId, slot }>` — queries `workspaces.logo_file_id`, `events.image_file_id`, `users.avatar_file_id`.

Concurrency: the repository does not expose a `findByIdForUpdate` / row-lock primitive. Instead, every status-changing repository call is a transaction-safe guarded `UPDATE` whose `WHERE` clause includes the expected prior status. Callers (`completeFileUpload`, `deleteFile`) inspect the affected-row count and, on a zero-row outcome, re-read by `id` to disambiguate races (already-uploaded, already-deleted, failed). This keeps the repository simple and avoids dialect-specific `FOR UPDATE` quirks.

## API or Handler Changes

A new schema file `apps/api/schema/file.schema.graphql` and a new module `apps/api/src/modules/files/` introduce the file surface. After editing the schema, run `pnpm codegen`.

### Schema

```graphql
enum FileKind {
  WORKSPACE_LOGO
  EVENT_IMAGE
  USER_AVATAR
}

enum FileStatus {
  PENDING
  UPLOADED
  FAILED
}

type File {
  id: ID!
  kind: FileKind!
  status: FileStatus!
  name: String!
  mimeType: String
  sizeBytes: Int
  url: String
  createdAt: DateTime!
  updatedAt: DateTime!
  completedAt: DateTime
  deletedAt: DateTime
}

type UploadHeader {
  name: String!
  value: String!
}

type CreateFileUploadPayload {
  file: File!
  uploadUrl: String!
  method: String!
  headers: [UploadHeader!]!
  expiresAt: DateTime!
}

input CreateFileUploadInput {
  kind: FileKind!
  workspaceId: ID
  eventId: ID
  name: String!
  contentType: String!
  sizeBytes: Int!
}

extend type Query {
  file(id: ID!): File
}

extend type Mutation {
  createFileUpload(input: CreateFileUploadInput!): CreateFileUploadPayload!
  completeFileUpload(fileId: ID!): File!
  setWorkspaceLogo(workspaceId: ID!, fileId: ID): Workspace!
  setEventImage(eventId: ID!, fileId: ID): Event!
  setUserAvatar(fileId: ID): User!
  deleteFile(fileId: ID!): File!
}
```

The schema extends `Workspace` with `logo: File`, `Event` with `image: File`, and replaces the existing `User.avatar: String` with `User.avatar: File`.

`File` never exposes `storageKey`, `bucket`, `storageProvider`, `storageDeletedAt`, `workspaceId`, `eventId`, `userId`, or `uploadedBy`. The internal scope fields are required server-side but are not selectable.

### Module layout

```
apps/api/src/modules/files/
  module.ts
  resolvers.ts
  mapper.ts
  activity.ts              # workspace/event-scoped file activity wrappers
  mutations/
    create-file-upload.ts
    complete-file-upload.ts
    set-workspace-logo.ts
    set-event-image.ts
    set-user-avatar.ts
    delete-file.ts
  queries/
    file.ts
  helpers/
    validation.ts            # global MIME allow-list + global size cap
    magic-bytes.ts           # file-type wrapper over a stream
    visibility.ts            # canSeeFile(ctx, file)
```

`Workspace.logo` and `Event.image` field resolvers are registered in their respective module composers (created by spec 0001). `User.avatar` is registered in `apps/api/src/modules/users/mapper.ts`.

### `createFileUpload(input): CreateFileUploadPayload!`

`apps/api/src/modules/files/mutations/create-file-upload.ts`.

1. `requireAuth(ctx)`.
2. Parse `CreateFileUploadInput` with kind-specific Zod variants:
   - `WORKSPACE_LOGO` requires `workspaceId`; forbids `eventId`.
   - `EVENT_IMAGE` requires `eventId`; forbids `workspaceId` (derived from the event).
   - `USER_AVATAR` forbids both `workspaceId` and `eventId`.
3. Validate fields:
   - `name`: trim, take basename (strip any path component), reject empty, max 255 chars.
   - `contentType`: must be one of `image/png`, `image/jpeg`, `image/webp`.
   - `sizeBytes`: `> 0` and `<= FILE_MAX_BYTES`.
4. Authorize the slot:
   - `WORKSPACE_LOGO`: load workspace; assert it exists; call `requireWorkspacePermission(ctx, workspaceId, "workspace.update")`.
   - `EVENT_IMAGE`: load event; assert it exists, `status <> 'archived'`, and `deleted_at IS NULL`; derive `workspaceId` from the event; call `requireEventPermission(ctx, { workspaceId, eventId, requiredKey: "event.update" })`.
   - `USER_AVATAR`: `userId = ctx.user.id`.
5. Generate `file_id = uuid()`. Generate `storage_key` as described under §File Handling.
6. Insert a `pending` row in a transaction with `status='pending'`, `bucket=storageConfig.bucket`, `storage_provider='s3'`, the scope FKs, claimed `mime_type` and `size_bytes`, `uploaded_by=ctx.user.id`, and `upload_expires_at = now() + FILE_UPLOAD_TTL_SECONDS`. No activity row is written at create time.
7. Call `storage.createPresignedPutUrl({ key, contentType, expiresIn, metadata: { 'file-id': file.id, kind: file.kind, 'uploaded-by': ctx.user.id } })`.
8. Return `{ file, uploadUrl, method: 'PUT', headers, expiresAt: file.upload_expires_at }`.

The signed URL pins `Content-Type` and object metadata where the provider supports it. The browser must send the returned headers exactly. Do not require `Content-Length`; browsers do not allow application code to set it reliably, and completion verifies the actual object size.

### Client step

The browser issues `PUT uploadUrl` with the headers and binary body. The API does not see the binary.

### `completeFileUpload(fileId: ID!): File!`

`apps/api/src/modules/files/mutations/complete-file-upload.ts`.

1. `requireAuth(ctx)`.
2. Load the file. Reject `NOT_FOUND` if missing.
3. Reject `FILE_ALREADY_DELETED` if `deleted_at IS NOT NULL`.
4. If `status = 'uploaded'`, return the file unchanged (idempotent). If `status = 'failed'`, reject `FILE_UPLOAD_FAILED`.
5. Authorize: `files.uploaded_by = ctx.user.id`. Only the uploader completes.
6. If `now() > upload_expires_at`: mark the row `failed`, reject `FILE_UPLOAD_EXPIRED`.
7. `storage.headObject({ key: file.storage_key })`. Mark `failed` and reject `FILE_UPLOAD_FAILED` if any of the following:
   - Object does not exist.
   - `ContentLength` differs from the claimed `size_bytes`.
   - `ContentLength` exceeds `FILE_MAX_BYTES`.
   - `metadata['file-id']` missing or not equal to `file.id`.
   - `metadata['kind']` missing or not equal to `file.kind`.
   - `metadata['uploaded-by']` present and not equal to `file.uploaded_by`. A missing `uploaded-by` does NOT fail completion on its own — some providers normalize or drop custom metadata; the implementer logs a debug note instead. `file-id` and `kind` remain mandatory.
8. Open `storage.getObjectStream({ key, range: { start: 0, end: FILE_MAGIC_BYTES_READ_LIMIT - 1 } })`, pass through `file-type`. Mark `failed` and reject `FILE_UPLOAD_FAILED` if:
   - Detected MIME is not in the global allow-list.
   - Detected MIME does not match the claimed `contentType`.

   `FILE_MAGIC_BYTES_READ_LIMIT` is an internal constant in `apps/api/src/modules/files/helpers/magic-bytes.ts`. Default `8192`. Not an env var. Increase if a future allowed format needs a longer prefix to detect.
9. DB transaction:
   - `UPDATE files SET status='uploaded', mime_type=<detected>, size_bytes=<head.contentLength>, completed_at=now(), updated_at=now() WHERE id = $fileId AND status = 'pending' AND deleted_at IS NULL`.
   - Verify exactly one row affected. If zero, re-read the row: return idempotently if it's already `uploaded`; reject `FILE_ALREADY_DELETED` if `deleted_at IS NOT NULL`; otherwise reject `FILE_UPLOAD_FAILED`.
   - Write activity `file.uploaded` with metadata `{ file_id, kind, mime_type, size_bytes, name }` only when the row has a workspace scope (`workspace_logo` or `event_image`). User-avatar upload activity is deferred.
   - Commit.
10. Return the mapped `File`.

A failed validation step marks the row `failed` in a non-atomic post-step (`UPDATE files SET status='failed', updated_at=now() WHERE id = $fileId AND status = 'pending'`). The S3 object is left in place; it is the future cleanup job's responsibility.

### Linking mutations

`setWorkspaceLogo(workspaceId, fileId?)`, `setEventImage(eventId, fileId?)`, `setUserAvatar(fileId?)`.

When `fileId` is non-null:

1. `requireAuth(ctx)`.
2. Authorize against the target record with the same helpers as upload creation: `requireWorkspacePermission`, `requireEventPermission`, or self-target avatar.
3. Load the file row. Reject:
   - `FILE_NOT_UPLOADED` if `status <> 'uploaded'`.
   - `FILE_ALREADY_DELETED` if `deleted_at IS NOT NULL`.
   - `INVALID_INPUT` if `kind` does not match the slot.
   - `INVALID_INPUT` if ownership scope does not match the slot's parent.
4. Cross-user link guard: the file must be either uploaded by the caller (`files.uploaded_by = ctx.user.id`) or already scoped to the slot's target (its `workspace_id` / `event_id` / `user_id` matches the parent) and visible to the caller through that parent's view rule.
5. DB transaction:
   - Read previous `*_file_id`.
   - `UPDATE` the target row's `*_file_id`.
   - Write generic activity:
     - Previous null + new non-null → `file.linked`, metadata `{ file_id, target_type, target_id }`.
     - Previous non-null + new non-null and different → `file.replaced`, metadata `{ file_id, previous_file_id, target_type, target_id }`.
   - For event image only, write the secondary domain event:
     - `event.image_added` on first link.
     - `event.image_changed` on replace.
   - Commit.

When `fileId` is null (clear):

- `UPDATE … SET *_file_id = NULL`.
- Activity: `file.unlinked` with metadata `{ previous_file_id, target_type, target_id }`. For event image add `event.image_removed`.

Replacing or unlinking does not delete the previous file row. The previous file remains visible to its uploader; cleanup is operational.

For workspace logo the generic file activity row is the only audit entry. User-avatar generic activity is deferred until the activity model supports workspace-less activity. No `workspace.updated`-with-`logo_file_id` stretch and no `user.updated` event is introduced in 0004.

### `file(id: ID!): File` query

Returns null when the caller cannot see the file. Visibility is computed in `helpers/visibility.ts`:

| Row state                                                | Visible to                                                                |
| -------------------------------------------------------- | ------------------------------------------------------------------------- |
| `pending` or `failed`                                    | `uploaded_by` only. `File.url` is null.                                   |
| `uploaded` and unlinked and `deleted_at IS NULL`         | `uploaded_by` only.                                                       |
| `uploaded` and linked and `deleted_at IS NULL`           | Anyone who can view the linked record per its own rules.                  |
| `deleted_at IS NOT NULL` (any prior status)              | `uploaded_by` only. `File.url` is null.                                   |

Returning pending and failed rows to the uploader supports upload-retry UX and diagnostics. It is not the foundation for a file library; there is no broad listing query.

`Workspace.logo`, `Event.image`, and `User.avatar` field resolvers bypass the audit-only visibility for `deleted_at`-set rows: if the linked file is not `uploaded` and `deleted_at IS NULL`, the field returns null. The resolver never returns deleted files through a parent slot.

### `File.url` resolver

Returns null when `status <> 'uploaded'`, when `deleted_at IS NOT NULL`, or when `storage.createPresignedGetUrl` fails. Otherwise returns a presigned GET URL with TTL `FILE_DOWNLOAD_TTL_SECONDS`. The URL may contain the object key as part of the signed storage URL; the application never exposes `storage_key` as a structured field, never logs signed URLs, and never stores them.

### `deleteFile(fileId: ID!): File!`

Terminal delete with best-effort S3 cleanup.

1. `requireAuth(ctx)`.
2. Load the file. Reject `NOT_FOUND` if missing.
3. Reject `FILE_ALREADY_DELETED` if `deleted_at IS NOT NULL`.
4. Authorize by status:
   - `uploaded`: the caller has the slot's update permission for the recorded `workspace_id` / `event_id` / `user_id` (`workspace.update`, `event.update`, or self-target avatar) OR `uploaded_by = ctx.user.id`.
   - `pending` or `failed`: `uploaded_by = ctx.user.id` only.
5. For `status = 'uploaded'`: call `findActiveFileReferences(file.id)`. If any active FK references it, reject `FILE_STILL_LINKED`. For `pending` and `failed` rows the link check is skipped — they are never linkable. The post-commit `storage.deleteObject` still runs; an S3 "not found" response counts as success and `storage_deleted_at` is set.
6. DB transaction:
   - `UPDATE files SET deleted_at = now(), updated_at = now() WHERE id = $fileId AND deleted_at IS NULL`.
   - Verify exactly one row affected. If zero, return `FILE_ALREADY_DELETED`.
   - Write activity `file.deleted` with metadata `{ file_id, kind, status }`.
   - Commit.
7. After commit, call `storage.deleteObject({ key: file.storage_key })`. Treat S3 "not found" as success.
8. On success, `UPDATE files SET storage_deleted_at = now(), updated_at = now() WHERE id = $fileId`.
9. On S3 failure, leave `storage_deleted_at = NULL` and log a warning with `{ file_id, kind, msg: "Storage delete failed", reason: <safe error name> }`. The product delete still succeeded; future cleanup retries. Do not surface the failure to the caller; return the deleted file.

`FILE_STORAGE_DELETE_FAILED` is intentionally not exposed from `deleteFile`. A future admin-cleanup surface may surface it.

### REST surface

None. File handling is entirely GraphQL plus the direct PUT to S3.

## Permissions

No new permission keys are introduced. File actions ride on 0001 keys.

| Action                                  | Permission                                                                                                  |
| --------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `createFileUpload` for `WORKSPACE_LOGO` | `workspace.update` on target workspace.                                                                     |
| `createFileUpload` for `EVENT_IMAGE`    | `event.update` on target event (union of workspace + event role permissions per 0001).                      |
| `createFileUpload` for `USER_AVATAR`    | Authenticated; target is `ctx.user`.                                                                        |
| `completeFileUpload`                    | `files.uploaded_by = ctx.user.id`.                                                                          |
| `setWorkspaceLogo`                      | `workspace.update` on target workspace plus the cross-user link guard.                                      |
| `setEventImage`                         | `event.update` on target event plus the cross-user link guard.                                              |
| `setUserAvatar`                         | Authenticated; target is `ctx.user`.                                                                        |
| `file(id)` for linked uploaded file     | View permission on the linked record.                                                                       |
| `file(id)` for unlinked or non-uploaded | `uploaded_by = ctx.user.id`.                                                                                |
| `deleteFile` for `uploaded` file        | Slot update permission OR `uploaded_by = ctx.user.id`.                                                      |
| `deleteFile` for `pending` / `failed`   | `uploaded_by = ctx.user.id` only.                                                                           |

The suggested file permissions documented in [docs/domains/files.md:222-229](../domains/files.md) (`file.upload`, `file.replace`, `file.unlink`, `file.delete`, `file.restore`, `file.hard_delete`) are intentionally not introduced. The deferred `event.image.manage` from [docs/domains/events.md:315](../domains/events.md) is also not introduced.

## Activity Log

This spec uses the canonical file activity catalog for workspace/event-scoped MVP files. `docs/domains/activity.md` uses `file.deleted` and marks `file.restored` as future-only. The event-image companions at [docs/domains/activity.md:721-723](../domains/activity.md) (`event.image_added`, `event.image_changed`, `event.image_removed`) are already canonical and used unchanged.

### Primary file activity

Always recorded:

| Type             | When                                                              | Metadata                                                                              | Target  |
| ---------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------- | ------- |
| `file.uploaded`  | `completeFileUpload` succeeds and the row reaches `uploaded`.     | `{ file_id, kind, mime_type, size_bytes, name }`                                      | file    |
| `file.linked`    | A `*_file_id` transitions from null to a value.                   | `{ file_id, target_type, target_id }`                                                 | file    |
| `file.replaced`  | A `*_file_id` transitions from one value to a different value.    | `{ file_id, previous_file_id, target_type, target_id }`                               | file    |
| `file.unlinked`  | A `*_file_id` transitions from a value to null.                   | `{ previous_file_id, target_type, target_id }`                                        | file    |
| `file.deleted`   | `deleteFile` succeeds and `deleted_at` is set.                    | `{ file_id, kind, status }`                                                           | file    |

These primary file activity rows are written only for rows with a non-null
`workspace_id`. User-avatar rows do not produce generic file activity in 0004.

`file.restored` is not used by this spec.

### Secondary event-image activity

Recorded alongside the generic file row for event-image lifecycle only:

| Type                    | When                                       |
| ----------------------- | ------------------------------------------ |
| `event.image_added`     | Companion to `file.linked` on event image. |
| `event.image_changed`   | Companion to `file.replaced` on event image. |
| `event.image_removed`   | Companion to `file.unlinked` on event image. |

No domain-specific activity is introduced for workspace logo or user avatar. Workspace-logo changes use the generic workspace-scoped file row; user-avatar activity is deferred.

### Metadata invariants

- Never include `storage_key`, `bucket`, signed URLs, or binary content.
- Never include S3 credentials or any header containing `Authorization` or `x-amz-`.
- `name` (the original client-supplied filename) is allowed.
- File ids and target ids are safe.

### Naming convention

Activity metadata keys are DB-style snake_case (`file_id`, `mime_type`, `size_bytes`, `name`, `target_type`, `target_id`). GraphQL fields are camelCase (`mimeType`, `sizeBytes`). The `name` column happens to be a single word and so renders the same in both layers — this is intentional and noted here to head off future rename pressure. If a future user-editable label is needed, add a separate field (for example `display_name` / `displayName`) rather than redefining `name`.

## File Handling

This spec is the file-handling spec; the rules here are the source of truth.

### Storage configuration

S3 deployment configuration is read in `apps/api/src/app/config.ts`, the only production source file allowed to consume `process.env` for app config (see `AGENTS.md`). File TTLs and size limits are code constants in the storage module.

| Setting                       | Default     | Notes                                                            |
| ----------------------------- | ----------- | ---------------------------------------------------------------- |
| `S3_ENDPOINT`                 | undefined   | Required for non-AWS providers (R2, S3Proxy).                    |
| `S3_REGION`                   | `auto`      | Region or `auto` for R2.                                         |
| `S3_BUCKET`                   | -           | Required in production. Boot fails if absent.                    |
| `S3_ACCESS_KEY_ID`            | -           | Required in production.                                          |
| `S3_SECRET_ACCESS_KEY`        | -           | Required in production.                                          |
| `S3_FORCE_PATH_STYLE`         | `false`     | `true` for S3Proxy and R2 path-style.                            |
| `FILE_UPLOAD_TTL_SECONDS`     | `600`       | Code constant for signed PUT URL TTL.                            |
| `FILE_DOWNLOAD_TTL_SECONDS`   | `900`       | Code constant for signed GET URL TTL.                            |
| `FILE_MAX_BYTES`              | `5_242_880` | Code constant for global upload cap (5 MB).                      |

`appContext.storage` exposes the storage provider. Resolved storage config is kept inside the storage provider setup; do not add a broad `appContext.config` object.

### Storage provider interface

`apps/api/src/core/storage/`:

- `storage.types.ts` — `StorageProvider` interface:
  - `createPresignedPutUrl({ key, contentType, expiresIn, metadata })` → `{ url, method: 'PUT', headers, expiresAt }`.
  - `createPresignedGetUrl({ key, expiresIn })` → `{ url, expiresAt }`.
  - `headObject({ key })` → `{ exists, contentLength?, contentType?, metadata? }`.
  - `getObjectStream({ key, range? })` → `Readable`.
  - `deleteObject({ key })` → `void` (treats "not found" as success).
- `s3.provider.ts` — AWS SDK v3 implementation. Uses `@aws-sdk/s3-request-presigner`. Honors `forcePathStyle` from config.
- `storage.provider.ts` — `createStorageProvider(config): StorageProvider`. Constructs one lazy `S3Client` per provider instance.
- `storage-key.ts` — pure helper. Generates keys server-side; never accepts caller input.

`putObject` is intentionally not on the interface; direct upload is the only path in MVP. Add it when a future spec needs server-side uploads (for example report exports).

### Object-key conventions

Each key ends with a URL-safe random nonce. The `file.id` is part of the path so keys are unique even if a nonce repeats.

| Kind             | Key                                                                              |
| ---------------- | -------------------------------------------------------------------------------- |
| `workspace_logo` | `workspaces/{workspace_id}/logos/{file_id}/{nonce}`                              |
| `event_image`    | `workspaces/{workspace_id}/events/{event_id}/images/{file_id}/{nonce}`           |
| `user_avatar`    | `users/{user_id}/avatars/{file_id}/{nonce}`                                      |

Keys never include a file extension. `mime_type` drives the `Content-Type` of signed GET responses where the SDK supports overriding it; otherwise the stored object's content type is returned.

### Presigned PUT signing

`createPresignedPutUrl` signs a PUT with:

- `Content-Type` equal to the client-claimed type from `CreateFileUploadInput.contentType`.
- Do not require a signed `Content-Length` header. Browser `fetch` does not allow application code to set it reliably. `completeFileUpload` verifies the actual object length via storage `HeadObject`.
- Object metadata (S3 `x-amz-meta-*`): `file-id`, `kind`, `uploaded-by`.

The returned `headers` array lists every header the browser must send for the signature to validate. For non-AWS providers the signer may include provider-specific headers (for example `x-amz-content-sha256`); they pass through unchanged.

Client-claimed `contentType` and `sizeBytes` are signed-URL inputs only. Authoritative MIME and size are detected during `completeFileUpload`, which treats `HeadObject.ContentLength` and magic-byte detection as the source of truth and rejects any mismatch.

The original file name is NOT placed in S3 metadata. It can contain unusual characters and is already in the DB column `files.name`.

### Direct-upload security invariants

- The signed PUT URL is scoped to exactly one `storage_key`. The backend never accepts a client-provided storage key.
- `storage_key` is generated server-side from `file.id` plus a server-side nonce.
- Completion verifies object existence, `file-id` metadata match, `kind` metadata match, `ContentLength` matches the claimed `size_bytes` and is within `FILE_MAX_BYTES`, and magic-byte MIME is both in the global allow-list and matches the claimed `contentType`.
- On any mismatch the row is marked `failed`. The storage object is left for cleanup.
- The signed PUT URL never appears in activity metadata, logs, or any response field outside `CreateFileUploadPayload.uploadUrl`.
- Logs may include `file_id`, `kind`, and a short failure reason. Logs must not include the signed URL, `storage_key`, `bucket`, or S3 credentials.

### Read URL derivation

`File.url` is derived from `storage_key` at read time through `storage.createPresignedGetUrl` with TTL `FILE_DOWNLOAD_TTL_SECONDS`. The application never stores or logs the resulting URL.

### Cleanup contract

Cleanup is operational follow-up; no cron lands in this spec. The contract is fixed so a future operational spec can wire it up without re-deriving rules.

| Condition                                                                                                | Action                                                                                                  | Suggested retention      |
| -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | ------------------------ |
| `status = 'pending' AND upload_expires_at < now()`                                                       | Mark `failed`. Attempt `storage.deleteObject`. On success record `storage_deleted_at`.                  | Mark `failed` at 1 h.    |
| `status = 'failed' AND updated_at < now() - retention`                                                   | Attempt `storage.deleteObject`. Hard-delete the row.                                                    | Hard-delete at 7 d.      |
| `deleted_at IS NOT NULL AND storage_deleted_at IS NULL`                                                  | Retry `storage.deleteObject`. On success record `storage_deleted_at`.                                   | Every 15 minutes.        |
| `deleted_at IS NOT NULL AND storage_deleted_at IS NOT NULL AND deleted_at < now() - retention` and `findActiveFileReferences(id)` empty | Hard-delete the row.                                                                                    | Hard-delete at 30 d.     |
| Linked files                                                                                             | Never touched by cleanup. `deleteFile` rejects linked uploaded files before setting `deleted_at`.       | —                        |

The cleanup spec may tune retention windows; the queries and conditions are stable.

**Audit preservation.** Hard-deleting a `files` row is an operational cleanup step that may run only after the row is no longer referenced by any activity-log UX that needs to resolve file metadata. The cleanup job may alternatively keep the DB row indefinitely and only delete the storage bytes, swapping a row hard-delete for a tombstone treatment. The choice is owned by the cleanup spec; this spec requires only that the storage object be removable and that linked files never be touched.

## Validation Rules

`CreateFileUploadInput`:

- `kind` is a `FileKind` enum value (`WORKSPACE_LOGO`, `EVENT_IMAGE`, `USER_AVATAR`).
- `WORKSPACE_LOGO` requires `workspaceId`; rejects `eventId`.
- `EVENT_IMAGE` requires `eventId`; rejects `workspaceId` (the workspace is derived from the event).
- `USER_AVATAR` rejects both `workspaceId` and `eventId`.
- `name`: trimmed, basename-only (strip any path component), non-empty after trim, max 255 chars. Stored verbatim into `files.name`; never used to derive storage keys, authorize requests, or infer MIME type.
- `contentType`: one of `image/png`, `image/jpeg`, `image/webp`.
- `sizeBytes`: integer `> 0` and `<= FILE_MAX_BYTES`.

Input shapes that violate the above are rejected with `INVALID_INPUT`.

Linking mutations validate:

- `fileId` (when non-null) refers to an existing file.
- File `kind` matches the slot.
- File ownership scope matches the slot's parent.
- File is `uploaded` and not deleted.
- The cross-user link guard.

`deleteFile` validates ownership and that an `uploaded` target is not linked.

## State Transitions

### Status semantics

- `pending`: an upload URL was issued and the row exists, but the object has not yet passed backend validation. Not linkable, not addressable via `File.url`.
- `failed`: validation, expiry, or completion failed. The row is preserved for diagnostics and uploader-side cleanup. Never linkable.
- `uploaded`: the object passed backend validation. Linkable if `kind` and ownership scope match the slot.
- `deleted_at IS NOT NULL`: terminal regardless of prior `status`. Never linkable, no `File.url`. Visible to `uploaded_by` only.

### Diagram

`files.status`:

```
                          createFileUpload
                                 │
                                 ▼
                            ┌─────────┐
                            │ pending │──── timeout / validation failure ──┐
                            └────┬────┘                                    │
                                 │                                         ▼
                       completeFileUpload                              ┌───────┐
                                 │                                     │ failed│
                                 ▼                                     └───────┘
                            ┌─────────┐
                            │ uploaded│
                            └────┬────┘
                                 │
                                 │  deleteFile
                                 ▼
                       (status retained; deleted_at set;
                        storage_deleted_at set on S3 success)
```

Allowed transitions:

| From    | To       | Trigger                                                                                                | Actor              |
| ------- | -------- | ------------------------------------------------------------------------------------------------------ | ------------------ |
| —       | pending  | `createFileUpload` succeeds.                                                                            | Authenticated user with slot permission. |
| pending | uploaded | `completeFileUpload` succeeds (object verified, MIME and size valid).                                   | `uploaded_by`.     |
| pending | failed   | `completeFileUpload` validation fails OR `upload_expires_at` passed.                                    | `uploaded_by` (or future cleanup). |
| uploaded| (terminal delete) | `deleteFile`. `deleted_at` set; `status` retained for audit; `storage_deleted_at` set on S3 success. | Slot operator or uploader. |
| pending | (terminal delete) | `deleteFile`. `deleted_at` set; S3 deletion attempted regardless.                            | Uploader.          |
| failed  | (terminal delete) | `deleteFile`. `deleted_at` set; S3 deletion attempted regardless.                            | Uploader.          |

`deleted_at` is one-way. There is no transition back from deleted.

Linking transitions on the parent record:

| Slot                           | From                | To                  | Activity                                                |
| ------------------------------ | ------------------- | ------------------- | ------------------------------------------------------- |
| `workspaces.logo_file_id`      | null                | uploaded file       | `file.linked`                                           |
| `workspaces.logo_file_id`      | uploaded file A     | uploaded file B     | `file.replaced`                                         |
| `workspaces.logo_file_id`      | uploaded file       | null                | `file.unlinked`                                         |
| `events.image_file_id`         | null                | uploaded file       | `file.linked` + `event.image_added`                     |
| `events.image_file_id`         | uploaded file A     | uploaded file B     | `file.replaced` + `event.image_changed`                 |
| `events.image_file_id`         | uploaded file       | null                | `file.unlinked` + `event.image_removed`                 |
| `users.avatar_file_id`         | null                | uploaded file       | none in 0004                                            |
| `users.avatar_file_id`         | uploaded file A     | uploaded file B     | none in 0004                                            |
| `users.avatar_file_id`         | uploaded file       | null                | none in 0004                                            |

### Error codes

Codes are exposed via `extensions.code` per 0001's `ApiError` convention.

| Code                    | When                                                                                                   |
| ----------------------- | ------------------------------------------------------------------------------------------------------ |
| `FILE_NOT_UPLOADED`     | A mutation requires `status = 'uploaded'` but the file is `pending` or `failed`.                       |
| `FILE_ALREADY_DELETED`  | A mutation requires `deleted_at IS NULL` but the file is already deleted.                              |
| `FILE_STILL_LINKED`     | `deleteFile` on an `uploaded` file that is referenced by an active `*_file_id`.                        |
| `FILE_UPLOAD_EXPIRED`   | `completeFileUpload` past `upload_expires_at`. Row is marked `failed`.                                 |
| `FILE_UPLOAD_FAILED`    | `completeFileUpload` validation failed (object missing, metadata mismatch, MIME mismatch, etc.).       |

`FILE_STORAGE_DELETE_FAILED` is intentionally not exposed from `deleteFile`. A future admin-cleanup surface may surface it.

## UI Notes

The dashboard ships reusable upload plumbing in the same release as the API
change. Visible upload controls should be added only where a current route or
surface exists; do not wire upload UI into top-level `App.tsx`.

- A new `useFileUpload` hook in `apps/dashboard/src/modules/files/api/` orchestrates `createFileUpload → fetch(PUT) → completeFileUpload`.
- A new shared fragment `apps/dashboard/src/graphql/fragments/file.ts` covers `{ id url status name }`.
- When the API changes `User.avatar` from `String` to `File`, the dashboard user fragment switches to `avatar { id url status name }`.
- User-avatar UI is deferred unless an account/settings surface is introduced first.

Surfaces touched by linking flows ship as part of the workspaces and events surfaces (built by 0001 follow-ups). The minimum this spec requires from the dashboard is:

- No avatar upload button is required until a real user/account surface exists.
- A workspace logo upload control on the workspace settings surface, when that surface ships.
- An event image upload control on the event settings surface, when that surface ships.

Error handling:

- `FILE_NOT_UPLOADED`, `FILE_ALREADY_DELETED`, and `FILE_STILL_LINKED` surface as inline form errors.
- `FILE_UPLOAD_EXPIRED` prompts the user to retry; the hook calls `createFileUpload` again.
- `FILE_UPLOAD_FAILED` surfaces as a generic upload error with a "try again" prompt.

CORS:

- The bucket must allow `PUT` from each dashboard origin in `DASHBOARD_ORIGIN`. Production CORS is provisioned by the deployment; local S3Proxy CORS is configured via the `S3PROXY_CORS_*` environment variables documented in the dev README (not part of this spec's code changes).

## Test Plan

Product tests are co-located under `apps/api/src/modules/files/` and `apps/api/src/core/storage/`. Shared fixtures and app/storage helpers stay under `apps/api/test/helpers/`.

### Unit tests

- `apps/api/src/modules/files/helpers/validation.test.ts`: global MIME allow-list, global size cap, name trim/basename normalization, per-kind input strictness.
- `apps/api/src/core/storage/storage-key.test.ts`: key format per kind; uniqueness across 10k generations; no caller input ever appears in the key.
- `apps/api/src/modules/files/helpers/magic-bytes.test.ts`: PNG, JPEG, WebP fixtures detected correctly across the `FILE_MAGIC_BYTES_READ_LIMIT` prefix; SVG and GIF rejected; garbage rejected without throwing. Fixtures cover each allowed MIME so coverage scales with the allow-list.
- `apps/api/src/modules/files/helpers/visibility.test.ts`: full matrix of `(status × linked? × deleted? × caller relation)` cases.

### Integration tests (`app.inject` + shared app helper + opt-in DB via `TEST_DATABASE_URL`)

`createFileUpload`:

- Happy path per kind: returns `status: PENDING`, `url: null`, non-empty `uploadUrl`, and `headers` includes `Content-Type` plus required `x-amz-meta-*` values. It must not require `Content-Length`.
- Rejects unauthorized caller per kind.
- Rejects strict-input violations: `EVENT_IMAGE` with `workspaceId`, oversize `sizeBytes`, disallowed `contentType`, empty / oversize `name`.
- Rejects deleted / archived workspace or event.

`completeFileUpload`:

- Happy path: stub `headObject` returns matching `ContentLength`, `Content-Type`, and metadata (`file-id`, `kind`); stub `getObjectStream` returns a fixture PNG. Resolver transitions to `uploaded`, writes `file.uploaded` activity for workspace/event-scoped rows, and returns `File` with non-null `url`.
- Idempotency: a second call on `uploaded` returns the file unchanged with no second activity row.
- Rejects when object missing, `ContentLength` mismatch, `ContentType` mismatch, magic-byte mismatch, oversize, metadata `file-id` mismatch, metadata `kind` mismatch. Each marks the row `failed`.
- Rejects past `upload_expires_at` with `FILE_UPLOAD_EXPIRED`; row marked `failed`.
- Rejects non-uploader callers.
- Rejects `deleted_at`-set rows with `FILE_ALREADY_DELETED`.

Linking:

- `setX` rejects `pending` and `failed` files with `FILE_NOT_UPLOADED`.
- `setX` rejects `deleted_at`-set files with `FILE_ALREADY_DELETED`.
- Scope, kind, and cross-user-hijack rejections each have a dedicated test.
- Transition emits correct primary + secondary activity (with `previous_file_id` on replace).
- Replace does not delete the previous file row; the previous file remains reachable by its uploader.

Delete:

- `deleteFile` on uploaded-and-linked rejects with `FILE_STILL_LINKED`.
- `deleteFile` on uploaded-and-unlinked: sets `deleted_at`; writes `file.deleted`; calls `storage.deleteObject`; sets `storage_deleted_at` on success; `File.url` is null afterward.
- `deleteFile` when S3 fails: still sets `deleted_at`; leaves `storage_deleted_at = NULL`; writes `file.deleted`; logs safe failure info; returns success.
- `deleteFile` when S3 object missing: treats deletion as successful and sets `storage_deleted_at`.
- `deleteFile` on `pending` / `failed`: uploader-only; calls `storage.deleteObject`; sets `deleted_at`; sets `storage_deleted_at` on success.
- `deleteFile` on already-deleted: rejects with `FILE_ALREADY_DELETED`.
- Deleted file cannot be linked even if `storage_deleted_at IS NULL`.

Race conditions:

- `deleteFile` runs while the file is pending; a subsequent `completeFileUpload` rejects with `FILE_ALREADY_DELETED` and does not write a `file.uploaded` activity.
- Two `completeFileUpload` calls race on the same pending row: the first writes `file.uploaded`; the second returns the uploaded row idempotently without a second activity row.
- `deleteFile` runs after `completeFileUpload` but before any link: the deletion succeeds, and a subsequent `setX(workspaceId, fileId)` rejects with `FILE_ALREADY_DELETED`.
- A claimed `sizeBytes` is smaller than the actual S3 object: `completeFileUpload` catches it via `HeadObject.ContentLength` and rejects `FILE_UPLOAD_FAILED`. The test does not rely on S3/S3Proxy to reject the PUT.

Query:

- `file(id)` returns null for callers without visibility per the matrix.
- `Workspace.logo`, `Event.image`, `User.avatar` field resolvers return null when the FK is null or when the referenced file is not `uploaded` with `deleted_at IS NULL`.
- `File.url` is null for non-uploaded, deleted, and storage-unhealthy cases; non-null otherwise.

Schema and audit acceptance:

- Schema introspection asserts `File` exposes no `storageKey`, `bucket`, `storageProvider`, `storageDeletedAt`, `workspaceId`, `eventId`, `userId`, or `uploadedBy`.
- `restoreFile` is not present in the schema.
- Activity-row inspection across all integration tests asserts `metadata` JSON contains no `storage_key`, no `bucket`, no `https://` URLs, and no `x-amz-` strings.
- Log capture during failed-upload and failed-S3-delete tests asserts no signed URL, no `storage_key`, no S3 secret values appear.

### Test infrastructure

- `apps/api/test/helpers/storage.ts`: in-memory `StorageProvider` stub configurable per test. Records all `createPresignedPutUrl`, `createPresignedGetUrl`, `headObject`, `getObjectStream`, and `deleteObject` calls. Signed URLs returned by the stub use the form `https://stub.test/{put|get}/{key}?...` so a leaked storage key surfaces in API responses.
- `withTestApp` accepts an optional `storage` override (mirrors the existing `db` override). Production code never passes it.

### Manual verification

- Start S3Proxy via Docker with permissive CORS (see [docs/dev/files.md](../dev/files.md)). Configure `S3_*` envs. `pnpm dev`.
- Through the dashboard: trigger workspace-logo upload, then event-image (after creating an event), then user-avatar. Each flow calls `createFileUpload`, performs `fetch(uploadUrl, { method: 'PUT', headers, body: file })`, then `completeFileUpload`, then the relevant linking mutation.
- Inspect `pnpm --filter @runsheet/api db:studio`: workspace/event-scoped `file.uploaded`, `file.linked`, `file.replaced`, `file.unlinked`, and `event.image_added/changed/removed` rows exist with no `storage_key`, `bucket`, or `https://` URL in metadata. Avatar rows do not produce generic file activity in 0004.
- `deleteFile` on a linked file → rejected. Unlink → `deleteFile` succeeds; `deleted_at` and `storage_deleted_at` both set; object removed from the local S3Proxy bucket.
- Start `createFileUpload`, skip the PUT, let TTL expire. `completeFileUpload` fails with `FILE_UPLOAD_EXPIRED`; row is `failed`. `deleteFile` on that row succeeds.
- Attempt to link a deleted file → rejected with `FILE_ALREADY_DELETED`.
- Production startup with required `S3_*` env unset fails during config validation. TypeScript build alone does not prove runtime config validity.

## Open Questions

- **(Product)** Should the dashboard surface let a user see their own `pending` and `failed` uploads for self-cleanup? Not in this spec's scope. Track separately if product wants it.
- None blocking for the 0004 implementation.

## Rollout/Migration Notes

This spec ships one Drizzle migration:

1. `CREATE TABLE files (...)` with all CHECK constraints and indexes.
2. `ALTER TABLE workspaces ADD COLUMN logo_file_id uuid REFERENCES files(id) ON DELETE SET NULL`.
3. `ALTER TABLE events ADD COLUMN image_file_id uuid REFERENCES files(id) ON DELETE SET NULL`.
4. `ALTER TABLE users DROP COLUMN avatar`, with precondition assertion `SELECT COUNT(*) FROM users WHERE avatar IS NOT NULL = 0`.
5. `ALTER TABLE users ADD COLUMN avatar_file_id uuid REFERENCES files(id) ON DELETE SET NULL`.

Sequencing:

- This spec requires 0001 to be in code. `workspaces`, `events`, `activity_log`, and the permission machinery must exist before this spec's modules build. Dashboard upload integration (issue 7) additionally requires 0002 (dashboard shell and workspace navigation) for the workspace, user, and event UI surfaces where file upload lands.
- There is no feature flag. Production boot fails if `S3_BUCKET`, `S3_ACCESS_KEY_ID`, or `S3_SECRET_ACCESS_KEY` are unset; configure them in the deployment secret store before deploying.
- Configure CORS on the bucket to allow `PUT`, `GET`, and `HEAD` from each `DASHBOARD_ORIGIN`. Allowed request headers must include `Content-Type`. The SDK hoists `x-amz-meta-*` metadata into the presigned URL as query parameters, so they do not need to be allowed as request headers. Do not require `Content-Length` as an allowed request header. Production CORS is part of deployment; local S3Proxy CORS is documented in the dev README.

Dashboard rollout:

- `User.avatar` changes shape from `String` to `File`. The dashboard fragment and urql cache updates ship with the schema change. Visible avatar upload UI is deferred until a real account/user surface exists. Run `pnpm codegen` after the schema change; `pnpm typecheck` covers correctness.

Doc follow-ups verified in this spec:

- [docs/domains/activity.md](../domains/activity.md) marks `file.restored` as future-only.
- [docs/domains/files.md](../domains/files.md) §Upload is aligned with the direct-to-storage MVP flow.
- [docs/domains/files.md](../domains/files.md) §File Record allows the simpler `uploaded_by` FK shape used in MVP.

Operational follow-up (no MVP code):

- Implement the cleanup cron per §File Handling → Cleanup contract.

## Task Breakdown

Use the task files under [docs/tasks/0004-files-and-media/](../tasks/0004-files-and-media/) as the implementation checklist.

1. **`00-spec-and-domain-alignment.md`** — reconcile this spec with domain docs, activity docs, and current repo conventions before coding.
2. **`01-storage-and-config.md`** — add storage config/provider and local S3Proxy docs.
3. **`02-database-repository-and-migration.md`** — add the files schema, linking FKs, repository, and migration.
4. **`03-graphql-schema-and-module-scaffold.md`** — add SDL, generated types, and the folder-scoped files module scaffold.
5. **`04-upload-flow.md`** — implement `createFileUpload` and `completeFileUpload`.
6. **`05-linking-query-and-delete-flow.md`** — implement link/unlink/read/delete flows and parent field resolution.
7. **`06-dashboard-upload-integration.md`** — add dashboard GraphQL documents and reusable upload hook; visible UI only where current routes support it.
8. **`07-tests-docs-and-hardening.md`** — finish security/concurrency tests and production-readiness docs.

Dependencies: 00 first. 01 before 02/04. 02 before 03/04/05. 03 before 04/05/06. 04 before 05. 05 before 06/07. 07 last.
