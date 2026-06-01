# Refactor Progress Index

## Compact Checklist Format

- Area files use compact checkbox lists grouped by file type under `Source Files`.
- The full review checks are not repeated under every file; they live once in each area file under `File Review Templates`.
- A file checkbox may only be checked after applying the matching shared template.
- Per-file notes are optional and should only be added when useful, for example `Reviewed, no useful changes needed.` or a short summary of a real change.
- Do not mark a file complete after only formatting, import cleanup, or JSDoc changes.

## Detected Repo Areas

- packages/tsconfig (4 files, config)
- packages/config (20 files, shared)
- packages/i18n (30 files, i18n)
- packages/i18n2 (18 files, i18n)
- packages/validation (16 files, validation)
- packages/database (136 files, database)
- packages/events (11 files, shared)
- packages/pubsub (30 files, backend)
- packages/observability (25 files, backend)
- packages/builder (10 files, build)
- packages/billing (37 files, backend)
- packages/email (76 files, backend)
- apps/worker (40 files, backend)
- apps/api (654 files, api)
- packages/ui (104 files, frontend)
- apps/dashboard (1117 files, frontend)
- apps/web (61 files, frontend)
- scripts (7 files, build)
- .github (6 files, build)
- infra (149 files, infra)
- .claude and .codex (53 files, agents)
- docs (797 files, docs)
- repo root (14 files, build)

## File Counts Per Area

| Area | Files | Type |
| --- | ---: | --- |
| packages/tsconfig | 4 | config |
| packages/config | 20 | shared |
| packages/i18n | 30 | i18n |
| packages/i18n2 | 18 | i18n |
| packages/validation | 16 | validation |
| packages/database | 136 | database |
| packages/events | 11 | shared |
| packages/pubsub | 30 | backend |
| packages/observability | 25 | backend |
| packages/builder | 10 | build |
| packages/billing | 37 | backend |
| packages/email | 76 | backend |
| apps/worker | 40 | backend |
| apps/api | 654 | api |
| packages/ui | 104 | frontend |
| apps/dashboard | 1117 | frontend |
| apps/web | 61 | frontend |
| scripts | 7 | build |
| .github | 6 | build |
| infra | 149 | infra |
| .claude and .codex | 53 | agents |
| docs | 797 | docs |
| repo root | 14 | build |

## Recommended Processing Order

1. packages/tsconfig
2. packages/config
3. packages/i18n
4. packages/i18n2
5. packages/validation
6. packages/database
7. packages/events
8. packages/pubsub
9. packages/observability
10. packages/builder
11. packages/billing
12. packages/email
13. apps/worker
14. apps/api
15. packages/ui
16. apps/dashboard
17. apps/web
18. scripts
19. .github
20. infra
21. .claude and .codex
22. docs
23. repo root

## Validation Commands

- `pnpm verify:fast`
- `pnpm typecheck`
- `pnpm lint`
- `pnpm test:unit`
- `pnpm test:integration`
- `pnpm test:all`
- `pnpm knip`
- `pnpm db:check`
- `pnpm codegen:check`
- `pnpm build`
- `pnpm verify`
- `pnpm ai:check`
- `pnpm check:storybook-boundaries`
- `pnpm check:storybook-coverage`
- `pnpm check:pubsub-sync`
- `pnpm check:required-env`
- `pnpm format:fix`
- `pnpm format:fix:tf`

## Known Exclusions

- Directories excluded from manual review: `node_modules/`, `.turbo/`, `dist/`, `build/`, `coverage/`, generated output folders, compiled artifacts, and vendored code.
- apps/api/generated/resolvers.ts - generated GraphQL artifact; regenerate with pnpm codegen
- apps/api/generated/schema.graphql - generated GraphQL artifact; regenerate with pnpm codegen
- apps/api/generated/type-defs.ts - generated GraphQL artifact; regenerate with pnpm codegen
- apps/dashboard/graphql-env.d.ts - generated gql.tada artifact; regenerate with pnpm codegen
- apps/dashboard/src/routeTree.gen.ts - generated TanStack Router artifact; regenerate with pnpm codegen
- apps/web/src/routeTree.gen.ts - generated TanStack Router artifact; regenerate with route generation
- packages/database/migrations/0000_breezy_siren.sql - generated Drizzle migration/snapshot artifact; regenerate with pnpm db:generate
- packages/database/migrations/0001_motionless_exiles.sql - generated Drizzle migration/snapshot artifact; regenerate with pnpm db:generate
- packages/database/migrations/meta/0000_snapshot.json - generated Drizzle migration/snapshot artifact; regenerate with pnpm db:generate
- packages/database/migrations/meta/0001_snapshot.json - generated Drizzle migration/snapshot artifact; regenerate with pnpm db:generate
- packages/database/migrations/meta/_journal.json - generated Drizzle migration/snapshot artifact; regenerate with pnpm db:generate
- pnpm-lock.yaml - lockfile; only change through pnpm install/add/update

## Baseline Command Results

- `pnpm verify:fast` - passed. Turbo ran typecheck and lint across 17 packages.
- `pnpm test:unit` - passed. Turbo ran unit tests across 17 packages.
- `pnpm knip` - passed with no output/findings.
- `pnpm db:check` - passed; Drizzle reported migration history is consistent.
- Baseline warning noted: `packages/email` tests emit an existing React email JSX-transform warning during `src/render.test.ts`.
- Not run before source-refactor approval: `pnpm codegen:check` and full `pnpm verify`, because `codegen:check` can regenerate generated artifacts and `verify` includes integration tests that may require `TEST_DATABASE_URL`.

## Refactor Policy

- Preserve behavior unless a real bug or broken code is found and documented.
- Do not edit generated files, migrations, lockfiles, compiled artifacts, vendored code, or secret env files by hand.
- Keep architecture intact: no service/facade/use-case/DI layers, no broad utilities, no weakened types.
- Review one checklist file at a time and only mark a checkbox after that file was actually reviewed.
- Prefer local, typed helpers over broad abstractions; add concise JSDoc only where it improves boundary clarity.
- Run targeted validation after each area and strongest feasible repo-wide validation before final delivery.
- Use the expanded API/backend, frontend, shared package, database, validation, test, config, docs, infra, and asset review templates in each area file.

## Definition of Done for Entire Refactor

The refactor is complete only when:

- [ ] Every progress file has all source-file todos checked
- [ ] Every area-specific Definition of Done is checked
- [ ] Repo-wide lint completed
- [ ] Repo-wide typecheck completed
- [ ] Repo-wide tests completed where available
- [ ] Repo-wide format completed
- [ ] Knip completed or explicitly unavailable
- [ ] Remaining known issues documented
- [ ] Final summary prepared

## Review Categories By File Type

| File group | Required review focus |
| --- | --- |
| Components and pages | Apply the React component/page template: structure, props, state/effects, forms, data fetching, UX states, accessibility, responsive styling, performance, tests. |
| Hooks | Apply the hook template: responsibility, typed inputs/outputs, dependencies, cleanup, cache/loading/error behavior, reuse, tests. |
| API/handlers/routes | Apply the API template: request/response contracts, auth, permissions, scoping, errors/status codes, DB work, side effects, logging, idempotency, tests. |
| Database/repositories | Apply the database template: query correctness, transactions, relation loading, scoping, deleted states, indexes, return shapes, tests. |
| Utilities | Apply the utility template: responsibility, names, types, edge cases, duplication, export necessity, call sites, tests. |
| Schemas/validation | Apply the schema template: required/optional/nullish behavior, defaults, transforms, enums, inference, error messages, compatibility, call sites. |
| Tests | Apply the test template: behavior assertions, mocks/fixtures, negative paths, async behavior, edge cases, meaningful names, dead setup. |
| Config/build | Apply the config/build template: scripts, env assumptions, generated output boundaries, exports/imports, CI compatibility, secrets, tooling conventions. |
| Docs | Apply the docs template: source-of-truth consistency, terminology, commands, paths, assumptions/open questions, no invented behavior. |
| Infrastructure | Apply the infrastructure template: variables/outputs, modules, state/secrets, provider compatibility, formatting/validation, blast radius. |
| Assets | Apply the asset template: references, naming/placement, static serving, accessibility impact, safe removal proof. |

## Progress Summary

| Order | Area | Checklist | Files | Reviewed | Status |
| ---: | --- | --- | ---: | ---: | --- |
| 1 | packages/tsconfig | package-tsconfig.md | 4 | 0 | Not started |
| 2 | packages/config | package-config.md | 20 | 0 | Not started |
| 3 | packages/i18n | package-i18n.md | 30 | 0 | Not started |
| 4 | packages/i18n2 | package-i18n2.md | 18 | 0 | Not started |
| 5 | packages/validation | package-validation.md | 16 | 0 | Not started |
| 6 | packages/database | package-database.md | 136 | 0 | Not started |
| 7 | packages/events | package-events.md | 11 | 0 | Not started |
| 8 | packages/pubsub | package-pubsub.md | 30 | 0 | Not started |
| 9 | packages/observability | package-observability.md | 25 | 0 | Not started |
| 10 | packages/builder | package-builder.md | 10 | 0 | Not started |
| 11 | packages/billing | package-billing.md | 37 | 0 | Not started |
| 12 | packages/email | package-email.md | 76 | 0 | Not started |
| 13 | apps/worker | app-worker.md | 40 | 0 | Not started |
| 14 | apps/api | app-api.md | 654 | 0 | Not started |
| 15 | packages/ui | package-ui.md | 104 | 0 | Not started |
| 16 | apps/dashboard | app-dashboard.md | 1117 | 0 | Not started |
| 17 | apps/web | app-web.md | 61 | 0 | Not started |
| 18 | scripts | tooling-scripts.md | 7 | 0 | Not started |
| 19 | .github | github.md | 6 | 0 | Not started |
| 20 | infra | infra.md | 149 | 0 | Not started |
| 21 | .claude and .codex | agent-config.md | 53 | 0 | Not started |
| 22 | docs | docs.md | 797 | 0 | Not started |
| 23 | repo root | repo-root.md | 14 | 0 | Not started |

Total tracked source files in checklists: 3415
Total tracked excluded files: 12
