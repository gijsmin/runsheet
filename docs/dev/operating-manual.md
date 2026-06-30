# Engineering Operating Manual

Operating manual for working in this repo. Rules are imperative; follow them unless the repo proves otherwise.

This is the engineering reference for code structure, runtime conventions, commands, database rules, API architecture, dashboard conventions, security rules, logging, tests, and review checklists. It is shared by Codex through root `AGENTS.md` and Claude Code through root `CLAUDE.md`.

## 1. Non-negotiables

- Use `pnpm 11` only. Do not use npm or yarn.
- Use Biome only. Do not add ESLint or Prettier.
- Turbo orchestrates workspace tasks. Node runtime `>=24`.
- Generated files are committed, Biome-ignored, and never edited by hand. They live outside `src/` except for TanStack Router's required `apps/dashboard/src/routeTree.gen.ts`, `apps/web/src/routeTree.gen.ts`, and `apps/external/src/routeTree.gen.ts`. Run `pnpm codegen` after API schema, dashboard GraphQL operation, or dashboard route-file changes (it also regenerates the web and external route trees); run `pnpm --filter @runsheet/web routes:generate` or `pnpm --filter @runsheet/external routes:generate` after web/external route-file changes. Run `pnpm codegen:check` before finishing generated API/dashboard work.
- Production source code reads `process.env` only in process-local config entrypoints: `apps/api/src/app/config/` and `apps/worker/src/config/` (each composed from per-domain slices via `@runsheet/config`), plus `packages/database/drizzle.config.ts` for Drizzle CLI tooling. `@runsheet/config` provides env-file loading, `WORKER_`-prefix resolution, parsing/validation, shared field schemas, and validators, but never reads `process.env` itself — the entrypoint passes it in (same rule as `@runsheet/observability`). A single repo-root `.env` is loaded in development; the worker reads `WORKER_<KEY>` in preference to the shared `<KEY>`. Tests and test helpers may set or read env as part of isolated setup.
- Never log: GraphQL variables, tokens, cookies, password hashes, refresh-token hashes, raw passwords.
- No service / facade / use-case / manager / DI layer. Resolver and route files own their handlers inline. Shared logic lives in concern folders (`modules/<domain>/<concern>/`) or cross-cutting helpers (`modules/<domain>/helpers/`).
- Do not add module-level `model.ts` files, default exports, broad `utils.ts` / `helpers.ts` dumping grounds, `any`, Result/Effect-style control-flow libraries, branded ID frameworks, ORM swaps, or API-stack migrations unless a spec explicitly approves them.

## 2. Commands

- `pnpm install`
- `pnpm dev` — all apps (turbo)
- `pnpm dev:api`
- `pnpm dev:dashboard`
- `pnpm --filter @runsheet/worker dev`
- `pnpm storybook` — dashboard Storybook with restart-on-exit keepalive
- `pnpm codegen` — runs API + dashboard codegen in order
- `pnpm codegen:check` — regenerates committed generated artifacts and fails on drift
- `pnpm typecheck` — runs `gql.tada check` then `tsc --noEmit`. Note: under Node 24 the `gql.tada` CLI (`check:gql` / `generate-output`) crashes on cleanup (`TypeError: t.unref is not a function`) **after** it has validated with no GraphQL errors and regenerated `graphql-env.d.ts`; the documented workaround is to run `tsc` directly (and `codegen:check` for drift), which validates the gql.tada operations at the TS layer.
- `pnpm build`
- `pnpm test` / `pnpm test:unit` — unit and non-DB workspace tests
- `pnpm test:integration` — DB-backed API integration tests; requires `TEST_DATABASE_URL`
- `pnpm test:all` — unit plus integration tests
- `pnpm db:generate` — drizzle-kit generate (`@runsheet/database`)
- `pnpm db:check` — drizzle-kit migration history consistency check (`@runsheet/database`)
- `pnpm db:migrate` — drizzle-kit migrate (`@runsheet/database`)
- `pnpm db:reset` — destructive local fresh start: drops and recreates schema `public`, then `db:push` and `db:seed`. Prompts for confirmation first (skip with `--force`/`-y` or a non-TTY stdin). Intended for local dev only.
- `pnpm lint` / `pnpm lint:fix` / `pnpm lint:fix:unsafe`
- `pnpm format:fix` — Biome write
- `pnpm check` / `pnpm check:write` — Biome check (root)
- `pnpm clean` — remove ignored build outputs (`dist/`, `coverage/`, `.tsbuildinfo`) without deleting committed generated artifacts
- `pnpm --filter @runsheet/database db:studio` — Drizzle Studio

## 3. Monorepo overview

- Apps: `@runsheet/api` (Fastify + GraphQL Yoga producer), `@runsheet/dashboard` (Vite + React + urql + gql.tada), `@runsheet/web` (TanStack Start static marketing site), `@runsheet/external` (Vite + React + TanStack Router + TanStack Query; non-credentialed public runtime for attendee personal links — briefing first), `@runsheet/worker` (Valkey stream consumer for email/billing outbox rows plus scheduled over-limit reconciliation; low-frequency email/billing outbox reconciliation backstops run alongside the stream consumer. The domain-event relay code was removed in WP-21; the dormant `domain_events` table remains until an owner-authored DROP migration).
- Packages: `@runsheet/config`, `@runsheet/database`, `@runsheet/pubsub`, `@runsheet/events`, `@runsheet/email`, `@runsheet/billing`, `@runsheet/builder`, `@runsheet/ui`, `@runsheet/i18n`, `@runsheet/i18n2`, `@runsheet/validation`, `@runsheet/observability`, `@runsheet/tsconfig`.
- Translation packages are split by surface: `@runsheet/i18n` is the English-only product-app/API-adjacent/email translator, while `@runsheet/i18n2` is the Paraglide localization package for `apps/web`. Do not migrate, rename, or add dashboard/email locales without a dedicated spec; see `docs/adr/0001-i18n-package-direction.md`.
- Cross-package code goes through `@runsheet/<pkg>` workspace imports. Internal packages export from `src/index.ts`; never deep-import package internals.

## 4. API architecture

```
apps/api/
  run.ts                    # service entrypoint: initObservability() then dynamic-import src/server
  src/
    server.ts               # owns lifecycle (createAppContext, buildApp, listen, signal handlers)
    app/                    # bootstrap (config, app-context, build-app, shutdown)
    core/                   # shared infrastructure (no domain logic)
      errors/               # ApiError, masking
      graphql/              # context, guards, loaders, route, scalars, server, plugins
      http/                 # health, readiness, routes.ts (HTTP aggregator)
    lib/                    # process-level singletons (e.g. the @runsheet/pubsub publisher)
    modules/                # domain/application behavior
      resolvers.ts          # the only GraphQL composition point
      <domain>/
        module.ts               # narrow boundary; exports resolver slice + routes plugin
        resolvers.ts            # composes the module's resolver slice
        routes.ts               # composes per-endpoint route plugins when REST is needed
        mapper.ts               # only when the module has one primary entity
        helpers/                # cross-cutting helpers shared by multiple concerns
        <concern>/              # sub-entity concern folder when the module has multiple concerns
          mapper.ts
          fields.ts
          guards.ts
          patches.ts
          permissions.ts
          names.ts
        mutations/<name>.ts     # one full GraphQL handler per file
        queries/<name>.ts
        routes/<endpoint>.ts    # one Fastify plugin per REST endpoint
```

Folder roles:
- `app/` is bootstrap and lifecycle only. No domain logic, no repositories, no resolvers, no test hooks.
- `core/` is leaf infrastructure with no domain logic. Composition exceptions: `core/http/routes.ts` registers module routes; `core/graphql/server.ts` imports `modules/resolvers.ts`; `core/graphql/context.ts` may import `modules/auth/*` to load per-request auth.
- The database layer lives in `packages/database` and never imports apps or app modules.
- `modules/` may import `core/*` and `@runsheet/database`. Cross-module imports are allowed only for real domain dependencies.

Module boundaries:
- `module.ts` exports only the resolver slice and routes plugin. Internals are not re-exported. Do not add an `index.ts` next to it.
- `src/modules/resolvers.ts` is the only resolver composition point.
- `src/core/http/routes.ts` is the only HTTP route aggregator.

Module-file naming is folder-scoped. Inside a domain folder, use `module.ts`, `resolvers.ts`, `routes.ts`, `mapper.ts`, `types.ts`, and `constants.ts`; do not prefix these with the domain name. The parent folder already supplies the domain context.

When a module has multiple sub-entities or concerns, do not create dotted files such as `role.mapper.ts`, `member.fields.ts`, or `workspace-member.mapper.ts`. Create concern folders instead, such as `roles/mapper.ts`, `members/fields.ts`, or `workspace/patches.ts`.

Keep `helpers/` for cross-cutting helpers used by more than one concern inside the module. Entity-specific logic belongs in its concern folder.

Lifecycle:
- `apps/api/run.ts` and `apps/worker/run.ts` call `initObservability(...)` before importing their server entrypoints.
- `src/server.ts` calls `createAppContext()`, builds the app, installs signal handlers, listens, and handles startup errors. It is the only file that bootstraps the process.
- `buildApp(appContext)` is composition only — single parameter, no env reads, no DB instantiation, no test hooks.
- `createAppContext`'s `overrides` param (`{ db?, repos? }`) is for tests only. Production code never passes it. Logger is never threaded through context — use the imported `logger`.
- `AppContext` (`{ db, repos, storage, billingStripe, boss }`) is process-level. `GraphQLContext` is request-level. Do not introduce additional `*Context` types. No DI framework / service locator.

Activity writes:
- All activity rows go through `core/activity/record.ts` (`recordActivity(repos, input)`). Resolvers must not call `repos.activityLog.insert` directly; instead call `recordActivity`, or a narrow domain wrapper such as `modules/<domain>/activity.ts` that calls it. Pass the transaction's `repos` (from `ctx.db.transaction(async ({ repos }) => ...)`) so the activity row commits with the state change.
- Activity is cross-domain infrastructure, so the canonical writer lives in `core/activity/`. This is an explicit exception to the "local before shared" rule: every module needs the same denylist enforcement, so it cannot live inside a single domain. Domain-specific convenience wrappers (e.g. `modules/workspaces/activity.ts`, `modules/events/helpers/activity.ts`) remain in the module that owns the activity semantics.
- Canonical activity type strings and metadata shapes live in `docs/domains/activity.md` and `docs/specs/0001-core-foundation.md` §Activity Log. Field-change deltas use `{ field: { from, to } }` directly at the metadata top level — no `{ changes: ... }` wrapper.

Forbidden folders: `platform/`, `flows/`, `use-cases/`.

## 5. API GraphQL workflow

- Schema lives in `apps/api/schema/*.schema.graphql`. No handwritten file list — `graphql-codegen` (schema-ast) merges them.
- GraphQL SDL exposes product contract fields, not internal persistence details. Do not expose internal delete markers such as `deletedAt` unless the product explicitly needs them. Deleted rows are normally hidden by resolvers; admin/recovery behavior should use explicit query flags or mutations rather than leaking implementation columns by default.
- Keep `_empty: String` on `Mutation` and `Subscription` until a real field exists; remove it then.
- Generated artifacts: `@generated/resolvers`, `@generated/type-defs`, and `apps/api/generated/schema.graphql` (consumed by the dashboard).
- One resolver per file under `src/modules/<domain>/{queries,mutations}/<name>.ts`, exporting a single `<name>Resolver` typed against the generated `QueryResolvers["<name>"]` / `MutationResolvers["<name>"]`.
- Resolver files should keep the exported resolver near the top. Extract local helper functions below the resolver when parsing, authorization, filter building, or mapping logic makes the resolver hard to scan. Move helpers to `helpers/<specific-name>.ts` only when reused by multiple resolver files. Do not create service/facade/use-case/manager layers to achieve this.
- Per-resolver files own input parsing (`@runsheet/validation`), DB calls (via `ctx.repos.<domain>.<method>(...)`), helpers, errors, and response mapping. No service indirection.
- Slice composers live at `src/modules/<domain>/resolvers.ts` and use `satisfies Pick<MutationResolvers, ...>` / `satisfies Pick<QueryResolvers, ...>`. `src/modules/<domain>/module.ts` re-exports only the public slice and routes plugin. `src/modules/resolvers.ts` assembles `{ Query, Mutation, Subscription } satisfies Resolvers`.
- For large resolver slices, prefer local key-union aliases such as `type EventMutationKey = ...` and `satisfies Pick<MutationResolvers, EventMutationKey>` over long inline `Pick<...>` unions.
- Mappers are folder-scoped. Use `mapper.ts` for a module's primary entity; use concern folders for secondary entities, such as `roles/mapper.ts` or `members/mapper.ts`. Do not use dotted mapper filenames. Mappers are not re-exported from `module.ts`.
- Scalar resolvers live in `src/core/graphql/scalars.ts`.
- Resolvers read state from `ctx` (`repos`, `db`, `request`, `reply`, `user`, `session`, `loaders`, `requestId`). Use `ctx.repos.<x>.<method>(args)` for non-transactional reads/writes and `ctx.db.transaction(async ({ repos }) => ...)` for atomic multi-write flows. `ctx.db` is narrowed to `TransactionRunner` — resolvers cannot reach `getDb`/`closeDb` through it. For logging, import `logger` directly from `@runsheet/observability` — it resolves to a request-bound child inside the GraphQL ALS scope. Never import `appContext` from a resolver.
- Keep permission checks explicit at call sites. Prefer `requireWorkspacePermission(ctx, workspaceId, "permission.key")` with the literal permission key visible over opaque wrappers unless multiple files genuinely reuse the same higher-level domain predicate.
- Add a DataLoader whenever a resolver could cause N+1. Loaders are constructed per request inside `createGraphQLContext`; batch functions call `deps.repos.<x>.<batchMethod>(args)` — no `getDb()` calls.
- DataLoaders live under `src/core/graphql/loaders/`. Keep `loaders/index.ts` as the public composer, `loaders/types.ts` for the shared `DataLoaders` type, and split implementations into focused files such as `workspaces.ts`, `users.ts`, `roles.ts`, `memberships.ts`, and `events.ts`. Do not use dotted names such as `events.loaders.ts`.
- Loader batch functions should call repository batch helpers (`findByIds`, `listByWorkspaceMembershipIds`, etc.) where available instead of duplicating Drizzle queries. Add small repository batch helpers when a loader needs reusable data access.

New domain workflow:
1. Edit/add SDL in `apps/api/schema/<domain>.schema.graphql`.
2. `pnpm codegen`.
3. Add tables in `packages/database/src/schema/` and re-export from `packages/database/src/schema/index.ts`.
4. Add a repository factory in `packages/database/src/repositories/<entity>.repo.ts` (`create<X>Repository = (db: DbClient) => ({ ... })`) and register it in `packages/database/src/repositories/index.ts`.
5. Implement per-resolver files in `src/modules/<domain>/{queries,mutations}/<name>.ts`.
6. Compose the slice in `src/modules/<domain>/resolvers.ts`, re-export it from `src/modules/<domain>/module.ts`, and register it in `src/modules/resolvers.ts`.
7. Add mappers as `mapper.ts` or in concern folders such as `roles/mapper.ts` and `members/mapper.ts`.
8. Add input zod schemas to `@runsheet/validation` if needed; resolvers `.parse(input)` first.
9. Add a DataLoader under `src/core/graphql/loaders/<concern>.ts` if N+1 is possible.
10. Generate a migration with `pnpm db:generate` if `packages/database/src/schema/` changed.
11. Add co-located tests beside the source owner under `apps/api/src/`.
12. Wire `module.ts` to expose the slice + routes plugin to the composition layer.

## 6. API REST workflow

- Operational routes live in `src/core/http/{health.routes.ts, readiness.routes.ts}`.
- Domain endpoints: one Fastify plugin per endpoint at `src/modules/<domain>/routes/<endpoint>.ts`. Full handler inline.
- `routes.ts` is a thin module-level composer that registers the module's per-endpoint plugins. Do not name individual endpoint files `<domain>.<endpoint>.ts` or `<endpoint>.routes.ts`.
- `src/core/http/routes.ts` installs the Fastify error handler (`ApiError` → HTTP), then registers operational and module routes. New routes are added through their module — never directly in `build-app.ts` or `routes.ts`.
- Route plugins receive `{ appContext }` and use `appContext.repos.<x>.<method>(args)` for reads/writes and `appContext.db.transaction(async ({ repos }) => ...)` for atomic flows. Direct `appContext.db.getDb()` is reserved for the readiness probe.
- REST is reserved for `/health`, `/readiness`, `/auth/csrf`,
  `/auth/refresh`, `/auth/logout`, Google OAuth start/callback
  redirects, `GET /internal/email/health`, and public email unsubscribe
  confirmation/submit. Everything else is GraphQL. `POST /internal/email/tick`
  is removed; email delivery is owned by `apps/worker`.

Billing module:
- Billing is owned by `apps/api/src/modules/billing/` and
  [docs/specs/0020-billing-and-subscription-mvp.md](../specs/0020-billing-and-subscription-mvp.md).
- The Stripe SDK is server-side only. The dashboard never receives
  Stripe secret keys or publishable-key requirements in 0020, and MVP
  does not load Stripe.js or embed Stripe Elements.
- Stripe SDK calls go through the narrow billing client wrapper. The
  wrapper pins the API version selected with the installed SDK
  (`2026-04-22.dahlia` for `stripe@22.1.1`); upgrade the SDK and
  pinned API version together after checking Stripe's changelog.
- `/webhooks/stripe` is a sanctioned REST exception. It is registered
  through the billing module route composer and central HTTP route
  aggregator, reads the raw request body, verifies the Stripe signature,
  and is on the CSRF-exempt list owned by 0021.
- Billing lifecycle events write activity only through the canonical
  activity writer. Payment events and webhook-processing events are
  structured-log only and must not create activity rows.
- 0020 exposes usage and can display near-limit / over-limit UI. It
  must not hard-block resource mutations; 0022 owns enforcement.

## 7. Database rules

- Drizzle tables live in `packages/database/src/schema/`, re-exported from `packages/database/src/schema/index.ts`.
- Persisted finite DB value arrays and their TypeScript union types live under `packages/database/src/enums/`. Drizzle schema files import those values to define `pgEnum`/columns. Inferred row types (`Event`, `Role`, etc.) stay next to the table schema. Repositories, modules, and tests import persisted enum types from `@runsheet/database`; do not duplicate string unions locally.
- Drizzle migrations (SQL + `meta/` snapshots) live in `packages/database/migrations/`. Generated by `pnpm db:generate`; never hand-edited.
- Repositories are factories in `packages/database/src/repositories/<entity>.repo.ts`: `export const create<X>Repository = (db: DbClient) => ({ ... })` plus `export type <X>Repository = ReturnType<typeof create<X>Repository>`. Data-access only — no password hashing, cookies, email normalization, permission decisions, or request orchestration.
- Large repositories may split internal concern files under `packages/database/src/repositories/<entity>/<concern>.ts`, but the original `<entity>.repo.ts` stays as the compatibility factory/export boundary so `ctx.repos` call sites do not churn. Split by data-access concern (for example subscription, payment method, over-limit, batch lookups, cursor connection SQL), not by business workflow.
- The aggregator at `packages/database/src/repositories/index.ts` exposes `Repositories` and `createRepositories(db)`. Application code uses `ctx.repos.<x>.<method>(args)`; resolvers, helpers, and loaders never import an individual `*.repo.ts` for runtime use. `import type` of repo input types from a single file is acceptable when no shared alias exists.
- Repositories must not import the database provider. They must not call `getDb()`. They must not import a global db.
- Repository factory methods should follow the general exported-function JSDoc rule and describe the query/mutation behavior, including important filters or ordering.
- Style: arrow-function factory; inline-promise (`.then(([row]) => { if (!row) throw ...; return row; })`) for single-row `.returning()` writes; `.then(([row]) => row ?? null)` for nullable single-row reads; query-direct for multi-row reads; `async`/`await` only when branching is needed.
- Keep repository argument types close to the function. Prefer inline object parameter types for one-off arguments. Export a named args type only when it is reused outside the file or improves readability materially. Do not duplicate enum types in repo files; import them from `@runsheet/database`.
- Repositories expose reusable batch lookups for loaders when needed, such as `findByIds` or `listByWorkspaceMembershipIds`. Loaders should prefer factory methods over duplicating SQL.
- Repository factories remain data-access only. They may encode query semantics such as active-row filters, delete filters, ordering, and index-aligned comparisons, but not permission decisions, token hashing, slug generation, email normalization, or resolver orchestration.
- Repository write invariants such as `insert returned no rows` and `update returned no rows` use `throwRepoInvariant(repoName, method, detail)` from `core/errors/invariants.ts`; keep ordinary programmer errors local when they are not persistence invariants. Use `mapPostgresError(err) ?? err` for generic Postgres catch/rethrow paths after preserving any custom unique-violation messages.
- DB modules never read `process.env`.
- Provider instantiated via `createDbProvider(config)` inside `createAppContext`. Lazy: the underlying client is wrapped in a Proxy so `getRepos()` does not force the pool open — the pool opens on the first real query. Reach as `appContext.db.getDb` / `getRepos` / `transaction` / `closeDb` / `isConfigured`.
- `getDb()` is reserved for the readiness probe, the system seeder's role upsert, and the test harness. Application code (resolvers, helpers, route plugins, loaders) does not call it.
- Resolvers receive `ctx.db: TransactionRunner` (a `Pick<DbProvider, "transaction">`) and `ctx.repos: Repositories`. They cannot reach `getDb`/`closeDb` through `ctx.db`.
- Transaction callbacks: always destructure `({ repos })`. Never reach for outer `ctx.repos` inside a transaction — that writes through the root client and commits independently of the surrounding transaction. The activity recorder, domain wrappers, and helpers all take `repos`, so callers don't fall back to outer scope.
- Generate migrations with `pnpm db:generate`; apply with `pnpm db:migrate`. Drizzle Studio: `pnpm --filter @runsheet/database db:studio`.

Async foundations:
- `@runsheet/events` owns domain event kinds, Zod discriminated-union payload schemas, persisted event validation, and `publishDomainEvent(tx, event)`. Use it when follow-up work must be recorded atomically with a transaction.
- `@runsheet/pubsub` owns the provider-agnostic messaging layer: typed topic contracts, the message envelope, the publisher interface, the **Valkey** provider (Streams for durable work + Pub/Sub for realtime — the deployed transport), and an in-memory test provider.
- `apps/api` is a producer only — domain events, `@runsheet/pubsub` messages, and existing outbox rows. It does not start email, billing action outbox, or over-limit polling loops.
- `apps/worker` consumes `@runsheet/pubsub` **Valkey stream** deliveries for email/billing outbox rows and runs scheduled over-limit reconciliation. Domain-event relay code is retained as dormant migration scaffolding; it is not started while `publishDomainEvent` has no production callers. The worker must not import `apps/api`.
- `@runsheet/email` owns email rendering/provider code plus email worker runtime and outbox body helpers.
- `@runsheet/billing` owns Stripe client code, billing action constants, billing summary sync, billing outbox runtime, and over-limit read/recompute/reconciliation helpers.
- Domain event relay subscribers run inside the claim transaction and must be fast and local. Slow or external work should publish a `@runsheet/pubsub` message instead.
- `@runsheet/pubsub` publishing is non-transactional. Use `publishDomainEvent` for transactional fanout, or the outbox pattern for transactionally-consistent delivery; see [async-jobs-and-events.md](async-jobs-and-events.md).
- Over-limit reconciliation remains a setInterval-style worker loop.

## 8. Auth, sessions, and security

Surface
- Email/password and Google OAuth sign-in are implemented. Google OAuth uses server-owned state, nonce, PKCE, an encrypted HttpOnly state cookie, and backend ID-token validation.
- GraphQL: `register(input): SuccessResponse!` and `login(input): SuccessResponse!` mutations; `me: User!` query (throws `UNAUTHENTICATED` when no valid session is attached, so urql `authExchange` can drive refresh-on-401).
- REST: `POST /auth/refresh`, `POST /auth/logout`,
  `GET /auth/oauth/google/start`, `GET /auth/oauth/google/callback`,
  `GET /email/unsubscribe`, and `POST /email/unsubscribe`. Approved
  spec 0021 adds `GET /auth/csrf` as the dashboard bootstrap route.
  Refresh and logout never return tokens — cookies carry credentials,
  response bodies are `{ success: true }` (or 401 on refresh failure).
  OAuth routes are redirect-only public routes with state/nonce checks
  and rate limiting. Email unsubscribe `GET` renders a confirmation
  page; only `POST` changes preferences.
- Each action is implemented inline in its adapter (`mutations/{login,register}.ts`, `routes/{refresh,logout}.ts`). No `auth.service.ts`, no `use-cases/`. The per-request auth load is inline in `src/core/graphql/context.ts`.

Tokens & sessions
- Access token: JWT (HS256, jose), `audience: "access"`, short TTL from `ACCESS_TOKEN_TTL_SECONDS`. Transported as the HttpOnly `rs_access` cookie (`Path=/`, `sameSite=lax`, `secure` in production, unsigned — JWT signature authenticates). Cookie expiry is shrunk ~10s under the JWT exp so the browser stops sending tokens the API would reject as expired.
- Refresh token: opaque random 32-byte base64url. Never stored raw. Stored as `hmacSha256(TOKEN_SECRET, raw)` in `auth_sessions.refresh_token_hash` (unique index — reuse is structurally impossible). Transported as the signed HttpOnly `rs_refresh` cookie (`Path=/auth/refresh`, `sameSite=lax`, `secure` in production).
- Frontend never reads tokens (HttpOnly enforced). Cookies travel via `credentials: "include"`.
- GraphQL context reads `rs_access` from request cookies. No `Authorization: Bearer` handling remains.
- urql `authExchange` calls `POST /auth/refresh` on `extensions.code === "UNAUTHENTICATED"` and retries the operation; on refresh failure the API clears both cookies and the dashboard renders the unauthenticated state.
- Logout (`POST /auth/logout`) identifies the session via the access JWT's `sid` claim (signature-only verification, so a slightly-expired access token still revokes the session). Sessions remain the source of truth for revocation; auth loading rejects revoked or expired sessions.

Identity model
- `users` stores profile only (`id`, `email`, `firstName`, `lastName`, `avatar`, timestamps).
- `auth_identities` stores login identities. Password identity uses `provider="password"`, `providerAccountId=normalizedEmail`. Google OAuth uses `provider="google"`, `providerAccountId=<Google subject>`.
- Unique: `(provider, providerAccountId)` (global account uniqueness) and `(userId, provider)` (one identity per provider per user).
- Normalize email via `apps/api/src/modules/auth/helpers/email.ts` `normalizeEmail`. Never `.trim().toLowerCase()` ad hoc.
- Register's duplicate check goes through `authIdentitiesRepo.findByProviderAccount(...)`, not `users.email`. Login uses `authIdentitiesRepo.findPasswordIdentityByEmail`. All credential failures return the same `INVALID_CREDENTIALS`.
- Never expose `auth_identities` rows via GraphQL unless building explicit account-management features. Never expose `passwordHash`. Treat `providerAccountId` as sensitive.

Transport hardening
- Body limit (`BODY_LIMIT_BYTES`, default 1 MB). Helmet with `contentSecurityPolicy: false`.
- CORS: explicit allow-list with `credentials: true`. No wildcard origins.
- CSRF hardening is in transition. Current code still enforces origin
  validation on unsafe methods (`POST`, `PUT`, `PATCH`, `DELETE`) in
  `app/build-app.ts` against `env.dashboardOrigins`, with the existing
  unsubscribe and Stripe exceptions. Approved spec 0021 adds
  `GET /auth/csrf` bootstrap, the `rs_csrf` cookie /
  `X-CSRF-Token` header pair, exact unsafe-method exemptions for
  `/auth/refresh`, `/auth/logout`, and `/webhooks/stripe`, and
  `EXEMPT_PREFIX_PATHS` for future use (initially empty). OAuth GET
  routes are not added to unsafe-method exemptions, and there is no
  `/auth/oauth/` prefix exemption.
- `/auth/refresh` is CSRF-exempt for availability but still protected
  by the origin allow-list and the signed refresh cookie.
- `/auth/logout` is CSRF-exempt for availability but still origin-
  checked.
- `CSRF_MODE` is a code-level constant, not an env var. The first
  implementation PR keeps it at `"report-only"` and must preserve
  Stripe raw-body verification while warnings are monitored.
- Dashboard bootstrap must await `GET /auth/csrf` before anonymous
  `POST /graphql`.
- Future offline queue work must not persist CSRF/session credentials.
  Persist only intent, payload, idempotency key, and local metadata;
  attach current cookies and CSRF headers only at replay time.
- Yoga `maskGraphQLError`: `ApiError` exposes `extensions.code`; parse/validation `GraphQLError` passes through; everything else masks to `INTERNAL_SERVER_ERROR` and is logged server-side.
- GraphQL depth limit enabled. Introspection off in production. Operation logging records `operationName`, `operationType`, `durationMs`, `hasErrors` — never variables.
- Auth guards (`src/core/graphql/guards.ts`) fail closed; only call them from resolvers that genuinely require auth.

## 9. Dashboard rules

- gql.tada only — no operation codegen. Dashboard generated artifacts are `apps/dashboard/graphql-env.d.ts`, read in exactly one place by `apps/dashboard/src/lib/graphql.ts`, and TanStack Router's committed `apps/dashboard/src/routeTree.gen.ts`.
- Documents are handwritten under `src/graphql/{fragments,queries,mutations}/` using the `graphql` helper from `@/lib/graphql`.
- Queries that reference fragments from other files **must** pass them in the second argument array — gql.tada uses it to resolve `...FragmentName` spreads at the type level:

  ```ts
  export const ViewerQuery = graphql(
    `query Viewer { viewer { ...ViewerFields } }`,
    [ViewerFieldsFragment],
  );
  ```

- Hooks at `src/modules/<domain>/api/use-<thing>.ts` are the only place that import operation constants from `@/graphql/...`.
- Components import hooks only — never raw documents, never `@/lib/graphql`, never `gql.tada` directly.
- Dashboard TSX file order should be `imports -> optional local typings -> main component -> helper functions / private subcomponents`. Route files keep `export const Route = ...` ahead of the route component, then follow the same “main component before helpers” rule.
- Large dashboard pages/components split into a small container plus focused view/subcomponent files. The container owns data fetching, URL/search state, permissions, and mutation callbacks; sibling view files own headers, toolbars, tables, rows, and modal bodies. Put pure logic in `lib/*.ts` next to the module and unit-test it; do not add service/model layers for frontend state.
- TanStack Router layout routes with child routes must use a folder `route.tsx` next to those children, such as `routes/_app/$workspaceSlug/settings/route.tsx` with `settings/index.tsx`. Do not create both `settings.tsx` and a `settings/` folder for the same route segment.
- `RouteShellResolverContext` is the route-shell metadata resolver contract. Use it only for deriving shell title, document title, breadcrumbs, and actions from route matches; keep data fetching and product behavior in route loaders/modules.
- After API schema, dashboard GraphQL document, or dashboard route-file changes, run root `pnpm codegen` (regenerates API artifacts, `graphql-env.d.ts`, and dashboard `routeTree.gen.ts` in order). `pnpm typecheck` runs `gql.tada check` first.
- urql client uses `credentials: "include"`, sits behind `@urql/exchange-auth` which refreshes on `UNAUTHENTICATED` by calling `POST /auth/refresh`, and reads no tokens directly. `AppBootstrapQuery` (me + myWorkspaces) is the canonical source of client auth state; `useLogin`, `useRegister`, and `useLogout` each refetch it `network-only` so the cache reflects the post-mutation viewer. Allowed origins come from `DASHBOARD_ORIGIN` (comma-separated).
- Design system v2.5 lives in `@runsheet/ui` (tokens in `packages/ui/src/styles.css`, primitives in `packages/ui/src/components/ui/`). Two themes: light = operator-app v2.5, dark = Linear marketing. Before building views, read `packages/ui/CLAUDE.md` until that guidance is moved to an `AGENTS.md`, and read the canonical spec at `docs/designs/design-system.md`. Default to shadcn-named utilities (`bg-background`, `text-foreground`, `bg-primary`) so colors auto-switch between themes; reach for v2.5-only utilities (`text-text-1..4`, `bg-status-*`, `bg-sb-*`, `bg-brand-soft`) only when shadcn vocabulary doesn't cover the operator concept.

## 10. Imports and naming

- Use `@/*` for any import that crosses out of the importing file's first-level subfolder under `src/` (`app`, `core`, `modules`), and for any import from a `src/`-root file (e.g. `server.ts`, `main.tsx`) into a first-level subfolder. Use relative imports only for siblings within the same first-level subfolder, or siblings at `src/` root. Never use `../` to escape your own first-level subfolder.
- API aliases: `@/*` (→ `src/*`), `@generated/resolvers`, `@generated/type-defs`. Dashboard alias: `@/*` only. Do not introduce new aliases without discussion.
- Cross-package code via `@runsheet/<pkg>`. Do not deep-import package internals.
- Inside a package itself, do not self-import through its package name. For example, files under `packages/ui/src/**` import other UI files relatively instead of `@runsheet/ui/...`; external apps keep using `@runsheet/ui`.
- Packages must not import `apps/*` and must not use app-local `@/` aliases.
- Use `import type` for type-only imports.
- Folders: `app`, `core`, `modules`. Persisted schema and repositories live in `@runsheet/database`, not under `apps/api/src/db`. Module folders are plural for entity collections (`users`, future `events`, `attendees`) and singular for capabilities (`auth`, future `billing`).
- Prefer folder-scoped filenames. Inside a contextual folder, use `module.ts`, `resolvers.ts`, `routes.ts`, `mapper.ts`, `types.ts`, `constants.ts`, `fields.ts`, `guards.ts`, and `patches.ts`.
- Avoid dotted filenames that repeat folder context, such as `auth.module.ts`, `users.resolvers.ts`, `user.mapper.ts`, `events.loaders.ts`, `role.mapper.ts`, or `member.fields.ts`.
- For modules with multiple concerns, create concern folders instead of dotted filenames: `roles/mapper.ts`, `roles/permissions.ts`, `members/fields.ts`, `workspace/slug.ts`, etc.
- `helpers/` is for cross-cutting module helpers only. If a helper belongs clearly to one concern, place it under that concern folder.
- `utils.ts` is allowed only for tiny local infrastructure utilities in non-domain shared infrastructure folders, such as `core/graphql/loaders/utils.ts`. Do not create broad domain-level `utils.ts`; use a specific name (`changes.ts`, `db-errors.ts`, `slug.ts`, `patches.ts`, `assertions.ts`) or a concern folder.
- Variables: `appContext` for process-level state; `ctx` only for the GraphQL resolver context. `AppContext`, `GraphQLContext`, `AuthDeps` are the only `*Context`-style types.

## 11. Logging and observability

- Bootstrap observability with `initObservability(opts)` from `@runsheet/observability` once, in the process entrypoint (`apps/api/run.ts`, `apps/worker/run.ts`, or one-shot script entrypoints). Never call `pino()` directly. Never call `initObservability` from route files, plugins, tests, or reusable modules.
- Preserve the returned observability handle until process shutdown. Long-running services pass `shutdown` into their signal handlers; one-shot scripts flush it in `finally` before exiting so Sentry events and OTel batches are not dropped.
- Application code imports `logger` directly from `@runsheet/observability`. The exported `logger` is a Proxy: inside the GraphQL request scope (wrapped by `withLoggerContext` in `core/graphql/route.ts`) it resolves to `req.log` (a request-bound child with `requestId`); outside any request scope it resolves to the registered root; before `initObservability` runs (e.g. in tests that don't initialize observability) it falls back to a silent Pino instance and is safe to call.
- When Sentry is configured, handled `logger.error`/`logger.fatal` entries are forwarded to Sentry after telemetry sanitization. Keep sensitive values covered by the shared redaction and sanitizer rules before adding new log fields.
- REST handlers may use `req.log` directly — Fastify provides it.
- Use `withLoggerContext(child, fn)` to scope a child logger to `fn` (it returns `fn`'s result). Use `pushLoggerContext({...})` to add bindings to the active scope.
- Default JSON output. `pid` and `hostname` are stripped.
- Log level reflects operator action, not HTTP status. Unexpected errors and 5xx → `error` (include the `err` object so the stack is captured). Expected client outcomes — 4xx, auth failures, validation, report-only security checks — → `debug` with compact fields and no stack. Intentional security-correlation signals (e.g. `auth.refresh_token_rotation_miss`) → `warn`. GraphQL request completion logs once at `info`; request start logs at `debug`.
- Default API log level is `info`. Override with the `LOG_LEVEL` env var (any Pino level: `fatal|error|warn|info|debug|trace|silent`); tests force `silent`. Bump to `LOG_LEVEL=debug` to surface request starts, Yoga internals, 4xx client errors, and report-only CSRF checks.
- Optional Sentry and OpenTelemetry config is declared in app-local config modules and mapped through `resolveObservabilityOptions(...)`; `@runsheet/observability` owns defaults but must not read `process.env` directly. Keep the env surface small: `SENTRY_DSN` enables Sentry, `SENTRY_RELEASE` sets the Sentry release (preferred over `K_REVISION`, which is the fallback), `OTEL_EXPORTER_OTLP_ENDPOINT` enables OTLP export, `OTEL_EXPORTER_OTLP_PROTOCOL` selects `http/protobuf` or `grpc`, and platform metadata (`K_SERVICE`, `K_REVISION`, optionally `GOOGLE_CLOUD_PROJECT`) enables log/trace correlation when those vars are present. `OTEL_PROPAGATORS` is only read to avoid adding the cloud-trace propagator when B3 is already configured.
- Telemetry init is best-effort: a Sentry or OpenTelemetry failure is logged and swallowed by `initObservability` so a misconfigured exporter never blocks process startup.
- Source maps are uploaded to Sentry during `pnpm build` by `@sentry/esbuild-plugin` (wired in `@runsheet/builder`), but only when `SENTRY_AUTH_TOKEN` is set; it reads `SENTRY_ORG`, `SENTRY_PROJECT`, and `SENTRY_RELEASE` from the environment. The production image build must pass these as build args (e.g. `--build-arg SENTRY_RELEASE=$(git rev-parse HEAD) --build-arg SENTRY_AUTH_TOKEN=… --build-arg SENTRY_ORG=… --build-arg SENTRY_PROJECT=…`); the Dockerfiles re-export `SENTRY_RELEASE` as a runtime env so the uploaded release matches the one the service reports. Local and tokenless builds skip the upload.
- Redaction list lives in `packages/observability/src/redaction.ts`. Add to it when introducing new sensitive fields. The Sentry/telemetry sanitizer (`telemetry-sanitizer.ts`) additionally caps recursion depth and array length so a pathological payload cannot blow the stack or ship an oversized event.
- Activity metadata must not contain raw tokens, hashes, password fields, raw/file/download/storage URLs, storage keys, cookies, authorization headers, or secrets. `core/activity/record.ts` enforces a key-name denylist (see `core/activity/metadata.ts`); fix rejected metadata at the call site instead of widening the denylist.
- Request IDs come from Fastify `genReqId` (honors inbound `x-request-id`, otherwise UUID). `ctx.requestId === req.id`, so resolver and access logs share an ID.
- Always log with a single object — put the message under a `msg` key; do not use Pino's positional `(obj, msg)` form:

  ```ts
  logger.error({ err, msg: "Failed to start API server" });
  logger.info({ port, host, msg: "API server started" });
  ```

  Never `logger.error(err)`. Never log GraphQL variables, tokens, cookies, or hashes (see §1, §8).

## 12. Code workspace and style

- Biome style: 2-space indent, double quotes, semicolons, trailing commas, line width 80.
- Do not disable lint rules to silence errors — fix the underlying issue.
- Keep entry points thin (`main.ts` → `run()`; `run.ts` owns lifecycle).
- One purpose per file. No dumping grounds (`utils.ts`, `helpers.ts`, generic `constants.ts`) in domain modules. Specific files (`db-errors.ts`, `graphql-enums.ts`, `changes.ts`, `slug.ts`, `patches.ts`, `permissions.ts`) are preferred. Small local utility files are acceptable in shared infrastructure folders when scoped tightly.
- Local before shared: keep helpers close to the feature; promote to `packages/*` only when ≥2 apps need it or it is a genuine cross-cutting concern.
- Every exported function should have a short one-line JSDoc explaining what it does. Keep it factual and behavior-focused, not a restatement of the function name. Existing files do not need a mass JSDoc-only churn pass, but new and touched exported functions should follow this.
- Use short inline comments inside functions only when they clarify non-obvious behavior, edge cases, invariants, or intentionally unusual decisions. Do not comment obvious code.
- Soft size guidelines (review, don't force-split): functions > ~40 lines, files > ~200 lines, React components > ~150 lines.
- Prefer explicit, boring code over clever abstractions. Leave touched files cleaner than before; don't manufacture splits.
- One-line JSDoc is required for exported functions, resolver exports, repository functions, mapper exports, loader factories, and exported constants that act as a public API. Local helper functions usually do not need JSDoc unless the intent is non-obvious.
- Inside functions, use short comments only for non-obvious business rules, security constraints, or concurrency assumptions. Do not add comments that merely restate the code.
- Prefer "resolver first, local helpers below" for query/mutation files. This keeps the main handler visible while allowing extraction of detailed steps.
- Persisted finite-state types (`EventStatus`, `RoleScope`, `WorkspaceMembershipStatus`) are defined once in `packages/database/src/enums/` and imported by schema files for `pgEnum` column definitions. Use generated GraphQL enum types for GraphQL values and `@runsheet/database` types for DB values. Do not repeat unions like `"draft" | "active" | "archived"` across resolver/helper/repo files.
- Module-only constants live in the owning module concern folder (e.g. `modules/workspaces/roles/constants.ts`). Use these for repeated business constants local to that concern. Do not put persisted DB enum values there.
- `packages/validation` may own portable validation constants shared with the dashboard. It must not import API DB enums or server-only modules.

## 13. Tests

- Product tests live beside the source owner under `apps/api/src/**`. Shared test infrastructure stays under `apps/api/test/`: `setup.ts`, `factories.ts`, and `helpers/**`.
- Use `*.test.ts` for pure unit tests and lightweight handler/resolver tests with fake inputs. Use `*.integration.test.ts` for DB-backed, app-backed, GraphQL transport, transaction, concurrency, or persisted-state tests. Do not add new `*.db.test.ts` files.
- Run fast API tests with `pnpm --filter @runsheet/api test`. Run DB/app-backed API tests with `pnpm --filter @runsheet/api test:integration`.
- Prefer `app.inject(...)`. Don't require a real DB by default. DB integration tests opt in via `TEST_DATABASE_URL`; use the shared helpers so the skip/setup behavior is centralized instead of repeating `it.skipIf(!getTestDatabaseUrl())` and manual `beforeAll` / `afterAll` blocks.
- Test helpers live under `apps/api/test/helpers/` and are imported through `@test/*`. DB utilities belong in `db.ts` and `repository-db.ts`; app construction belongs in `app.ts`. Don't put app construction into a DB-named file.
- Use existing DB/app helpers instead of repeating setup. Prefer `describeWithTestApp` for app-backed integration tests, and `describeRepository` / `describeSeededRepository` for repository-level integration tests. Both `RepositoryTestContext` and `TestApp` expose `repos: Repositories` alongside the raw `Db` for focused assertions.
- For GraphQL integration tests, prefer shared helpers for posting GraphQL operations and registering/authenticating users. Keep helper files specific, such as `graphql.ts`, `workspaces.ts`, or `events.ts`; do not move shared helpers into `src`.
- Tests should be selective. Do not add tests that only prove Drizzle/Postgres works, mirror static constants, check UUID/timestamp shapes, restate schema defaults, mock Drizzle call chains, or assert internals such as `db.select`, `db.insert`, transaction implementation details, and loader laziness without proving behavior.
- Prefer extracting business logic from repositories, resolvers, and mutations into pure functions, then test those functions with direct input/output assertions. Keep integration tests for permissions and authorization boundaries, joins, grouping, pagination/cursors, transactions, uniqueness constraints, concurrency, raw SQL, and final persisted state.
- Unit-test masking and error helpers directly. Never add test-only options to production `buildApp`.
- In large integration test files, keep GraphQL documents and the `describe` block easy to scan. Move repeated setup or GraphQL request boilerplate into local helpers at the bottom of the file. Keep behavior assertions in the test body unless the assertion itself is reused and named clearly.
- **Dashboard tests stay minimal and logic-only.** Use Vitest unit tests for pure functions — error-code mappers, validators, sort comparators, identifier parsers, dirty-state computation helpers, locale-aware grouping helpers, and other logic extracted from components (`*.test.ts`).
- Do not add frontend tests that render, stringify, or assert JSX. Do not use React Testing Library, jsdom, `render()`, `renderToStaticMarkup()`, or `*.test.tsx` files in the dashboard. UI behavior and accessibility are verified through the preview/manual workflow unless a pure helper can cover the rule directly.
- Extract logic worth testing into pure functions next to the component (e.g. `slug-dirty.ts`, `sort-members.ts`, `parse-member-route.ts`, `activity-grouping.ts`) and unit-test those beside the function. Components that are thin compositions of hooks + JSX do not require any test of their own.

## 14. Review checklist

Before finishing changes, confirm:
- [ ] Generated files updated when schema or operations changed.
- [ ] `pnpm codegen` and `pnpm codegen:check` run when needed.
- [ ] `pnpm typecheck` run when relevant.
- [ ] No generated files edited manually.
- [ ] No service / use-case / facade layer added.
- [ ] No secrets, GraphQL variables, tokens, cookies, or hashes logged.
- [ ] Imports and module boundaries respected (`@/*` cross-folder, relative siblings; module internals not re-exported).
- [ ] Tests added or updated when behavior changed.
- [ ] Product tests are co-located under `apps/api/src/**`; `apps/api/test/**` contains only setup, factories, and shared helpers.
- [ ] Domain files use folder-scoped names (`module.ts`, `resolvers.ts`, `mapper.ts`) instead of dotted/prefixed filenames.
- [ ] Multi-concern modules use concern folders (`roles/`, `members/`, `workspace/`) instead of dotted files.
- [ ] `helpers/` contains only cross-cutting helpers, not entity-specific logic.
- [ ] DataLoaders live under `core/graphql/loaders/<concern>.ts`; no `*.loaders.ts` files.
- [ ] New exported functions have one-line JSDoc; comments inside functions clarify non-obvious logic only.
- [ ] No broad domain-level `utils.ts` / `helpers.ts` dumping-ground files were added.
- [ ] New repository functions do not export one-off args types unnecessarily.
- [ ] SDL does not expose internal delete fields or other persistence-only columns unless explicitly product-facing.
- [ ] Tests cover meaningful behavior rather than static constants or basic ORM roundtrips.
- [ ] Resolver files keep the resolver at the top and extract hard-to-scan logic into local helpers or shared helpers when reused.
- [ ] Exported functions have concise one-line JSDoc; local comments explain only non-obvious intent.
- [ ] Large resolver slices avoid long inline `Pick<...>` unions when a key alias would be clearer.
- [ ] Persisted enum unions come from `@runsheet/database`, not schema files or local string unions.
- [ ] Module constants are concern-local and not mixed with DB enum ownership.
- [ ] `packages/validation` contains only portable constants and schemas.
- [ ] Mutations that change state write canonical activity through `recordActivity(repos, ...)` (directly or via a domain wrapper) inside the same transaction where reasonable.
- [ ] Activity metadata contains no token, hash, password, secret, raw/file/download/storage URL, storage key, cookie, or authorization fields.
- [ ] Repositories are factories over `DbClient`; no global db imports; no `getDb()` calls inside repo files.
- [ ] Transaction callbacks use the destructured `repos`, not outer `ctx.repos`. Helpers that need DB access take `repos: Repositories`.
- [ ] No `TODO(0001-09)` markers remain in `apps/api`.

## 15. Seed data

- `pnpm --filter @runsheet/api db:seed` seeds system roles/permissions plus one reusable local dataset.
- The seeded login is `admin@runsheet.events` / `Password123!`; the seeded workspace slug is `runsheet`.
- The seed is idempotent. Rerunning it must not reset existing passwords, change existing membership roles, move existing event dates, or duplicate event memberships.
- `seedSystemData` remains system-only (roles/permissions). `seedAppData` owns users, password identities, workspace, billing, events, dates, and memberships.
- Application seed data lives under `apps/api/src/modules/seed-data/app/`. `data.ts` is orchestration only; each seed step lives in its own file (`roles.ts`, `users.ts`, `workspace.ts`, `billing.ts`, `events.ts`, `event-memberships.ts`, `invitations.ts`) and accepts the records or ids it needs from previous steps.
- Keep seed steps idempotent through natural-key lookups. Do not reset passwords, mutate existing memberships, move event dates, or duplicate event memberships on rerun.
- Seed scripts emit the human-facing summary to stdout. The structured logger must not receive passwords, tokens, or hashes (§1, §11).
- Do not add seed profiles unless explicitly requested.
- `seedSystemData(db: DbClient)` keeps a raw client because the `isSystem = true` role upsert is intentionally not exposed via `rolesRepo`. `seedAppData(repos: Repositories)` uses the factory throughout. The seed script destructures both: `await provider.transaction(async ({ db, repos }) => { await seedSystemData(db); await seedAppData(repos); })`. Don't add a `repos.roles.upsertSystem(...)` method just to unify the seeder pattern — that's a feature change, not a refactor.

## 16. Repository automation (Claude Code)

These guardrails are enforced for Claude Code via checked-in `.claude/settings.json` and `.claude/hooks/*.mjs`. They restate, not replace, the rules above; Codex relies on the prose rules.

- **Generated artifacts are deny-listed for hand-edits** (`apps/api/generated/`, `apps/dashboard/graphql-env.d.ts`, `apps/dashboard/src/routeTree.gen.ts`, `apps/web/src/routeTree.gen.ts`, `apps/external/src/routeTree.gen.ts`, `packages/database/migrations/`) and `pnpm-lock.yaml`. Regenerate with `pnpm codegen`, `pnpm --filter @runsheet/web routes:generate`, or `pnpm db:generate`; the lockfile changes only through `pnpm add`/`pnpm install` (§1, §7).
- **Secret env files are deny-listed for reads** (`.env`, `.env.test`, `.env.local`, `.env.production`, `.env.staging`, `.envrc`). `.env.example` stays readable. This complements the never-log rules in §1/§11.
- **Per-agent file-ownership lanes** and **destructive-bash blocking** keep parallel implementer agents inside their slice. The lane map and shared-package serialization rules live in [`../ai/agents/parallel-coordination.md`](../ai/agents/parallel-coordination.md).
- **Biome auto-formats edited files** after each edit (`biome format --write`), so manual `pnpm format:fix` is rarely needed mid-task. Full `pnpm lint` / `pnpm verify` still run before completion and in CI.
- A blocked action is a signal to stop and escalate, not to work around. Operator-only emergency bypass: `CLAUDE_DISABLE_RUNSHEET_HOOKS=1`.
