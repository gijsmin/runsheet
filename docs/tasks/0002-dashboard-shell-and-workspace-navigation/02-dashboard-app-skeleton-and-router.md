# 02. Dashboard app skeleton and router

## Status

mostly implemented / maintain current pattern

## Goal

Maintain the dashboard router, provider, urql, route guard, app-error, safe-next,
and storage foundation that later 0002 tasks build on.

Do not recreate this infrastructure. Extend the current files in place.

## Current code baseline

Implemented already:

- `apps/dashboard/src/main.tsx` mounts `App`.
- `apps/dashboard/src/app/App.tsx` wraps the router with providers and passes
  bootstrap state through router context.
- `apps/dashboard/src/app/router.tsx` creates the TanStack Router instance.
- `apps/dashboard/src/routes/__root.tsx` defines the typed root context.
- `apps/dashboard/src/routeTree.gen.ts` is the generated route tree.
- `apps/dashboard/src/lib/urql-client.ts` is the canonical urql client.
- `apps/dashboard/src/lib/app-error.ts` maps urql/GraphQL failures to
  `AppError`.
- `apps/dashboard/src/lib/safe-next.ts` validates same-origin next paths.
- `apps/dashboard/src/lib/storage.ts` owns the last-workspace slug helper.
- `apps/dashboard/src/lib/index-redirect.ts` owns root redirect decisions.
- `apps/dashboard/src/lib/auth-route-guards.ts` owns auth route guards.
- Route placeholders exist under the current `_auth` and `_app` route groups.

## Current route tree

Use the current file layout:

```text
apps/dashboard/src/routes/
  __root.tsx
  index.tsx
  _auth/
    route.tsx
    login.tsx
    register.tsx
    forgot-password.tsx
    reset-password.tsx
    invite.$token.tsx
  _app/
    route.tsx
    workspaces.index.tsx
    workspaces.new.tsx
    $workspaceSlug/
      route.tsx
      index.tsx
      $.tsx
      events/
        index.tsx
        $eventId.tsx
      members.tsx
      settings.tsx
```

Do not add an `_onboarding` route group. Workspace onboarding/list routes
already live inside `_app`.

## Maintenance rules

- Keep TanStack Router. Do not add React Router, TanStack Start, or TanStack
  Query.
- Keep urql + gql.tada. Do not add operation codegen.
- Keep GraphQL documents under `src/graphql/{fragments,queries,mutations}/`.
- Keep dashboard API hooks under `src/modules/<domain>/api/`.
- Components import hooks, not raw GraphQL documents.
- Keep `src/lib/urql-client.ts` as the only dashboard urql client.
- Keep `fetchOptions.credentials = "include"`.
- Keep `@urql/exchange-auth` refresh-on-`UNAUTHENTICATED` behavior.
- Keep sensitive operation names in `SENSITIVE_OPERATION_NAMES`.
- Never store tokens, cookies, hashes, GraphQL variables, signed URLs, or
  permission sets in local storage.
- Route helpers should use typed TanStack Router APIs where possible; string
  helpers are for redirects, tests, or non-router contexts.

## Remaining implementation hooks

Later tasks should extend these existing files:

- Task 06 uses `index-redirect.ts`, `storage.ts`, and `_app/workspaces.*`.
- Task 07 extends `_app/$workspaceSlug/route.tsx` and the shell layout.
- Task 08 extends `_app/$workspaceSlug/events/*`, members/settings, and the
  catch-all route.

## Test requirements

- Existing helper tests for `safe-next` and `index-redirect` should remain.
- Add helper tests only when new pure routing/storage decisions are introduced.
- Run:
  - `pnpm --filter @runsheet/dashboard typecheck`
  - `pnpm --filter @runsheet/dashboard test`

## Out of scope

- Workspace list/create UI. See task 06.
- Workspace shell and boundary. See task 07.
- Events UI. See task 08.
