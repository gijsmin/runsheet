# API architecture: AppContext, repositories, and transactions

This document is the source of truth for how the API talks to the database. Read this before adding a new repository, helper, or transactional flow.

## Goals

- Resolvers and helpers reach the DB through a typed `ctx.repos.<domain>.<method>(...)` surface.
- Transactional flows scope a fresh repository bundle to the transaction so a single typo can't accidentally commit through the root client.
- The connection pool stays lazy: `createAppContext()` never opens a TCP connection by itself; the first real query does.

## AppContext

```ts
export type AppContext = {
  db: DbProvider;
  readonly repos: Repositories;
};
```

- Lives in `apps/api/src/app/app-context.ts`.
- `createAppContext({ db?, repos? })` accepts test-only overrides; production code calls it with no arguments.
- `appContext.repos` is a lazy getter forwarding to `db.getRepos()`. Don't worry about ordering: the getter is idempotent and the underlying repos memoize.

## DbProvider

```ts
export type DbProvider = {
  getDb: () => Db;
  getRepos: () => Repositories;
  transaction: <T>(fn: (ctx: TransactionContext) => Promise<T>) => Promise<T>;
  closeDb: () => Promise<void>;
  isConfigured: boolean;
};

export type TransactionRunner = Pick<DbProvider, "transaction">;
```

- `getDb()` returns the root Drizzle client. **Reserved for migrations, the readiness probe, seed scripts, and the test harness.** Application code (resolvers, route plugins, helpers, loaders) does not call it.
- `getRepos()` returns the root repository bundle. **Reserved for `createAppContext()` and tests.** Application code reads `ctx.repos` instead.
- `transaction(fn)` runs `fn` inside a Drizzle transaction. The callback receives a `TransactionContext` with a fresh transaction-scoped `repos`.
- `closeDb()` is called exactly once at shutdown.
- `isConfigured` is `true` whenever `DATABASE_URL` is set.

### Why `getRepos()` is lazy

`createDbProvider` wraps its underlying db client in a Proxy before passing it to the repository factories. The factories close over the Proxy. Constructing the repo bundle therefore touches no live connection. Only when a repository method actually performs a query (e.g. `db.select(...)` inside the factory body) does the Proxy resolve to the real client, opening the pool on first use.

This means it's safe for `AppContext.repos`, `GraphQLContext.repos`, and `Object.assign`-style context extension to evaluate `repos` eagerly without forcing a connection.

## GraphQLContext (request-scoped)

```ts
export interface GraphQLContext {
  requestId: string;
  db: TransactionRunner;
  repos: Repositories;
  loaders: DataLoaders;
  user: AuthUser | null;
  session: AuthSessionContext | null;
  request: FastifyRequest;
  reply: FastifyReply;
}
```

- `ctx.db` is narrowed to `Pick<DbProvider, "transaction">` — resolvers can call only `ctx.db.transaction(...)`. They cannot reach `getDb()`, `getRepos()`, or `closeDb()` through it.
- `ctx.repos` is the root-scoped bundle. Use it for everything that doesn't need atomic multi-write semantics.
- `ctx.loaders` carries DataLoader instances per request. Each loader's batch function calls `deps.repos.<x>.<batchMethod>(...)`.

## Repositories

```ts
export type EventsRepository = ReturnType<typeof createEventsRepository>;

export const createEventsRepository = (db: DbClient) => ({
  findById: (id: string): Promise<Event | null> =>
    db
      .select()
      .from(events)
      .where(eq(events.id, id))
      .limit(1)
      .then(([row]) => row ?? null),

  create: (input: CreateEventInput): Promise<Event> =>
    db
      .insert(events)
      .values(input)
      .returning()
      .then(([row]) => {
        if (!row) throw new Error("events.create: insert returned no rows");
        return row;
      }),
});
```

### Style rules

- **Factory only.** Each repo file exports `create<X>Repository(db: DbClient) => ({ ... })` and `type <X>Repository = ReturnType<typeof create<X>Repository>`.
- **No globals.** A repository file never imports `@/db/provider`, never calls `getDb()`, and never imports schema modules' runtime values from outside `../schema`.
- **Inline-promise for single-row writes.** `.returning().then(([row]) => { ... })`. The missing-row throw stays inline so reruns with a deleted row surface the same error message that the previous free-function version raised.
- **Inline-promise for single-row reads.** `.then(([row]) => row ?? null)` when the return type is nullable.
- **Query-direct for multi-row reads.** Return the Drizzle query directly without `await`.
- **`async`/`await` only for branching.** A method that builds a filter array, branches on inputs, or chains two dependent queries can use `async`/`await`; otherwise prefer the inline-promise form.
- **Data access only.** Repositories don't normalize email, hash passwords, allocate slugs, or write activity rows. That logic stays in resolvers, helpers, and the activity recorder.

### Aggregator: `db/repositories/index.ts`

```ts
export type Repositories = {
  activityLog: ActivityLogRepository;
  authIdentities: AuthIdentitiesRepository;
  authSessions: AuthSessionsRepository;
  eventDates: EventDatesRepository;
  eventMemberships: EventMembershipsRepository;
  events: EventsRepository;
  roles: RolesRepository;
  users: UsersRepository;
  workspaceInvitations: WorkspaceInvitationsRepository;
  workspaceMemberships: WorkspaceMembershipsRepository;
  workspaces: WorkspacesRepository;
};

export const createRepositories = (db: DbClient): Repositories => ({ /* ... */ });
```

Application code never imports a repository file directly. The aggregator is the only public surface. (`import type` of repo input types from individual files is acceptable when the type isn't re-exported elsewhere.)

## Normal access (no transaction)

```ts
const event = await ctx.repos.events.findById(eventId);
if (!event) throw new ApiError("NOT_FOUND", "Event not found");
```

Route plugins do the same through `appContext.repos`:

```ts
const session = await appContext.repos.authSessions.findActiveByRefreshHash(hash);
```

## Transactional access

```ts
const updated = await ctx.db.transaction(async ({ repos }) => {
  const next = await repos.events.updateFields(eventId, patch);
  await recordActivity(repos, {
    workspaceId: event.workspaceId,
    actorUserId: ctx.user.id,
    actorType: "user",
    type: "event.updated",
    targetType: "event",
    targetId: eventId,
    metadata: change,
  });
  return next;
});
```

### Pitfall — outer `ctx.repos` inside a transaction

The transaction callback receives a fresh `repos` bundle bound to the transaction handle. **Always use the destructured `repos`** for every write and helper call inside the callback. Reaching for outer `ctx.repos` writes through the root client and commits independently of the surrounding transaction.

```ts
// ❌ DON'T — outer ctx.repos writes outside the transaction
await ctx.db.transaction(async ({ repos }) => {
  await ctx.repos.events.update(eventId, patch);   // <-- WRONG
  await recordActivity(repos, {...});
});

// ✅ DO — every write uses the transaction's repos
await ctx.db.transaction(async ({ repos }) => {
  await repos.events.update(eventId, patch);
  await recordActivity(repos, {...});
});
```

This is enforced by convention and code review, not by static analysis (Biome doesn't expose a custom-rule plugin system).

### Escape hatch — raw db inside a transaction

The transaction callback can destructure `db` for one-off SQL that no repository covers:

```ts
await ctx.db.transaction(async ({ repos, db }) => {
  await repos.events.update(eventId, patch);
  await db.execute(sql`/* one-off advisory lock or DDL */`);
});
```

If you find yourself reaching for `db` frequently, add a repository method instead.

## Activity writes

`recordActivity` takes `repos: Repositories`. Always call it from inside a transaction callback so the activity row commits with the surrounding state change:

```ts
import { recordActivity } from "@/core/activity/record";

await ctx.db.transaction(async ({ repos }) => {
  await repos.events.update(eventId, patch);
  await recordActivity(repos, { /* … */ });
});
```

Domain wrappers in `modules/<domain>/activity.ts` (and similar) also take `repos`. They forward to `recordActivity` with canonical type strings and metadata.

## DataLoaders

```ts
export const createEventByIdLoader = ({ repos }: CreateDataLoadersDeps) =>
  new DataLoader<string, Event | null>(async (ids) => {
    const rows = await repos.events.findByIds({ ids: [...ids] });
    const byId = mapById(rows);
    return [...ids].map((id) => byId.get(id) ?? null);
  });
```

- `CreateDataLoadersDeps = { repos: Repositories }`. Loaders never call `getDb()`.
- Loaders run outside transactions and use the root-scoped `appContext.repos`. The provider's Proxy-wrapped client ensures construction is cheap.

## Seeders

`apps/api/seed.ts` builds a `DbProvider` and runs both seed phases inside one transaction:

```ts
await provider.transaction(async ({ db, repos }) => {
  await seedSystemData(db);   // raw db
  await seedAppData(repos);   // factory access
});
```

Why the split:

- **`seedSystemData(db: DbClient)`** stays on the raw client because the system-role upsert (`isSystem = true`) is intentionally not exposed via `rolesRepo`. Adding a `repos.roles.upsertSystem(...)` method just to unify the seeder pattern is a feature change; it's not in this refactor.
- **`seedAppData(repos: Repositories)`** uses the factory throughout, including all `apps/api/src/modules/seed-data/app/<step>.ts` files.

## Tests

Product tests are co-located beside the source owner under `apps/api/src/**`.
Shared support stays under `apps/api/test/`:

- `repository-db.ts` — `RepositoryTestContext = { db: Db; repos: Repositories }`. `describeRepository` / `describeSeededRepository` build both lazily in `beforeAll`; test bodies use `ctx.repos.<x>.<method>(args)`.
- `app.ts` — `describeWithTestApp` wraps app-backed integration suites, and `withTestApp()` returns `{ app, getDb, repos, closeDb, close }`. Integration tests can assert via `testApp.getDb()` (raw SQL) or `testApp.repos.<x>.<method>(args)`.
- `graphql.ts`, `workspaces.ts`, `events.ts`, and similar helpers — shared request and fixture helpers used by co-located tests through the `@test/*` alias.
- `setup.ts` and `factories.ts` — global setup and shared test factories.

Fast API tests use `*.test.ts` and run with `pnpm --filter @runsheet/api test`.
DB-backed, app-backed, GraphQL transport, transaction, concurrency, or persisted-state tests use `*.integration.test.ts` and run with `pnpm --filter @runsheet/api test:integration`.
Do not add new `*.db.test.ts` files.

DB integration tests opt in via `TEST_DATABASE_URL`. Prefer the shared helpers so skip/setup behavior is centralized instead of repeating `it.skipIf(!getTestDatabaseUrl())`, `runTestMigrations(...)`, and manual lifecycle blocks.

Unit-level structural mocking goes through `AppContextOverrides`:

```ts
const appContext = createAppContext({ repos: customMockedRepos });
```

The codebase has no `vi.mock(...)` usage today; all substitution is structural via these hooks.

Pure business logic should be extracted from repositories, resolvers, and mutations into focused helpers when possible. Test those helpers with direct input/output assertions. Keep integration tests for behavior that depends on the database, app wiring, authorization boundaries, joins, grouping, pagination/cursors, transactions, uniqueness constraints, concurrency, raw SQL, or final persisted state.

Repository tests should prove non-trivial query behavior. Do not keep tests that only mock Drizzle chains, assert calls such as `db.select`, `db.update`, or `db.insert`, or restate schema defaults.

A focused integration test should verify that `provider.transaction(...)` rolls back on throw and commits on success.

## Sanctioned raw-`db` exceptions

Three places in the codebase still use `getDb()` directly:

1. **`apps/api/src/core/http/readiness.routes.ts`** — `appContext.db.getDb().execute(sql\`select 1\`)` (liveness probe).
2. **`apps/api/src/modules/seed-data/system/roles.ts`** — system-role upsert (`isSystem = true`) not exposed via `rolesRepo`.
3. **`apps/api/test/helpers/repository-db.ts`** and **`withTestApp().getDb()`** — test harness reads raw `Db` for assertions and seeded setup.

Don't add a fourth without updating this list.

## Adding a new repository

1. Create `packages/database/src/repositories/<x>.repo.ts`:
   ```ts
   export type <X>Repository = ReturnType<typeof create<X>Repository>;
   export const create<X>Repository = (db: DbClient) => ({ /* methods */ });
   ```
2. Apply the style rules in §Repositories.
3. Register in `packages/database/src/repositories/index.ts`:
   ```ts
   <name>: create<X>Repository(db),
   ```
   Add the type to `Repositories`.
4. If the repo could cause an N+1, add a DataLoader under `apps/api/src/core/graphql/loaders/<concern>.ts` that batches via the new repo's `findByIds` / list method.
5. Add focused tests beside the repository owner: pure helper coverage in `packages/database/src/repositories/<x>.repo.test.ts`, or DB-backed query coverage in `packages/database/src/repositories/<x>.repo.integration.test.ts` using `describeSeededRepository` and `ctx.repos.<name>`.
6. If the new repo introduces a domain concept that changes repository conventions, update `docs/dev/operating-manual.md`.
