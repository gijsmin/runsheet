# 06. Workspace onboarding and creation

## Status

active / not fully implemented

## Goal

Implement `/workspaces` and `/workspaces/new` so authenticated users can select
an existing workspace or create a new one before entering the workspace shell.

This task should improve the existing dashboard code in place. Do not create a
new route group or duplicate helpers that already exist.

## Current code baseline

Implemented already:

- `apps/dashboard/src/routes/index.tsx` redirects authenticated users based on
  bootstrap state, membership count, and the last-workspace slug.
- `apps/dashboard/src/lib/index-redirect.ts` owns the pure redirect decision.
- `apps/dashboard/src/lib/storage.ts` owns
  `runsheet.lastWorkspaceSlug`.
- `apps/dashboard/src/routes/_app/route.tsx` already gates authenticated
  routes.
- `AppBootstrapQuery` already fetches `me` and `myWorkspaces`.
- The API already exposes `createWorkspace(input:)` and `myWorkspaces`.
- `@runsheet/validation` already exports `workspaceNameSchema`,
  `workspaceSlugSchema`, `RESERVED_WORKSPACE_SLUGS`, and
  `isReservedWorkspaceSlug`.
- `useLogout` already exists at
  `apps/dashboard/src/modules/auth/api/use-logout.ts`.

Still missing:

- `apps/dashboard/src/routes/_app/workspaces.index.tsx` is a placeholder.
- `apps/dashboard/src/routes/_app/workspaces.new.tsx` is a placeholder.
- There is no dashboard workspace module under
  `apps/dashboard/src/modules/workspaces/`.
- There is no dashboard `createWorkspace` GraphQL mutation document or hook.
- i18n keys for workspace onboarding/list/create are missing.

## Design guidance

Use the available designs as implementation guidance:

- `docs/designs/auth/create-organization.png` for `/workspaces/new`.
- `docs/designs/auth/choose-workspace.png` for `/workspaces`.
- `docs/designs/auth/choose-workspace.mobile.png` for mobile behavior.

Translate "organization" to "workspace" in product copy. Routes, module names,
GraphQL names, and i18n keys should use `workspace`.

The workspace list/create screens are authenticated onboarding screens, not
workspace-scoped dashboard screens. They should not require a selected
workspace and should not render workspace sidebar navigation.

### `/workspaces/new` design contract

- Centered auth/onboarding card with the Runsheet mark and a single `<main>`.
- Title: "Create workspace".
- Subtitle: "Set up your workspace."
- Field: "Workspace name", required.
- Field: "Workspace URL", optional, with a visual `app.runsheet.events/` prefix.
  Submit only the slug value, not the prefix.
- Helper text: "Used in invite and share links."
- Primary action: "Create workspace".
- Secondary/footer action: back to workspace picker when the viewer already has
  workspaces, otherwise sign out or return to the auth flow.
- Loading state: primary action communicates progress and prevents duplicate
  submission.
- Error state: field errors stay near fields; unknown errors render a
  form-level alert.

### `/workspaces` design contract

- Centered auth/onboarding card with a single `<main>`.
- Title: "Choose workspace".
- Subtitle: "Select the workspace you want to continue to."
- Rows show workspace initials/avatar, workspace name, and role name.
- The valid last-used workspace is visually preselected when present.
- Primary action: continue to the selected workspace.
- Footer actions: create workspace and sign out.
- Empty state routes the viewer toward workspace creation.
- Mobile layout follows `choose-workspace.mobile.png`: rows stay tappable,
  actions remain visible, and text does not overflow.

## Implementation notes

- Keep routes at the current paths:
  - `apps/dashboard/src/routes/_app/workspaces.index.tsx`
  - `apps/dashboard/src/routes/_app/workspaces.new.tsx`
- Reuse the existing auth layout primitives where they fit:
  `AuthLayout`, `AuthCard`, `AuthFormShell`, `AuthFooter`, and related form
  components.
- Add dashboard workspace code under
  `apps/dashboard/src/modules/workspaces/`.
- Use `AppBootstrapQuery` data for the workspace list. Do not add a separate
  `myWorkspaces` document unless the UI needs fields not present in bootstrap.
- Add a handwritten gql.tada mutation at
  `apps/dashboard/src/graphql/mutations/create-workspace.ts`.
- Add a hook at
  `apps/dashboard/src/modules/workspaces/api/use-create-workspace.ts`.
- Components should import hooks and local module helpers, not raw GraphQL
  documents.
- Use `react-hook-form` with `zodResolver`. The dashboard package already has
  `react-hook-form` and `@hookform/resolvers`.
- Compose the form schema from `workspaceNameSchema` and
  `workspaceSlugSchema`. Add a client-side reserved-slug refinement using the
  exported validation helper, but keep the server as the source of truth.
- On create success:
  - refetch `AppBootstrapQuery` with `requestPolicy: "network-only"`
  - call `writeLastWorkspaceSlug(created.slug)`
  - navigate to `/${created.slug}/events`
- On workspace selection:
  - call `writeLastWorkspaceSlug(slug)`
  - navigate to `/${slug}/events`
- Use `useLogout` for the sign-out action in the workspace picker.
- Use `EntityAvatar` from `@runsheet/ui` for workspace initials. Do not add
  workspace logos or upload behavior in 0002; that belongs to 0004.

## Likely files touched

- `apps/dashboard/src/routes/_app/workspaces.index.tsx`
- `apps/dashboard/src/routes/_app/workspaces.new.tsx`
- `apps/dashboard/src/graphql/mutations/create-workspace.ts`
- `apps/dashboard/src/modules/workspaces/api/use-create-workspace.ts`
- `apps/dashboard/src/modules/workspaces/components/create-workspace-form.tsx`
- `apps/dashboard/src/modules/workspaces/components/workspace-picker.tsx`
- `apps/dashboard/src/modules/workspaces/components/workspace-picker-row.tsx`
- `apps/dashboard/src/modules/workspaces/lib/create-workspace-errors.ts`
- `apps/dashboard/src/modules/workspaces/lib/workspace-selection.ts`
- `packages/i18n/src/locales/en.ts`

Do not create `_onboarding` routes. That route group is not part of the
current codebase.

## Acceptance criteria

- `/workspaces/new` renders a create-workspace form with localized copy.
- The form accepts `name` and optional `slug`.
- Client validation uses the shared validation package.
- `SLUG_RESERVED` and `SLUG_TAKEN` map to localized slug-field errors.
- Unknown create failures render a localized form-level error.
- Submit loading state disables duplicate submission and communicates progress.
- Successful creation refetches bootstrap state, writes the new slug as the
  last workspace, and navigates to `/:workspaceSlug/events`.
- `/workspaces` renders active workspace memberships from bootstrap data.
- A valid last-workspace slug is surfaced as the initial/default selection.
- Selecting a workspace writes the slug and navigates to
  `/:workspaceSlug/events`.
- Empty workspace list state links to `/workspaces/new`.
- The sign-out action uses the existing `useLogout` hook.
- No workspace logo/upload/file behavior is introduced.

## Test requirements

- Keep tests focused on pure helpers.
- Existing `apps/dashboard/src/lib/index-redirect.test.ts` covers the root
  redirect helper. Extend it only if the redirect decision changes.
- Add tests for any extracted workspace selection/sorting helper.
- Add tests for create-workspace error mapping if it is extracted as a helper.
- Run:
  - `pnpm codegen`
  - `pnpm --filter @runsheet/dashboard typecheck`
  - `pnpm --filter @runsheet/dashboard test`

## Out of scope

- Workspace shell/sidebar/topbar. See task 07.
- Events index. See task 08.
- Workspace logos, avatars backed by files, or upload. See spec 0004.
- Full members/settings UI.
- Backend schema changes, unless implementation discovers that the existing
  `createWorkspace` mutation no longer supports the required behavior.
