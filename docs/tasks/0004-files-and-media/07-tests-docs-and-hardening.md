# 07. Tests, docs, and hardening

## Goal

Add cross-cutting security/concurrency tests and final production-readiness
documentation after the upload, linking, delete, and dashboard foundations are
implemented.

## Implementation Notes

- Domain/spec alignment that blocks implementation belongs in task 00. This
  task handles final verification and operational docs after code exists.
- Tests should defend security boundaries, state-machine invariants, or
  concurrency behavior.
- Do not add tests that only restate constants, generated schema snapshots, or
  basic ORM behavior.

## Likely Files Touched

- `apps/api/src/modules/files/schema.test.ts`
- `apps/api/src/modules/files/activity-safety.integration.test.ts`
- `apps/api/src/modules/files/race.integration.test.ts`
- `apps/api/src/modules/files/cross-scope.integration.test.ts`
- `apps/api/test/helpers/log-capture.ts` only if a helper already exists
- `docs/dev/files.md` or `README.md`
- `docs/domains/files.md`
- `docs/domains/activity.md`

## Acceptance Criteria

- Schema safety test proves `File` exposes no storage internals or ownership
  internals.
- Activity safety test proves metadata/summary/actor labels contain no storage
  keys, buckets, signed URLs, access keys, cookies, authorization headers, or
  secrets.
- Concurrent `completeFileUpload` writes at most one `file.uploaded` activity
  row and returns an idempotent uploaded file to the losing caller.
- Concurrent workspace-logo replacement activity matches the committed FK
  change.
- Cross-workspace and cross-event linking attempts are rejected.
- Log-safety test exists only if the repo already has a log-capture helper.
- Local S3Proxy/R2 CORS docs exist and omit `Content-Length` from allowed
  request headers.
- Production-readiness docs call out cleanup jobs, signed URL TTLs, rate
  limiting/abuse controls, and virus-scanning deferral.

## Test Requirements

- API integration tests should use existing DB/app helpers and the in-memory
  storage helper.
- Run relevant API tests.
- Run `pnpm codegen` if schema or GraphQL documents changed.
- Run `pnpm typecheck`.

## Dependencies

- Depends on tasks 04 and 05 for API behavior.
- Depends on task 06 if dashboard GraphQL documents changed.
