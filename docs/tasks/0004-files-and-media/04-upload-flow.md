# 04. Upload flow

## Goal

Implement `createFileUpload` and `completeFileUpload`: authorize the upload
session, create a pending file row, return a presigned PUT URL, verify the
object after upload, atomically mark it uploaded, and write workspace/event file
activity where applicable.

## Implementation Notes

- Uploads are direct-to-storage. The API never proxies binary bodies.
- Do not require or document browser-set `Content-Length`.
- Verify exact object size at completion using storage `HeadObject`.
- Verify MIME by magic bytes, not by client `Content-Type`.
- Use `requireWorkspacePermission` and `requireEventPermission`; do not use
  generic `requirePermission` for workspace/event-scoped file slots.
- `EVENT_IMAGE` requires `eventId` only; derive workspace from the event.
- User-avatar completion does not write generic file activity in 0004.

## Likely Files Touched

- `apps/api/src/core/errors/error-code.ts`
- `apps/api/src/core/graphql/context.ts`
- `apps/api/src/modules/files/helpers/validation.ts`
- `apps/api/src/modules/files/helpers/magic-bytes.ts`
- `apps/api/src/modules/files/activity.ts`
- `apps/api/src/modules/files/mutations/create-file-upload.ts`
- `apps/api/src/modules/files/mutations/complete-file-upload.ts`
- `apps/api/test/helpers/storage.ts`
- `apps/api/test/helpers/app.ts`
- `apps/api/src/modules/files/mutations/upload.integration.test.ts`
- `packages/validation/src/*` if portable input schemas are shared

## Acceptance Criteria

- New file error codes exist: `FILE_NOT_UPLOADED`,
  `FILE_ALREADY_DELETED`, `FILE_STILL_LINKED`, `FILE_UPLOAD_EXPIRED`,
  `FILE_UPLOAD_FAILED`.
- `GraphQLContext` includes `storage`.
- `createFileUpload` enforces kind-specific shape and authorization:
  - `WORKSPACE_LOGO`: `workspaceId`, `workspace.update`
  - `EVENT_IMAGE`: `eventId`, derive workspace, `event.update`
  - `USER_AVATAR`: authenticated self
- `createFileUpload` inserts a pending row and returns `uploadUrl`, `PUT`,
  returned headers, and expiry. Returned required headers exclude
  `Content-Length`.
- `completeFileUpload` allows only the uploader to complete.
- Completion rejects deleted, failed, expired, missing-object, bad-metadata,
  bad-size, and bad-magic-byte states with the documented file error codes.
- Completion marks validation failures as `failed` and leaves storage cleanup
  to a future job.
- `markUploaded` is the atomic gate; idempotent second completion returns the
  already uploaded file and writes no duplicate activity.
- `file.uploaded` activity is written only for workspace/event-scoped files and
  never contains storage keys, buckets, signed URLs, credentials, cookies, or
  authorization headers.

## Test Requirements

- GraphQL integration tests using shared app helpers and an in-memory storage
  stub.
- Happy path for all three kinds.
- Authorization failures per kind.
- Expired upload.
- Missing object.
- Size mismatch and size over cap.
- MIME/magic-byte mismatch.
- Metadata mismatch.
- Non-uploader completion.
- Idempotent duplicate completion.
- Activity metadata safety for workspace/event uploads.

## Dependencies

- Depends on tasks 00, 01, 02, and 03.
