---
name: runsheet-db-migration
description: Generate and check a Drizzle migration after a schema change. Use when you changed packages/database/src/schema and need a migration, or when db:check fails.
disable-model-invocation: true
allowed-tools: Bash(pnpm db:generate) Bash(pnpm db:check)
---

Create and validate a Drizzle migration.

1. Confirm the schema change lives in `packages/database/src/schema` and the migration is approved by the spec/task — migrations are never added ad hoc.
2. Run `pnpm db:generate` to produce the SQL migration and meta snapshot under `packages/database/migrations`.
3. Run `pnpm db:check` to validate migration history.

Never hand-edit files under `packages/database/migrations` — regenerate them. Applying migrations (`pnpm db:migrate` / `pnpm db:push`) is a separate, prompted step.
