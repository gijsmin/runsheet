# 04. Dashboard Invite member dialog — Event access section

## Goal

Add an Event access section to the existing Invite member dialog,
reusing the inline-edit primitives the pending-invitation drawer
already uses. Wire validated grants into the existing
`useInviteWorkspaceMember` hook. Extend the existing `invite-error-map`
helper rather than forking a parallel one. Establish a shared
operational-event-permissions list used both client- and server-side
for the "All events" branch.

## Context

- The invite dialog lives at
  [apps/dashboard/src/modules/workspaces/invitations/components/invite-member-dialog.tsx](../../../apps/dashboard/src/modules/workspaces/invitations/components/invite-member-dialog.tsx).
  It currently submits `email` + `roleId` only.
- The pending-invitation drawer at
  [apps/dashboard/src/modules/workspaces/invitations/components/invitation-detail-drawer.tsx](../../../apps/dashboard/src/modules/workspaces/invitations/components/invitation-detail-drawer.tsx)
  already implements an inline event-access editor
  (`PendingInvitationEventAccess`) with full add/remove/role-change
  flow. This editor is the **canonical template** — the invite dialog
  should reuse the same building blocks.
- Reusable primitives already exist:
  - [drawer-primitives.tsx](../../../apps/dashboard/src/modules/workspaces/access/components/drawer-primitives.tsx)
    — `EventAccessAllEventsBox`, `DrawerSection`, `CompactSelect`,
    `eventSwatchClassName`, `formatEventDateLabel`.
  - [event-access-options.ts](../../../apps/dashboard/src/modules/workspaces/access/lib/event-access-options.ts)
    — `getGrantableRolesForEvent`.
  - [use-event-role-options.ts](../../../apps/dashboard/src/modules/workspaces/access/api/use-event-role-options.ts)
    — event-role options hook.
  - [use-events-index-query.ts](../../../apps/dashboard/src/modules/events/api/use-events-index-query.ts)
    — events list for the picker.
  - [invite-error-map.ts](../../../apps/dashboard/src/modules/workspaces/invitations/lib/invite-error-map.ts)
    — extend this file; do not fork.

## Dependencies

- Task 02 (backend ready for the new payload — most of this is
  already shipped; task 02 adds archived-event handling).
- 0006's Invite dialog scaffolding.

## Scope

### Extract a shared inline-edit editor

- Move the body of `PendingInvitationEventAccess` from the drawer file
  into a shared component at
  `apps/dashboard/src/modules/workspaces/invitations/components/invitation-event-access-editor.tsx`.
- Keep its existing add/remove/role-change/picker behavior intact.
- Parameterize it on submission mode:
  - **drawer mode**: each change calls `onReplace(grants)` immediately
    (the drawer's current behavior — fires
    `inviteWorkspaceMember`).
  - **dialog mode**: changes update a draft state held by the parent
    dialog; submission happens when the dialog's form is submitted.
- Both modes reuse the same primitives (combobox, role select,
  remove button) so the visual surface stays identical.
- The "All events" branch (read-only `EventAccessAllEventsBox`) is
  shared by both modes.

### Invite dialog integration

- Add the Event access section between the workspace role select and
  the dialog's submit row.
- Hide the section when the caller cannot grant on any event in the
  workspace (no `event.members.manage` anywhere — see Permission gating
  below).
- Submit the dialog's draft grants alongside `email` and `roleId` via
  `useInviteWorkspaceMember`. Send `eventGrants: undefined` when
  All-events branch is active, otherwise send the validated draft
  array.
- On a server error, classify per-row vs form-level via the extended
  error map and surface appropriately.

### Shared operational-event-permissions list

- Add `packages/validation/src/operational-event-permissions.ts`
  (or the closest equivalent shared module already in
  `@runsheet/validation`) exporting the canonical list of
  workspace-role permission keys that grant workspace-wide event
  access (e.g. `event.members.manage`, `event.update`, plus any other
  operational `event.*` permissions documented in
  [docs/domains/users-roles-and-permissions.md](../../domains/users-roles-and-permissions.md)).
- Backend `eventAccessSummary.allEvents` derivation imports the same
  list. If the backend currently inlines the list, refactor to use the
  shared module.
- Add `apps/dashboard/src/modules/workspaces/access/lib/all-events-collapse.ts`
  exporting a pure predicate `roleGrantsAllEvents(role)` that returns
  true when any of the role's permission keys is in the shared list.

### Error map extension

- Extend
  [invite-error-map.ts](../../../apps/dashboard/src/modules/workspaces/invitations/lib/invite-error-map.ts)
  to cover the event-grant error reasons:
  - "Duplicate event grant" → `members.eventAccess.errors.duplicate`
  - "Event not found" → `members.eventAccess.errors.eventNotFound`
  - "Event belongs to a different workspace" →
    `members.eventAccess.errors.eventWrongWorkspace`
  - "Event is archived" →
    `members.eventAccess.errors.eventArchived`
  - Per-event forbidden →
    `members.eventAccess.errors.permissionDenied`
  - "Role is not available" / "Role scope is not event" / "Role
    belongs to a different workspace" →
    `members.eventAccess.errors.roleInvalid`
- The helper exposes a pure classification function that returns
  `{ level: 'row' | 'form'; key: string; targetGrant?: { eventId; roleId } }`
  so the caller can render row-level vs form-level errors.
- Preserve all existing invite-error mappings unchanged.

### i18n

- All copy under `members.eventAccess.*` (existing) plus the new
  sub-keys listed in
  [0008 §UI Notes — i18n](../../specs/0008-workspace-invitation-event-grants.md).
- Add the keys to `packages/i18n/src/locales/en/members.ts` (or the
  existing English-locale module). List the added keys in the
  implementation-handoff doc so reviewers can cross-check the
  translation file.

## Non-scope

- Backend changes — covered by task 02 (validation + archived event)
  and task 03 (activity metadata).
- Drawer stale-grant classification — owned by task 05.
- Drawer inline-edit consistency hardening — owned by task 06.
- JSX rendering tests, RTL, jsdom, MSW. Per
  [apps/dashboard/CLAUDE.md](../../../apps/dashboard/CLAUDE.md):
  Vitest unit tests for pure helpers in `*.test.ts` only.

## Implementation Notes

- The existing drawer code at
  [invitation-detail-drawer.tsx:311+](../../../apps/dashboard/src/modules/workspaces/invitations/components/invitation-detail-drawer.tsx)
  is the template. Pull the inline editor out before adding the
  dialog integration; both surfaces then share the same component.
- The shared editor should keep its props small. Pure helpers
  (predicates, payload builders, filters) live next to the editor in
  `apps/dashboard/src/modules/workspaces/invitations/lib/` and stay
  framework-agnostic.
- When the user selects a workspace role with workspace-wide event
  permissions, snap the section to the All-events pill **without
  discarding** the previously-added draft grants; restoring a more
  limited role brings them back. (Confirm this behavior matches the
  existing drawer logic — replicate it.)
- The picker uses the bottom-sheet variant on narrow viewports
  (already implemented in the drawer's editor primitives).
- Mobile / a11y rules are inherited from the existing primitives.

## Likely Files / Modules

- `apps/dashboard/src/modules/workspaces/invitations/components/invite-member-dialog.tsx`
  (integrate Event access section)
- `apps/dashboard/src/modules/workspaces/invitations/components/invitation-event-access-editor.tsx`
  (new, extracted from the drawer)
- `apps/dashboard/src/modules/workspaces/invitations/components/invitation-detail-drawer.tsx`
  (replace inline editor with the shared component in drawer mode)
- `apps/dashboard/src/modules/workspaces/invitations/lib/invite-error-map.ts`
  (extend; do not fork)
- `apps/dashboard/src/modules/workspaces/invitations/lib/invite-error-map.test.ts`
  (extend existing tests)
- `apps/dashboard/src/modules/workspaces/invitations/lib/invite-event-grant-payload.ts`
  (new pure helper: takes draft rows + role-context and returns the
  mutation payload — `eventGrants: undefined` for All-events branch,
  otherwise deduped `{ eventId, roleId }[]`)
- `apps/dashboard/src/modules/workspaces/invitations/lib/invite-event-grant-payload.test.ts`
  (new, co-located pure test)
- `apps/dashboard/src/modules/workspaces/invitations/lib/invite-event-grant-draft.ts`
  (new pure helper: add row, remove row by index, set role, detect
  duplicates)
- `apps/dashboard/src/modules/workspaces/invitations/lib/invite-event-grant-draft.test.ts`
  (new, co-located pure test)
- `apps/dashboard/src/modules/workspaces/access/lib/all-events-collapse.ts`
  (new pure predicate)
- `apps/dashboard/src/modules/workspaces/access/lib/all-events-collapse.test.ts`
  (new, co-located pure test)
- `packages/validation/src/operational-event-permissions.ts` (new
  shared constant, or extend an existing constants module)
- Backend resolver code that computes
  `eventAccessSummary.allEvents` (refactor to import the shared list)
- `packages/i18n/src/locales/en/members.ts` (i18n keys)

## Permission gating

- The Event access section is hidden when
  `roleGrantsAllEvents(callerWorkspaceRole)` is false **and** the
  workspace has no events the caller can manage. In practice, the
  cheap check is: does the caller's workspace role include
  `event.members.manage`? If yes, show the section. If no, run the
  existing events-with-manage query (the one already powering the
  members list's Event Access filter) and only show the section when
  the result is non-empty. Reuse, do not introduce a new query.
- The per-row event picker filters to events for which the caller
  holds `event.members.manage` (server-authoritative). Backend
  re-validates every grant per task 02.

## Acceptance Criteria

- The Event access section appears in the invite dialog and is hidden
  for callers who cannot manage any event.
- The section collapses to the read-only "All events" pill when the
  selected workspace role grants workspace-wide event access. No
  `eventGrants` is sent to the backend in that branch.
- The picker excludes events already added to the draft and events the
  caller cannot manage.
- The role select lists event-scope roles (system event roles +
  non-deleted custom event roles for the workspace).
- Submitting the dialog sends a correct `eventGrants` array.
- Row-level errors render under the offending row with the documented
  i18n keys; form-level errors render as destructive toasts.
- The shared `InvitationEventAccessEditor` powers both the dialog and
  the drawer. The drawer keeps its inline submission behavior.
- All pure-helper tests pass.
- `pnpm --filter @runsheet/dashboard typecheck` and
  `pnpm --filter @runsheet/dashboard test` pass.
- No new `*.test.tsx`, RTL, jsdom, or MSW dependencies.

## Test Expectations

Co-located Vitest unit tests for the pure helpers only (`.test.ts`,
no `.test.tsx`, no JSX, no rendering):

- `invite-event-grant-draft.test.ts` — add row, remove row, dedupe
  detection on `(eventId, roleId)`, role-change updates the right row.
- `invite-event-grant-payload.test.ts` — All-events branch returns
  `undefined`; populated branch returns the deduped array; respects
  input order.
- `all-events-collapse.test.ts` — true for a role with at least one
  operational event permission; false for a role with none.
- `invite-error-map.test.ts` — extend to cover each new error reason
  and the row/form classification.
- Parity test for the shared operational-event-permissions list (e.g.
  `operational-event-permissions.test.ts`): the list matches the
  documented backend keys.

## Permission / Security Notes

- Frontend permission gating is convenience only; the backend still
  re-checks every grant per task 02.
- The Event access section's visibility uses the cheap predicate
  (workspace role's keys) and falls back to the events-with-manage
  query result; no new query.

## Activity Logging Notes

- N/A in this task; activity is owned by task 03.

## Handoff Notes

- Task 05 layers stale-grant classification onto the drawer using
  the extracted shared editor.
- Task 06 hardens the inline-edit submission semantics.
- Task 08 adds the dashboard test surface for these helpers (already
  enumerated above; task 08 is the consolidated test gate).
