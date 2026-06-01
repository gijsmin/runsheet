# 01. Storage provider and configuration

## Goal

Add the S3-compatible storage abstraction, runtime configuration, local-dev
storage documentation, and app-context wiring that later file tasks use.

## Implementation Notes

- Use AWS SDK v3 for S3-compatible storage.
- Production must require bucket, endpoint/region as needed, and credentials.
- Local development should document S3Proxy setup and CORS before file flows
  are considered usable.
- Read new env vars only in `apps/api/src/app/config.ts`.
- Expose storage through `appContext.storage`; do not add a broad
  `appContext.config`.
- `createPresignedPutUrl` must not require a browser-set `Content-Length`
  header. Completion validates size through storage metadata.

## Likely Files Touched

- `apps/api/package.json`
- `apps/api/src/app/config.ts`
- `apps/api/src/app/app-context.ts`
- `apps/api/src/core/storage/storage.types.ts`
- `apps/api/src/core/storage/storage-key.ts`
- `apps/api/src/core/storage/s3.provider.ts`
- `apps/api/src/core/storage/storage.provider.ts`
- `apps/api/src/core/storage/storage-key.test.ts`
- `apps/api/.env.example`
- `README.md` or `docs/dev/files.md` for S3Proxy/CORS setup

## Acceptance Criteria

- `StorageProvider` has object-argument methods:
  - `createPresignedPutUrl({ key, contentType, expiresIn, metadata })`
  - `createPresignedGetUrl({ key, expiresIn })`
  - `headObject({ key })`
  - `getObjectStream({ key, range? })`
  - `deleteObject({ key })`
- `createAppContext` returns `{ db, repos, storage }`.
- `AppContextOverrides` accepts `{ db?, repos?, storage? }` for tests.
- Production config validation fails when required storage env is missing.
- No module resolver imports storage directly; resolvers receive it through
  GraphQL context in task 04.
- Storage key generation uses server-trusted ids only and never includes file
  names or extensions.
- Logs never include signed URLs, bucket names, storage keys, or credentials.

## Test Requirements

- Unit-test storage key shape for workspace logo, event image, and user avatar.
- Unit-test nonce uniqueness.
- Unit-test invalid/missing trusted ids.
- Do not add network tests against R2/S3/S3Proxy in this task.

## Dependencies

- Depends on task 00.
