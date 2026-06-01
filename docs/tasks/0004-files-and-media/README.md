# Files and Media Task Plan

Spec: [docs/specs/0004-files-and-media.md](../../specs/0004-files-and-media.md) — Status: shipped.

> Audit (2026-05-21): all 8 tasks landed in `main`; status column below
> retains the historical "done" markers.

This task directory implements the shared files/media foundation from spec 0004. It covers S3-compatible object storage, direct browser-to-storage uploads, validation and linking, short-lived signed reads, dashboard upload plumbing, tests, and local S3Proxy/R2 documentation.

## Task List

| Task | File | Summary | Dependencies | Status |
| --- | --- | --- | --- | --- |
| 00 | [00-spec-and-domain-alignment.md](00-spec-and-domain-alignment.md) | Align spec/domain/task wording before code changes | None | done |
| 01 | [01-storage-and-config.md](01-storage-and-config.md) | Add storage config, provider, key generation, S3Proxy docs | 00 | done |
| 02 | [02-database-repository-and-migration.md](02-database-repository-and-migration.md) | Add files schema, linking FKs, repository, migration | 00, 01 | done |
| 03 | [03-graphql-schema-and-module-scaffold.md](03-graphql-schema-and-module-scaffold.md) | Add SDL, codegen, and files module scaffold | 00, 02 | done |
| 04 | [04-upload-flow.md](04-upload-flow.md) | Implement create/complete upload flow and validation | 00, 01, 02, 03 | done |
| 05 | [05-linking-query-and-delete-flow.md](05-linking-query-and-delete-flow.md) | Implement file query, parent fields, link/unlink, delete | 00, 01, 02, 03, 04 | done |
| 06 | [06-dashboard-upload-integration.md](06-dashboard-upload-integration.md) | Add dashboard documents, upload hook, workspace logo wiring | 03, 04, 05 | done |
| 07 | [07-tests-docs-and-hardening.md](07-tests-docs-and-hardening.md) | Add final security/concurrency tests and operational docs | 04, 05, 06 | done |

## Dependency Graph

```text
00 spec-and-domain-alignment
  └─ 01 storage-and-config
      └─ 02 database-repository-and-migration
          └─ 03 graphql-schema-and-module-scaffold
              └─ 04 upload-flow
                  └─ 05 linking-query-and-delete-flow
                      ├─ 06 dashboard-upload-integration
                      └─ 07 tests-docs-and-hardening
```

## Implementation Sequence

1. Complete 00 before code changes.
2. Complete 01 before database, upload, or dashboard behavior that needs storage.
3. Complete 02 before SDL/resolvers depend on persisted files.
4. Complete 03 and run `pnpm codegen` before implementing resolver behavior.
5. Complete 04 before linking/query/delete.
6. Complete 05 before dashboard integration and final hardening.
7. Complete 06 after the GraphQL file flow exists.
8. Complete 07 last.

## Scope Guard

- No GraphQL Upload scalar, backend-mediated multipart upload, local filesystem provider, public CDN/base URL, image variants, file library, file-specific permissions, restore mutation, hard-delete product action, template media, downloadable item files, order attachments, report exports, portal uploads, or virus scanning.
- Backend authorization and workspace isolation are mandatory. Frontend permission checks are convenience only.
- Generated artifacts are regenerated through the repo commands and never edited by hand.
