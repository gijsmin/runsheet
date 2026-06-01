# 01. Backend surface for dashboard shell

## Status

mostly implemented / maintain current API pattern

## Goal

Keep the API surface that backs the dashboard shell aligned with the current
GraphQL, repository, permission, validation, and activity patterns.

Do not add new backend layers or rework implemented flows unless a later task
finds a concrete API gap.

## Current code baseline

Implemented already:

- Workspace queries and mutations:
  - `myWorkspaces`
  - `workspace(id:, slug:)`
  - `workspaceBySlug(slug:)`
  - `createWorkspace`
  - `updateWorkspace`
- Workspace membership, invitation, role, and permission surfaces:
  - `workspaceMembers`
  - `workspaceInvitations`
  - `roles`
  - `permissionCatalog`
  - `inviteWorkspaceMember`
  - `acceptWorkspaceInvitation`
  - `revokeWorkspaceInvitation`
  - `updateWorkspaceMemberRole`
  - `removeWorkspaceMember`
- Public invitation preview:
  - `WorkspaceInvitationPreview`
  - `InvitationWorkspace`
  - `InvitationUser`
  - `invitationByToken(token:)`
- Event surfaces:
  - `events(workspaceSlug:, filter:, sort:, first:, after:)`
  - `event(id:)`
  - event-date mutations and `eventDates(eventId:)`
  - event-membership mutations and `eventMemberships`
- Shared validation for workspace names, workspace slugs, reserved slugs, event
  list args, roles, and invitations in `@runsheet/validation`.
- Repository factories under `apps/api/src/db/repositories/`.
- Domain modules under `apps/api/src/modules/`.
- Activity writes through `recordActivity` or narrow domain wrappers.

## Important current behavior

- `workspaceBySlug` returns `null` for both missing and inaccessible
  workspaces. The dashboard must not distinguish those cases.
- `myWorkspaces` returns active memberships for the current viewer.
- `createWorkspace` creates the workspace, seeds the creator as owner, records
  activity, and returns the created workspace.
- Reserved workspace slugs are sourced from `@runsheet/validation`.
- `invitationByToken` returns a narrow public preview, not the internal
  admin-oriented `WorkspaceInvitation` type.
- `events` filters by workspace slug and viewer visibility, supports cursor
  pagination, and derives `scheduleState` from event dates.
- The current `Workspace.logo`, `Event.image`, and file-backed `User.avatar`
  fields are not part of 0002. They are 0004 integration points.

## Possible remaining API gap

Task 08 may need a small read-only addition:

- `Event.dates: [EventDate!]!`

This is allowed if the events table needs a design-accurate Date column. It
should reuse existing event-date repository methods and
`ctx.loaders.eventDatesByEventId`. It does not require a migration.

Do not add attendee counts, file fields, media fields, upload URLs, or broad
event-management APIs in 0002.

## Maintenance rules

- SDL lives in `apps/api/schema/*.schema.graphql`.
- Resolver files stay under `apps/api/src/modules/<domain>/queries/` and
  `mutations/`.
- Resolver handlers remain inline. Do not add service, facade, use-case, or DI
  layers.
- Repository factories stay data-access only.
- Use `ctx.repos` for ordinary reads/writes and
  `ctx.db.transaction(async ({ repos }) => ...)` for atomic multi-write flows.
- Activity rows inside mutations should use the transaction's `repos`.
- Keep file/media placeholders as SDL comments until spec 0004 implements
  files.
- Run `pnpm codegen` after SDL changes.

## Acceptance criteria

- Backend work for tasks 06-08 reuses current schema/module/repository patterns.
- No new migration is added for 0002 unless a concrete implemented feature
  requires it.
- Any added GraphQL field has a resolver, codegen output, and focused test
  coverage where behavior is non-trivial.
- File/media, upload, logo, image, avatar-file, and signed URL behavior remain
  deferred to 0004.

## Test requirements

- Run relevant API tests after backend changes:
  - `pnpm --filter @runsheet/api test`
  - `pnpm --filter @runsheet/api test:integration` when DB-backed behavior
    changes and `TEST_DATABASE_URL` is available.
- Run `pnpm codegen` after schema changes.
