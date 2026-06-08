# Database Refactor Plan

## Current Structure

- Drizzle schema files live under `packages/database/src/schema`.
- Repository factories live under `packages/database/src/repositories`.
- `packages/database/src/repositories/index.ts` builds the full `Repositories`
  bundle and exports selected repository types/helpers.
- `packages/database/src/client.ts` creates the lazy DB provider and transaction
  wrapper.
- Generated migrations live under `packages/database/migrations` and are not
  hand-edited.

## Findings

- `packages/database/src/client.ts:17` documents `db` in transaction context as
  a raw escape hatch, while `repos` is preferred.
- `packages/database/src/client.ts:130` uses a Proxy cast for lazy DB access.
- `packages/database/src/repositories/index.ts` is about 300 LOC and is the
  central aggregator for every repository.
- Schema files include many targeted indexes for list, lookup, outbox, and
  billing paths.
- Knip reports unused exported repository types in
  `packages/database/src/repositories/activity-log.repo.ts`,
  `email-outbox.repo.ts`, `guestlists.repo.ts`, `items.repo.ts`, and
  `workspace-invitations.repo.ts`.
- Knip reports `statusOrderValue` unused in
  `packages/database/src/repositories/attendees/query.ts:10`.

## Refactor Opportunities

### Trim Repository Export Surface

- **Severity:** Medium
- **Effort:** Medium
- **Impact:** Maintainability
- **Type:** Export cleanup
- **Files:** `packages/database/src/repositories/index.ts`,
  `packages/database/src/repositories/*.repo.ts`
- **Problem:** Repository input/result types are exported even when no app or
  package imports them.
- **Recommendation:** Keep `Repositories` and repository factory boundaries, but
  make one-off types local unless used outside the file.
- **Steps:** Start with Knip-reported exported types; convert to local; rerun
  typecheck and Knip.
- **Risks:** Some type exports may be intentionally available for tests; verify
  import graph first.
- **Verify:** `pnpm --filter @runsheet/database typecheck`, `pnpm knip`.

### Remove Unused Attendee Query Helper

- **Severity:** Low
- **Effort:** Small
- **Impact:** Maintainability
- **Type:** Dead-code cleanup
- **Files:** `packages/database/src/repositories/attendees/query.ts`
- **Problem:** `statusOrderValue` is exported but unused.
- **Recommendation:** Remove or make local if still used internally.
- **Steps:** Confirm no importers; remove export; rerun tests.
- **Risks:** None if Knip is correct.
- **Verify:** `pnpm knip`, attendee repository tests.

### Keep Raw Transaction DB Escape Hatch Visible

- **Severity:** Medium
- **Effort:** Small
- **Impact:** Architecture hygiene
- **Type:** Guardrail
- **Files:** `packages/database/src/client.ts`,
  `scripts/check-source-boundaries.mjs`
- **Problem:** The transaction context exposes raw `db` for one-off SQL. That is
  necessary, but repeated usage can bypass repository boundaries.
- **Recommendation:** Continue allowing it, but add source-boundary checks only
  if raw DB use spreads beyond approved one-off cases.
- **Steps:** Periodically `rg "transaction\\(async \\(\\{ repos, db \\}"`.
  Promote repeated SQL to repository methods.
- **Risks:** Over-policing can block legitimate savepoints or raw SQL.
- **Verify:** `pnpm check:source-boundaries`.

### Measure Query Hot Paths Before Index Work

- **Severity:** Medium
- **Effort:** Medium
- **Impact:** Performance
- **Type:** Measurement
- **Files:** `packages/database/src/schema/*`,
  `packages/database/src/repositories/*`
- **Problem:** The schema already contains many indexes; adding more without
  query evidence can hurt writes.
- **Recommendation:** Use EXPLAIN/query logs on actual slow paths before adding
  or changing indexes.
- **Steps:** Identify slow repo method; capture query and parameters shape
  without sensitive values; inspect existing index; add migration only with
  evidence.
- **Risks:** Speculative indexes add write cost and migration churn.
- **Verify:** `pnpm db:check`, repository integration tests, measured query plan.

## Dead Code / Unused Exports

- `statusOrderValue` in `packages/database/src/repositories/attendees/query.ts`.
- Unused exported types in activity-log, email-outbox, guestlists, items, and
  workspace-invitations repositories per Knip.

## Dependency Review

`@runsheet/database` has a focused dependency set: `drizzle-orm` and `postgres`,
with `drizzle-kit` as dev dependency. No cleanup recommended.

## Security Notes

Database config reads `process.env` only in `packages/database/drizzle.config.ts`
for CLI tooling. Repositories should stay data-access only and should not own
permission decisions or secret handling.

## Performance Notes

Outbox, event listing, activity, attendee, guestlist, item, file, auth, and
billing schema files already define targeted indexes. Treat future index changes
as measurement-driven.

## Test Coverage Gaps

Repository integration coverage is broad. Add tests only when removing exports
touches behavior or when new query helpers are introduced for measured hot
paths.

## Recommended Order

1. Remove unused helper export.
2. Trim unused exported repository types in small batches.
3. Keep raw DB escape-hatch monitoring lightweight.
4. Add indexes only with measured evidence.

