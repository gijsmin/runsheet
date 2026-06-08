# Dashboard Refactor Plan

## Current Structure

- `apps/dashboard/src/graphql/*` owns handwritten gql.tada documents.
- `apps/dashboard/src/modules/*/api` owns hooks that import GraphQL documents.
- Components import module hooks and shared UI primitives, not raw GraphQL.
- `apps/dashboard/src/lib/urql-client.ts` centralizes urql, graphcache, and auth
  refresh behavior.
- `apps/dashboard/src/lib/graphql-cache/*` owns cache keys, updates, and
  invalidation helpers.
- Dashboard tests are pure Vitest `*.test.ts` helper tests; visual behavior is
  covered by Storybook/manual preview.

## Findings

- `apps/dashboard/src/lib/urql-client.ts:44` creates a single canonical client
  with cache-first policy and `credentials: "include"`.
- `apps/dashboard/src/lib/urql-client.ts:56` adds CSRF headers through
  `authExchange`.
- `apps/dashboard/src/lib/csrf.ts:102` bootstraps CSRF cookies and line 112
  intentionally swallows transient failures during report-only rollout.
- `scripts/storybook-coverage.config.mjs:2` makes `packages/ui` story coverage
  strict, while dashboard shared/module scopes are advisory.
- Current large production files include attendee assigned-items surfaces:
  `event-date-selector.tsx` (491 LOC), `assign-item-dialog.tsx` (366 LOC), and
  `assigned-items-tab.tsx` (295 LOC).
- Knip reports many unused dashboard exports/types in inline edit, attendee,
  items, partners, workspace activity, and billing helper files.

## Refactor Opportunities

### Prune Dashboard Public Barrels

- **Severity:** Medium
- **Effort:** Small
- **Impact:** Maintainability
- **Type:** Dead-code cleanup
- **Files:** `apps/dashboard/src/components/inline-edit/index.ts`,
  `apps/dashboard/src/modules/attendees/lib/*`,
  `apps/dashboard/src/modules/items/lib/item-command-input.ts`,
  `apps/dashboard/src/modules/workspaces/activity/lib/*`
- **Problem:** Knip reports unused dashboard exports and exported types.
- **Recommendation:** Convert unused exports to local symbols or remove them.
  Keep module API hooks and component exports that real routes/stories import.
- **Steps:** Start with inline-edit barrel; then attendee lib types/constants;
  rerun Knip after each batch.
- **Risks:** Stories can import symbols that production does not; check both.
- **Verify:** `pnpm knip`, dashboard typecheck, dashboard unit tests.

### Split Attendee Assigned-Items Surfaces Locally

- **Severity:** Medium
- **Effort:** Medium
- **Impact:** Maintainability
- **Type:** Local component split
- **Files:** `apps/dashboard/src/modules/attendees/components/assigned-items/event-date-selector.tsx`,
  `assign-item-dialog.tsx`, `assigned-items-tab.tsx`,
  `assigned-items.mock.ts`
- **Problem:** The attendee assigned-items area has several large files plus
  unused mock exports.
- **Recommendation:** Keep the feature in the attendee module, but split pure
  helper logic and small presentational parts into sibling files with stories
  where visual states matter.
- **Steps:** Remove unused mock exports first; identify pure functions; split one
  visual subcomponent at a time; add Storybook coverage for stable states.
- **Risks:** Over-splitting can make the assignment workflow harder to trace.
- **Verify:** Dashboard typecheck, unit helper tests if pure logic moves,
  Storybook coverage advisory output.

### Split Graphcache Updates By Domain When Touched

- **Severity:** Medium
- **Effort:** Medium
- **Impact:** Maintainability
- **Type:** Local infrastructure split
- **Files:** `apps/dashboard/src/lib/graphql-cache/updates.ts`,
  `apps/dashboard/src/lib/graphql-cache/invalidation.ts`
- **Problem:** Cache updates are centralized, and Knip reports at least one
  exported invalidation helper unused.
- **Recommendation:** Keep the central export boundary, but move domain-specific
  update maps into local files when the next cache update is needed.
- **Steps:** Unexport unused helpers; create `updates/<domain>.ts` only when
  touching that domain; preserve `GRAPHQL_CACHE_UPDATES` as the public composer.
- **Risks:** Splitting too early creates more files without reducing complexity.
- **Verify:** Dashboard typecheck and manual GraphQL mutation cache smoke.

### Graduate Selected Dashboard Story Coverage

- **Severity:** Low
- **Effort:** Medium
- **Impact:** UI quality
- **Type:** Testing/visual coverage
- **Files:** `scripts/storybook-coverage.config.mjs`,
  `apps/dashboard/src/components/*`, `apps/dashboard/src/modules/*/components/*`
- **Problem:** Dashboard coverage is advisory with known gaps in shared shell,
  inline edit, settings autosave, account/auth, and attendee surfaces.
- **Recommendation:** Do not make all dashboard modules strict at once. Promote
  small shared component scopes first after stories exist.
- **Steps:** Cover `inline-editable-*`, `autosave-status`, and one attendee
  assigned-items state; then update strict/advisory config if stable.
- **Risks:** App-shell components may need providers and are poor strict
  candidates.
- **Verify:** `pnpm check:storybook-coverage`.

## Dead Code / Unused Exports

Knip reports dashboard unused exports in:

- `apps/dashboard/src/components/inline-edit/index.ts`.
- `apps/dashboard/src/lib/graphql-cache/invalidation.ts`.
- `apps/dashboard/src/modules/attendees/components/assigned-items/assigned-items.mock.ts`.
- `apps/dashboard/src/modules/attendees/lib/*`.
- `apps/dashboard/src/modules/items/lib/item-command-input.ts`.
- `apps/dashboard/src/modules/partners/components/*`.
- `apps/dashboard/src/modules/workspaces/activity/lib/*`.
- `apps/dashboard/src/modules/workspaces/billing/lib/plan-card-view-model.ts`.

## Dependency Review

Dashboard dependencies look aligned with the current stack: TanStack Router,
urql/graphcache, gql.tada, React Hook Form, dnd-kit, lucide, and shared packages.
No dependency removal was reported by Knip.

## Security Notes

Dashboard code reads no auth tokens. `localStorage` is limited to last workspace
slug in `apps/dashboard/src/lib/storage.ts`; `sessionStorage` is used for a
one-time preload error reload in `apps/dashboard/src/lib/preload-error.ts`.

## Performance Notes

Cache-first urql is intentional. Large attendee components should be split for
readability first; performance work should focus on measured rerender or cache
miss behavior.

## Test Coverage Gaps

- Storybook states for inline edit and assigned-item flows.
- CSRF enforcement dashboard smoke once API enforce mode is available.
- Pure tests only for extracted helper logic; do not add RTL/jsdom/component
  render tests.

## Recommended Order

1. Remove unused exports and mocks.
2. Add stories for high-change shared dashboard components.
3. Split assigned-items files locally when touching the feature.
4. Split graphcache update modules only when a cache change is needed.

