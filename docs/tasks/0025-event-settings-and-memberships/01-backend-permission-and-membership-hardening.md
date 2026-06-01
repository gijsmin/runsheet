# 01. Backend permission and membership hardening

## Spec Section

[0025 §Permissions](../../specs/0025-event-settings-and-memberships.md),
§Memberships, §Failure States, §Activity Log.

## Objective

Implement the approved backend security policy for General edits and event
membership management. No data model change is expected.

## Context

The existing backend already supports the data shape for 0025, but security
review found policy gaps or ambiguities:

- General writes require backend enforcement of both `event.settings.manage` and
  the relevant existing mutation/update permission such as `event.update`.
- `event.members.manage` can grant any event role, including roles with higher
  privileges.
- Invitation event grants can grant event roles and must follow the same
  escalation-prevention rule as direct event membership grants.
- Revoke/change can self-lock an actor out of event access.
- Archived membership mutation policy is not explicit.
- Membership-list visibility is manager-only, and event-scoped option loading
  must support event managers without granting workspace-wide visibility.
- `eventMemberships` list queries should be explicitly workspace-filtered at the
  repository layer, not only protected by resolver authorization.

## Dependencies

- Task 00.

## Files Likely Affected

- `apps/api/src/modules/events/helpers/permissions.ts`
- `apps/api/src/modules/events/mutations/update-event.ts`
- `apps/api/src/modules/events/mutations/create-event-date.ts`
- `apps/api/src/modules/events/mutations/update-event-date.ts`
- `apps/api/src/modules/events/mutations/remove-event-date.ts`
- `apps/api/src/modules/events/mutations/grant-event-membership.ts`
- `apps/api/src/modules/events/mutations/revoke-event-membership.ts`
- `apps/api/src/modules/events/queries/event-memberships.ts`
- `apps/api/src/modules/files/mutations/create-file-upload.ts`
- `apps/api/src/modules/files/mutations/delete-file.ts`
- `apps/api/src/modules/files/mutations/set-event-image.ts`
- `apps/api/src/modules/workspaces/queries/roles.ts` or a new
  `apps/api/src/modules/events/queries/event-role-options.ts`.
- `apps/api/src/modules/workspaces/queries/workspace-members.ts` or a new
  event-scoped member-option query.
- `apps/api/src/modules/workspaces/invitations/event-grants.ts`
- `packages/database/src/repositories/permissions.repo.ts`
- `packages/database/src/repositories/event-memberships.repo.ts`
- `apps/api/schema/event.schema.graphql`, if dedicated option queries require
  SDL changes.

## Concrete Implementation Steps

- Add an explicit shared helper for General edit authorization requiring
  `event.settings.manage` plus the relevant existing write permission, and use it
  in
  `updateEvent`, event-date mutations, event-image upload creation,
  `setEventImage`, and event-image deletion.
- Add the approved subset-based grantability check for `grantEventMembership`
  against the actor's effective permissions for the target event.
- Apply the same grantability check to workspace invitation event grants.
- Add self-lockout protection for `revokeEventMembership`; because role change is
  client-side revoke + grant, the backend protection must live on revoke.
- Deny archived event membership grant/revoke server-side.
- Keep event-filtered `eventMemberships` read authorization manager-only.
- Make `eventMemberships.listByFilter` require/filter `workspaceId`, and thread
  that value from the resolver for `eventId`, `memberId`, and combined filters.
- Add or use dedicated event-role-options and active-member option queries
  authorized for event membership managers without requiring workspace
  role/member-management access.
- Fix the `requireEventPermission` no-loader fallback if it fails to union
  workspace role permissions and event membership permissions.
- Improve `event.membership_revoked` metadata, capturing safe
  `workspace_membership_id`, `role_id`, and `event_id` before the row is deleted.
- Keep repository methods data-access only; permission decisions remain in
  resolvers/helpers.
- Run `pnpm codegen` immediately if SDL or dashboard GraphQL documents change;
  never defer generation to cleanup.

## Acceptance Criteria

- Backend authorization behavior matches the approved Task 00 decisions.
- No frontend permission gate is the only protection for a protected backend
  mutation.
- A user with only event membership-management authority cannot escalate to
  higher event privileges.
- Self-revocation/change behavior cannot silently strand the actor in a
  disallowed state.
- Archived membership mutation denial is explicit and enforced consistently.
- Membership-list visibility and role/member option loading match the approved
  manager-only policy.
- Membership list repository methods are workspace-filtered.
- Direct membership grants and invitation event grants share the locked
  grantability rule.
- Revoke activity remains safe and useful after hard delete by recording
  non-secret identifiers before deletion.
- Owner/Admin workspace-wide event permissions still work in any no-loader
  permission path.
- No new permission keys are invented.

## Testing Requirements

- Add focused integration tests for the locked General authorization matrix.
- Add negative tests for privilege escalation through `grantEventMembership`.
- Add negative tests for privilege escalation through invitation event grants.
- Add negative tests for approved self-lockout rules.
- Add archived-event grant/revoke denial tests.
- Add membership-list visibility tests proving `event.view` alone is denied and
  `event.members.manage` is allowed.
- Add workspace-isolation tests for `eventMemberships` with `eventId`,
  `memberId`, and combined filters.
- Add tests for event-role/member option query authorization.
- Add a regression test for Owner/Admin event access through the no-loader
  permission path if that helper changes.
- If SDL or GraphQL documents change, add resolver integration tests and run
  `pnpm codegen` in this task plus `pnpm codegen:check` before handoff.

## Risks / Edge Cases

- Backend helper reuse must not hide literal permission keys so much that review
  cannot see the protected capability.
- A subset grantability rule must account for workspace-wide event permissions
  from Owner/Admin roles and event-specific permissions from memberships.
- Role-change is not atomic; backend self-lockout checks must still work when the
  client performs revoke then grant.

## Permission Keys Touched

- `event.update`
- `event.settings.manage`
- `event.members.manage`
- `event.view`
- `workspace.roles.view` / `workspace.members.view`, only to verify they are not
  required for event-scoped option loading.

## Activity Log Entries

- Existing `event.membership_granted`
- Existing `event.membership_revoked`
- Existing `event.updated`, date, and image activity.

## Handoff Notes

Task 00 approved backend hardening. Complete this task before Task 02 so the
regression tests can pin the final behavior.
