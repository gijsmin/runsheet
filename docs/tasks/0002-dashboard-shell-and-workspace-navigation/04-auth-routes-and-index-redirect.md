# 04. Auth routes and `/` redirect

## Status

mostly implemented / maintain current behavior

## Goal

Keep the auth routes and root redirect aligned with the current cookie-auth,
bootstrap, and workspace-routing model.

## Current code baseline

Implemented already:

- Auth routes exist under `apps/dashboard/src/routes/_auth/`.
- Login, register, forgot-password, reset-password, and invite route shells
  exist.
- Auth components exist under `apps/dashboard/src/modules/auth/`.
- `useLogin`, `useRegister`, and `useLogout` exist.
- `useAppBootstrap` is the canonical client auth/bootstrap hook.
- `AppBootstrapQuery` fetches `me` and `myWorkspaces`.
- `apps/dashboard/src/routes/index.tsx` redirects based on auth state,
  membership count, safe `next`, and last-workspace slug.
- `apps/dashboard/src/lib/index-redirect.ts` owns the pure redirect decision.
- `apps/dashboard/src/lib/storage.ts` owns the last-workspace slug.
- Password reset remains a stubbed visual flow.

## Current redirect behavior

- Unauthenticated `/` -> `/login`, preserving a safe `next` path.
- Authenticated user with zero workspaces -> `/workspaces/new`.
- Authenticated user with one workspace -> `/:workspaceSlug/events`.
- Authenticated user with multiple workspaces and a valid last slug ->
  `/:workspaceSlug/events`.
- Authenticated user with multiple workspaces and no valid last slug ->
  `/workspaces`.

The redirect targets for `/workspaces`, `/workspaces/new`, and
`/:workspaceSlug/events` depend on tasks 06-08 finishing their placeholders.

## Maintenance rules

- Keep auth state based on `AppBootstrapQuery`; do not infer auth from local
  storage.
- Keep tokens in HttpOnly cookies only. The dashboard must never read or store
  tokens.
- Keep `credentials: "include"` on GraphQL and refresh requests.
- Keep login/register success behavior refetching bootstrap state.
- Keep invitation `next` paths passing through `safeNextPath`.
- Do not implement real password reset in 0002.
- Do not add OAuth behavior in 0002. Disabled or inert Google UI remains only a
  visual placeholder if present.

## Acceptance criteria

- Existing auth routes continue to compile and use localized copy.
- Login/register mutations do not expose credentials outside GraphQL variables.
- Auth pages do not log full URLs because `next` may contain an invitation
  token path.
- Root redirect helper tests continue to cover the membership decision tree.
- `/workspaces` and `/workspaces/new` are ready for task 06 implementation.

## Test requirements

- Keep `apps/dashboard/src/lib/index-redirect.test.ts`.
- Add cases only when the redirect decision changes.
- Run:
  - `pnpm --filter @runsheet/dashboard typecheck`
  - `pnpm --filter @runsheet/dashboard test`

## Out of scope

- Workspace list/create UI. See task 06.
- Workspace shell. See task 07.
- Real password reset backend.
- OAuth.
