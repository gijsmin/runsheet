@AGENTS.md

# apps/mobile — agent guidance

Read [`docs/ai/ENTRYPOINTS.md`](../../docs/ai/ENTRYPOINTS.md) and
[`docs/dev/operating-manual.md`](../../docs/dev/operating-manual.md) first;
architecture in [`docs/architecture/mobile-app.md`](../../docs/architecture/mobile-app.md).

Non-negotiables for this app:

- **Local-first**: SQLite is authoritative for operational screens; GraphQL
  is the sync transport. Screens read via `useLocalQuery` — never render a
  live query result directly.
- **Writes go through local transactions + the outbox**
  (`src/features/attendees/repositories/attendee-write-repository.ts`).
  Screens never call server mutations directly.
- **Auth is the native token flow** (`src/auth/session-store.ts` is the only
  owner of auth credentials in SecureStore; the database client separately
  stores its SQLCipher key; bearer header via the urql auth exchange). Do
  not emulate the dashboard's cookie session.
- **Workspace and event scoping are mandatory** on every query. Top-level rows
  carry account/workspace/event scope; child rows inherit it through scoped
  parents. Cross-account data is wiped on account switch.
- **Platform UI is consumed only through the Runsheet wrappers in
  `src/ui/`** — feature code never imports RN primitives for common controls
  or any `@expo/ui` API directly. The wrappers are currently RN-primitive
  backed; adopt an `@expo/ui` control inside a wrapper (adding the
  dependency back) only when its API is stable and fits — never in feature
  code. Colors/sizes come from `src/theme/tokens.ts`, never inline.
- **Browser packages are not React Native compatible**: `@runsheet/ui`,
  Radix, Tailwind, DOM APIs stay out. RN-safe shared packages:
  `@runsheet/validation`.
- **Persisted operations**: every GraphQL document is wrapped
  `graphql.persisted`; ids must stay unique against the dashboard manifest
  (reuse the dashboard's name only for byte-identical documents). Run
  `pnpm --filter @runsheet/mobile codegen` after touching documents.
- **Tests are Vitest pure-logic** (no jsdom/RTL/render); SQLite-backed logic
  is tested through `src/test/sqlite.ts` (better-sqlite3 running the real
  migrations).
- Generated files (`graphql-env.d.ts`, `src/db/migrations/**`, persisted
  manifests) are committed and never hand-edited.
- Expo Router route files require default exports — that is the sanctioned
  exception to the no-default-exports rule.
