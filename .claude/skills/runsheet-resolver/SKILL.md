---
name: runsheet-resolver
description: Conventions for adding or changing an Runsheet GraphQL resolver, mutation, or query under apps/api/src/modules. Use when editing API module resolvers.
paths: apps/api/src/modules/**
---

Adding/changing a GraphQL resolver — full rules in `docs/dev/operating-manual.md` §4–§5 and `docs/dev/api-architecture.md`:

- One resolver per file under `src/modules/<domain>/{queries,mutations}/<name>.ts`; compose in `<domain>/resolvers.ts` with `satisfies Pick<...>`. Keep the resolver export near the top.
- Data access via `ctx.repos.<domain>.<method>(args)`; atomic writes via `ctx.db.transaction(async ({ repos }) => ...)`. Never call `getDb()` in app code.
- Enforce backend authorization on every state-changing resolver and every workspace-scoped read (guards in `core/graphql/guards.ts`); fail closed; filter by `workspace_id`.
- Prevent N+1 with a DataLoader under `core/graphql/loaders/` backed by a repository batch helper.
- State changes write activity via `recordActivity(repos, ...)` in the same transaction; metadata respects the denylist.
- Persisted enums import from `@runsheet/database`; GraphQL enum values from `@generated/resolvers`. After SDL changes run `pnpm codegen`; never hand-edit generated files.
