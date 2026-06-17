# Validation: 0002 - Dashboard Shell and Workspace Navigation

Source spec: `./docs/specs/0002-dashboard-shell-and-workspace-navigation.md`
Task dir: `./docs/tasks/0002-dashboard-shell-and-workspace-navigation/` (tasks 06–10)

## Status

- Implementation status: **Complete**
- Confidence: **High**
- Risk level: **Low**

Verification: typecheck/lint/unit PASS; `apps/api` integration PASS incl. `workspace-by-slug.integration.test.ts`. This was the original dashboard slice; later specs (0005/0006/0007/0013/0030 + billing) filled in the surfaces it described as placeholders. No defects — all differences are spec drift, and the two code-quality items are Low.

## Scope reviewed

Routes `_app/route.tsx`, `_app/$workspaceSlug/{route,index,$}.tsx`, `workspaces.{index,new}.tsx`, `index.tsx`; `lib/{auth-route-guards,index-redirect,storage,permissions,form-errors}.ts` (+ tests); `components/layout/dashboard-layout.tsx`; `components/shell/*` (sidebar, topbar, switcher, user-menu, breadcrumbs, sidebar-nav, route-shell) + `route-shell.test.ts`; `modules/workspaces/*`; `modules/events/{api/use-events-index-query,lib/event-list-search,components/events-index-page}`; `modules/auth/lib/app-bootstrap-state`; backend `workspaces/queries/{workspace-by-slug,my-workspaces}.ts`, `events/queries/events.ts`, `mutations/create-workspace.ts`.

## Spec/task implementation matrix

| Spec item / task | Status | Evidence | Notes |
|---|---|---|---|
| New user (no workspaces) creates first ws → lands on /:slug/events | Implemented | `create-workspace-form.tsx:79-92`; `index-redirect.ts:39-41` | |
| User with workspaces picks one → /:slug/events | Implemented | `workspace-picker.tsx:62-70` | radiogroup + default preselect |
| Remembers last valid workspace slug | Implemented | `storage.ts` writeLastWorkspaceSlug; `index-redirect.ts:51-58` | deactivated slug ignored (tested) |
| /:slug loads through boundary; single not-found for missing/inaccessible | Implemented | `$workspaceSlug/route.tsx:76-79`; backend `workspace-by-slug.ts:14-25` | no existence leak; integration-tested |
| Authenticated shell shows ws nav + logout | Implemented | `dashboard-sidebar.tsx`, `dashboard-topbar.tsx` | nav extended by later specs |
| Events index renders real data w/ empty/loading/error | Implemented | `events-index-page.tsx`; `events-empty-state.tsx` | |
| Placeholder event-detail/members/settings reachable, unfinished | **Different** | `$.tsx` UnfinishedRouteState; but members/settings/event-detail are now full pages (0005/0006/0007) | spec outdated |
| New copy in @runsheet/i18n | Implemented | per-namespace `locales/en/*.ts` | refactored to modular files (better than spec) |
| Dashboard docs typecheck w/ gql.tada | Implemented | typecheck PASS | |
| Task08: normalize search params, fall back on invalid | Implemented | `event-list-search.ts parseEventListSearch` | |
| Task08: filter/sort mapping; never status+scheduleState | Implemented | `event-list-search.ts:133-158` | matches mapping table |
| Task08: Event.dates small read field | Implemented | `event.schema.graphql:24`; `events.ts:96-108` (loader-primed) | |
| Task08: no faked attendee counts | Implemented | fragment has no count field | |
| Task06: SLUG_RESERVED/TAKEN → slug field error; unknown → form alert | Implemented | `create-workspace.ts` path:['slug']; `form-errors.ts:74-77` | mapping in shared `lib/form-errors.ts` |
| Task06: client validation reuses @runsheet/validation | Implemented | `create-workspace-form-schema.ts` | server authoritative |
| Task06: create success refetches bootstrap network-only | Implemented | `use-create-workspace.ts:22-27` | |
| Task07: workspaceBySlug fetched once at boundary | **Partial** | route has both loader `loadWorkspaceBySlug` AND component `useWorkspaceBySlug` | two query paths; cache-deduped. CQ-1 |
| Task07: valid load writes last slug | Implemented | `route.tsx:98-102` | |
| Task07: icon-only controls have a11y labels | Implemented | switcher/user-menu/topbar aria-labels | |
| /:slug redirects to /:slug/events | Implemented | `$workspaceSlug/index.tsx` beforeLoad redirect | |
| QA: unauthenticated / → /login | Implemented | `index-redirect.ts:31-33`; `requireAuthenticatedRoute:75-83` | redirect branch untested (see tests) |

## Implementation vs spec differences

- **DIFF-1 — Routes are full directory trees, not placeholders.** Param `$eventId`→`$eventSlug`; members/settings/event-detail are real (0005/0006/0007). *Spec outdated; README already flags it.*
- **DIFF-2 — Sidebar has more nav items** (Partners/Activity/Billing/Roles), each permission-gated + backed by a shipped feature. *Spec outdated* (0002's "no future nav" applied to the original slice).
- **DIFF-3 — Create-workspace slug field is required-with-auto-derive** (spec said optional). Backend still derives when omitted; this is a deliberate UX choice. *Both acceptable* — see Open Q.
- **DIFF-4 — Workspace not-found uses generic `errors.notFound*`** copy, not a `errors.workspaceNotFound` key. *Spec outdated* — generic copy is strictly better for "don't reveal whether the slug exists."
- **DIFF-5 — Error mapping centralized in `lib/form-errors.ts`**, not a per-feature `create-workspace-errors.ts`. *Spec outdated* — cleaner shared helper, unit-tested.

## Code quality findings

### Critical / High / Medium — none.

### Low
- **CQ-1 (duplication) — Workspace boundary resolves `WorkspaceBySlugQuery` twice:** a route loader (`loadWorkspaceBySlug`, imperative) and the component (`useWorkspaceBySlug`, reactive). `route.tsx:28-33,53-55`. urql dedupes the network call, but two sources of truth (loader→shell metadata; useQuery→render) can diverge. **Rec:** document the split (loader = shell snapshot, useQuery = render) or consolidate. Small change.
- **CQ-2 (dead-code) — `RouteShellActionButton` is vestigial:** every switch branch returns `null`, so `routeShell.actions` (resolved at `resolver.ts:118`) produces no UI; topbar uses slots instead. `dashboard-topbar.tsx:22-44`. **Rec:** remove the actions path + button, or implement real buttons, or comment why all branches are null. Small change.
- **CQ-3 (type-safety) — Events query variables hand-typed** (`EventsFilterVariable/EventsSortVariable/EventsVariables`) instead of `VariablesOf<typeof EventsIndexQuery>`. `event-list-search.ts:33-50`. Loses gql.tada drift protection at the helper boundary. **Rec:** derive from `VariablesOf`. Small change.

## Test coverage findings

- **Existing:** `index-redirect.test.ts` (unauth/no-membership/valid-last-slug/deactivated-skip), `auth-route-guards.test.ts` (happy path only), `workspace-selection.test.ts`, `event-list-search.test.ts`, `route-shell.test.ts`, `app-bootstrap-state.test.ts`, `form-errors.test.ts`; backend `workspace-by-slug.integration.test.ts`.
- **Missing:** **`requireAuthenticatedRoute`'s unauth→/login redirect branch** (the central auth gate / QA criterion) and the "matched before bootstrap resolved" throw; `redirectAuthenticatedAuthRoute` + predicates `isAuthFormPath/isInvitePath/isProtectedAppPath`; `index-redirect` single-active-membership branch + multiple-memberships-stale-last-slug branch.
- **Weak:** `buildEventsVariables` covers draft/active/all but not upcoming/past/archived; `auth-route-guards.test.ts` tests only the happy path (its most security-relevant logic — unauth redirect — is untested).
- **Edge:** deactivated-workspace null branch in `workspace-by-slug.ts:19` not co-located here; boundary query-error path (manual-QA only, acceptable).
- **Recommended:** add auth-route-guard redirect + predicate tests; index-redirect branch tests; the three missing view mappings.

## Dead code and duplication

- Dead: `RouteShellActionButton` / `routeShell.actions` (CQ-2).
- Duplication: dual workspaceBySlug fetch (CQ-1).

## Readability, comments, and JSDoc

- `index-redirect.ts:25-27` JSDoc references "spec §Routing decision tree" (an outdated baseline). Replace with a brief decision-order description.
- `$workspaceSlug/route.tsx` loader has no inline rationale for the dual loader/useQuery design — add a comment (ties to CQ-1).

## Security, permissions, and data consistency

All **Low / positive**:
- **SEC-1 (workspace-isolation):** `workspaceBySlug` requires auth, returns null for missing/deactivated/non-member/no-`workspace.view` — no existence leak; integration-tested. Authoritative backstop for the single not-found state.
- **SEC-2 (authorization):** `events` connection filters per-event visibility in the repo (`event.view` workspace-wide OR per-event membership), empty connection (not FORBIDDEN) for inaccessible workspaces.
- **SEC-3 (validation):** `createWorkspace` validates via shared schema, distinguishes SLUG_RESERVED, maps unique-violation to SLUG_TAKEN(path:['slug']); workspace+billing+owner+activity in one transaction.
- **SEC-4 (external-access):** no sensitive client logging; `storage.ts` stores only the slug (comment forbids tokens/perms).

## Recommended action plan

1. **Must fix before production:** none.
2. **Should fix soon:** add `auth-route-guards.test.ts` coverage for the unauth→/login redirect + auth-form predicates (central auth gate, currently only happy-path tested); resolve CQ-1 (document or consolidate the dual workspaceBySlug fetch).
3. **Nice to have:** CQ-2 (remove/implement `RouteShellActionButton`), CQ-3 (`VariablesOf` types), extend index-redirect + view-mapping tests.
4. **Spec/documentation updates:** note routes are full pages now (DIFF-1); sidebar nav expansion (DIFF-2); required-slug-with-auto-derive UX (DIFF-3); generic not-found copy (DIFF-4); `form-errors.ts` location (DIFF-5).

## Open questions for Gijs

> **All open questions resolved 2026-06-17.** Decisions are recorded in [the overall summary](0000-overall-validation-summary.md#resolved-decisions-2026-06-17-owner) (§Resolved decisions); the questions below are retained as the record of what was decided.


1. **DIFF-3:** Is the required-slug-with-auto-derive create-workspace UX intended (spec/task said "optional")? Backend still supports omitting it (derived server-side), so this is purely a UX confirmation so the spec can be updated rather than the form relaxed.
