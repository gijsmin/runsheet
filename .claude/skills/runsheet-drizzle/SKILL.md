---
name: runsheet-drizzle
description: Conventions for Runsheet Drizzle schema, enums, and repositories under packages/database. Use when editing database schema, enums, or repository factories.
paths: packages/database/src/**
---

Editing the database layer — full rules in `docs/dev/operating-manual.md` §7 and `docs/dev/api-architecture.md`:

- Tables live in `packages/database/src/schema/`, re-exported from `schema/index.ts`. Persisted finite unions live in `packages/database/src/enums/`, imported elsewhere as `@runsheet/database`.
- Repositories are arrow-function factories `createXRepository(db) => ({ ... })` in `packages/database/src/repositories/<entity>.repo.ts`, aggregated in `repositories/index.ts`. Never import a global db or call `getDb()` inside a repo.
- Repositories encode query semantics (active-row/delete filters, ordering, index alignment) but not permissions, token hashing, slug/email normalization, or resolver orchestration.
- Export batch helpers (`findByIds`, `listByX`) to back DataLoaders; add a one-line JSDoc to each factory method.
- Migrations are produced with `pnpm db:generate` and never hand-edited; they belong to an approved spec.
