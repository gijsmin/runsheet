# 07. Google Avatar Import

## Objective

Import Google's `picture` claim as a best-effort user avatar after a
successful sign-up or link, without running external HTTP or storage work
inside the identity transaction.

## Dependencies

- Task 05.
- The 0004 files/storage implementation must already be present.

## Files Likely Touched

- `apps/api/src/core/storage/storage.types.ts`
- `apps/api/src/core/storage/s3.provider.ts`
- `apps/api/src/modules/auth/oauth/avatar-import.ts` (new)
- `apps/api/src/modules/files/helpers/magic-bytes.ts`
- `apps/api/src/modules/files/helpers/validation.ts`
- `apps/api/src/db/repositories/files.repo.ts`
- `apps/api/src/db/repositories/users.repo.ts`
- `apps/api/src/modules/auth/oauth/avatar-import.test.ts`
- `apps/api/src/modules/auth/oauth/avatar-import.integration.test.ts`

## Steps

1. Add a narrow server-side storage helper:
   - preferably `putObject({ key, body, contentType, metadata })` on the
     storage provider,
   - reuse the existing S3 client rather than presigned browser PUT URLs.
2. Add `importGoogleAvatarIfNeeded` in `modules/auth/oauth/`:
   - accept `userId`, optional `pictureUrl`, repositories, storage, and
     timeout config,
   - return a skipped/imported/failed result for structured logging.
3. Skip when:
   - no `picture` claim,
   - user already has `avatar_file_id`,
   - storage is not configured.
4. Validate URL before fetch:
   - require `https:`,
   - reject localhost, private ranges, link-local ranges, and malformed
     hostnames,
   - cap redirects and revalidate each redirect target.
5. Fetch with timeout and bounded reads:
   - reject non-2xx,
   - reject `Content-Length` over `FILE_MAX_BYTES`,
   - stop reading once bytes exceed `FILE_MAX_BYTES`.
6. Validate bytes:
   - reuse 0004 MIME allow-list and magic-byte detection,
   - accept PNG/JPEG/WebP only.
7. Write storage and DB:
   - create server-generated `user_avatar` storage key,
   - upload bytes,
   - insert an uploaded `files` row with user scope,
   - set `users.avatar_file_id` using existing guarded repository behavior.
8. Wire task 05 sign-up/link outcomes to call the import helper after the
   identity transaction commits.
9. Log only coarse failure reasons without raw picture URL.

## Tests

- `pnpm --filter @runsheet/api test -- avatar-import.test.ts`
- `pnpm --filter @runsheet/api test:integration -- avatar-import.integration.test.ts`

Required cases:

- Valid image imports and sets `users.avatar_file_id`.
- Existing avatar skips import.
- Missing picture skips import.
- Non-HTTPS URL is rejected non-blockingly.
- Localhost/private/link-local target is rejected non-blockingly.
- Redirect to disallowed target is rejected.
- Timeout is non-blocking.
- Oversize response is non-blocking.
- Disallowed MIME or bad magic bytes is non-blocking.
- Storage failure is non-blocking.
- Raw picture URL is not persisted.

## Acceptance Criteria

- Avatar import never rolls back sign-up/link.
- No external fetch or S3 upload occurs inside the identity transaction.
- Imported files obey 0004 user-avatar scope and storage-key rules.
- SSRF protections are explicit and tested.

## Non-Goals

- Re-import or refresh avatar from Google.
- Image resizing or variant generation.
- Browser-mediated upload for Google avatars.
