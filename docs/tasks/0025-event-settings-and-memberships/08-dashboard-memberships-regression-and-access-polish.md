# 08. Dashboard Memberships regression and access polish

## Spec Section

[0025 §Goals](../../specs/0025-event-settings-and-memberships.md),
§Memberships, §Permissions, §Failure States.

## Objective

Preserve the v1 Settings → Memberships behavior, adjust it to the approved
Task 00/01 security decisions, and add any needed copy/access polish.

## Context

The Memberships page already lists explicit memberships, adds members, changes
roles through revoke + grant, handles partial failure, and confirms revoke.
This task should avoid a broad rewrite; apply only the approved Task 00 access,
archived-state, and option-query changes.

## Dependencies

- Task 00.
- Task 01.

## Files Likely Affected

- `apps/dashboard/src/modules/events/components/event-memberships-page.tsx`
- `apps/dashboard/src/modules/events/components/event-add-member-control.tsx`
- `apps/dashboard/src/modules/events/components/event-membership-row.tsx`
- `apps/dashboard/src/modules/events/api/use-event-memberships-query.ts`
- `apps/dashboard/src/modules/events/lib/event-membership-options.ts`
- `apps/dashboard/src/modules/events/lib/event-membership-options.test.ts`
- `apps/dashboard/src/modules/workspaces/members/lib/event-role-change-plan.ts`
- `apps/dashboard/src/modules/workspaces/members/lib/event-role-change-plan.test.ts`
- `apps/dashboard/src/modules/workspaces/access/api/use-event-role-options.ts`
- `apps/dashboard/src/graphql/queries/event-memberships.ts`
- `apps/dashboard/src/graphql/queries/event-role-options.ts`
- `apps/dashboard/src/graphql/queries/workspace-members.ts`
- `packages/i18n/src/locales/en/events.ts`

## Concrete Implementation Steps

- Align Memberships access UI with approved Task 00 decisions:
  - manager-only list;
  - archived event read-only;
  - dedicated event-scoped role/member option loading.
- Update dashboard hooks and GraphQL documents for the dedicated
  event-role-options query.
- Update dashboard hooks and GraphQL documents for the dedicated active-member
  option query for event membership managers.
- Run `pnpm codegen` immediately if any GraphQL document changes.
- Ensure candidate member and role options reflect only active workspace members
  and event-scoped roles.
- Add explicit loading and error handling for membership, role-option, and
  member-option queries. Disable add/change controls when option data is
  unavailable, loading, or stale.
- Ensure role-change partial failure remains visible and retryable.
- Surface self-lockout backend errors clearly and keep page state coherent after
  denial.
- Keep empty-state copy explicit that the page lists explicit event memberships,
  while Owner/Admin workspace-wide access is implicit.
- Avoid moving workspace-member helper code unless needed; if moved, keep module
  boundaries clean and update imports/tests.

## Acceptance Criteria

- Existing add/change/revoke flows still work for authorized users.
- Unauthorized users see the locked access-limited behavior with no mutation
  affordances.
- Archived events allow membership reads/display but no add/change/revoke
  mutation affordances.
- Role options are loadable for the intended actor set.
- Member options are loadable for the intended actor set.
- Option query failures cannot degrade into misleading "no candidates" or empty
  role-select states.
- Partial grant failure after revoke remains retryable and does not misrepresent
  the role change as complete.
- Empty state cannot be misread as "nobody has access" when Owner/Admin have
  implicit workspace-wide event permissions.

## Testing Requirements

- Extend pure helper tests for membership option filtering if logic changes.
- Extend event role-change plan tests for partial failure and self-lockout error
  paths if behavior changes.
- Cover option filtering/error states with pure helper tests where possible.
- Backend integration tests for security decisions live in Tasks 01-02.
- Manual smoke test add/change/revoke and empty state in Task 10.

## Risks / Edge Cases

- Role changes are non-atomic; the UI must not hide a failed grant after a
  successful revoke.
- Event-scoped managers may not have workspace role/member view permissions; do
  not accidentally make a backend-authorized actor unusable in the UI.

## Permission Keys Touched

- `event.members.manage`
- `workspace.roles.view` / `workspace.members.view`, only to verify they are not
  required for event-scoped option loading.

## Activity Log Entries

- Existing backend `event.membership_granted`
- Existing backend `event.membership_revoked`

## Handoff Notes

Keep this task narrow. The v2 spec says Memberships is unchanged from v1 except
where security/access decisions require adjustment.
