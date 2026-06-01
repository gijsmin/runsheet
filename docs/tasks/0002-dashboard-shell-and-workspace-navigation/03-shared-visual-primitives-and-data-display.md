# 03. Shared visual primitives and data display

## Status

partially implemented / extend only when needed

## Goal

Use the existing shared UI primitives and add small dashboard data-display
components only when the remaining 0002 tasks need them.

## Current code baseline

Implemented already:

- `packages/ui/src/components/entity-avatar.tsx`
- `packages/ui/src/components/image-placeholder.tsx`
- `packages/ui/src/lib/seed.ts`
- `apps/dashboard/src/components/data-display/workspace-avatar.tsx`
- Shared `@runsheet/ui` primitives such as sidebar, dropdown-menu, sheet,
  tabs, table, empty, skeleton, spinner, field, input, and button.

Not implemented yet:

- `UserAvatar`
- `EventImage`
- `StatusBadge`
- `RoleBadge`

Do not add those components speculatively. Add them only when task 07 or 08 has
a real consumer.

## Boundaries

- `packages/ui` must stay generic and copy-free.
- `packages/ui` must not import `@runsheet/i18n`, dashboard modules, GraphQL
  documents, urql, TanStack Router, or local storage helpers.
- Product-aware wrappers belong in `apps/dashboard/src/components/data-display/`
  or in the owning dashboard module.
- Components that need workspace/event/user terminology or i18n belong in the
  dashboard, not `@runsheet/ui`.
- File-backed images are not implemented in 0002. Components must tolerate
  missing image fields and render deterministic fallbacks.

## Implementation guidance

- Use `EntityAvatar` for user/workspace initials and optional image URLs.
- Use `ImagePlaceholder` for event media placeholders until 0004.
- Reuse `WorkspaceAvatar` for workspace rows, invitation previews, and shell
  switchers.
- If a `UserAvatar` is needed, wrap `EntityAvatar` with the current `User`
  shape: `id`, `email`, `firstName`, `lastName`, and optional string `avatar`.
- If an `EventImage` is needed, wrap `ImagePlaceholder` because `Event.image`
  does not exist until 0004.
- If a `StatusBadge` is needed, keep it dashboard-specific and map current
  GraphQL values: `DRAFT`, `ACTIVE`, `ARCHIVED`, plus schedule states
  `UPCOMING`, `CURRENT`, and `PAST`.
- If a `RoleBadge` is needed, keep it dashboard-specific and render the role's
  server-provided name. Do not duplicate role/permission constants in the
  frontend.

## Likely files touched

Only when a real consumer needs them:

- `apps/dashboard/src/components/data-display/user-avatar.tsx`
- `apps/dashboard/src/components/data-display/event-image.tsx`
- `apps/dashboard/src/components/data-display/status-badge.tsx`
- `apps/dashboard/src/components/data-display/role-badge.tsx`
- `packages/i18n/src/locales/en.ts` for product-specific labels

## Acceptance criteria

- Existing shared primitives continue to be used through public
  `@runsheet/ui` exports.
- New generic primitives are not added unless they have at least one real
  current consumer.
- Dashboard-specific components stay out of `packages/ui`.
- No component assumes file/media fields that are deferred to 0004.
- No signed URL, token, cookie, permission set, or GraphQL variable is logged or
  stored.

## Test requirements

- Add tests only for pure helper logic if a component introduces one.
- Run:
  - `pnpm --filter @runsheet/dashboard typecheck`
  - `pnpm --filter @runsheet/dashboard test`
  - `pnpm check`

## Out of scope

- Rich media previews, upload UI, thumbnails, or variants. See spec 0004.
- Promoting product-specific badges or avatars into `@runsheet/ui`.
