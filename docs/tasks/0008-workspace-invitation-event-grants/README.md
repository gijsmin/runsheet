# 0008 Workspace Invitation Event Grants Tasks

## Spec

[docs/specs/0008-workspace-invitation-event-grants.md](../../specs/0008-workspace-invitation-event-grants.md) — Status: shipped.

> Audit (2026-05-21): validation, materialization, dashboard editor,
> error mapping, and the integration/unit tests are all landed on
> `main`. Task statuses below have been bulk-updated from `todo` to
> `shipped`.

## Overview

Spec 0008 reconciles the shipped invitation behavior (event grants on
the invite + atomic materialization on accept) with the existing 0001
and 0006 spec text, and closes the remaining edge cases the current
implementation has not nailed down: archived-event handling at invite
and accept time, stale-event/role classification in the dashboard,
dashboard invite UI for per-event grants, pending-invitation drawer
inline-edit semantics, activity-metadata extension, and amendments to
the older specs.

The spec adds **no new mutations** and **no migrations**. The shipped
`workspace_invitations.event_grants` JSONB column, the
`InviteWorkspaceMemberInput.eventGrants` input, the
`WorkspaceInvitation.eventGrants` field, and the
`materializeInvitationEventGrants` helper are the canonical surface;
this task batch tightens validation, adds accept-time re-validation for
archived events, wires the dashboard UI, extends activity metadata, and
amends the existing specs.

**Product decisions applied** (from pre-implementation review):

- The pending invitation drawer remains the **canonical edit surface**
  for pending grants. Each inline change in the drawer submits a full
  replacement via `inviteWorkspaceMember`, which uses the existing
  revoke-and-resend behavior. There is no separate Resend dialog or
  cache-pre-fill flow in MVP.
- Archived events are treated like deleted events: rejected at invite
  time, skipped silently at accept time.
- Accept-time materialization re-checks only structural/state
  invariants; the inviter's current permissions are not re-checked.
- Stale grants resolve to the underlying soft-deleted/archived records
  (Path B). GraphQL types stay non-null; the dashboard classifies
  staleness from `deletedAt` and `status` fields.
- All copy nests under the existing `members.eventAccess.*` namespace.
- The existing `invite-error-map.ts` helper is extended; no parallel
  error map is created.

## Task Order

| # | Task file | Purpose | Dependencies | Status |
|---|-----------|---------|--------------|--------|
| 01 | [01-amend-existing-specs.md](01-amend-existing-specs.md) | Amend `0001-core-foundation.md` and `0006-workspace-members-and-invitations.md` to point at 0008 for invitation event-grant behavior | 0008 spec approved | shipped |
| 02 | [02-backend-validation-and-materialization.md](02-backend-validation-and-materialization.md) | Audit-and-tighten `validateInvitationEventGrants` and `materializeInvitationEventGrants`; add archived-event handling; co-located pure unit tests | 01 | shipped |
| 03 | [03-activity-metadata-extension.md](03-activity-metadata-extension.md) | Extend `workspace.member_invited` metadata with `event_grants`; ensure `event.membership_granted` is recorded only for newly-created memberships | 02 | shipped |
| 04 | [04-dashboard-invite-dialog-event-access.md](04-dashboard-invite-dialog-event-access.md) | Add the Event access section to the invite dialog, reusing the drawer's existing inline-edit primitives; extend the shared error map; share the operational-event-permissions list with the backend | 02, 0006 invite dialog | shipped |
| 05 | [05-dashboard-invitation-drawer-stale-classification.md](05-dashboard-invitation-drawer-stale-classification.md) | Keep the existing inline-edit drawer; add stale-grant classification with "Will receive on accept" / "Will not apply" badges | 04 | shipped |
| 06 | [06-inline-edit-consistency.md](06-inline-edit-consistency.md) | Tighten the drawer's inline-edit revoke-and-resend semantics: full replacement payload, preserve grants on failed mutation, no accidental drops | 05 | shipped |
| 07 | [07-backend-tests.md](07-backend-tests.md) | Backend integration coverage: invite validation, accept-time materialization, archived-event handling, cross-workspace defense, N+1 assertion, idempotency without duplicate activity, transaction rollback | 02, 03 | shipped |
| 08 | [08-dashboard-tests.md](08-dashboard-tests.md) | Dashboard pure-helper coverage in `.test.ts` only: invite-dialog draft state, error mapping, all-events-collapse predicate, stale-grant classifier, replacement payload builder | 04–06 | shipped |

## Dependency Graph

```
01 amend-existing-specs
   └── 02 backend-validation-and-materialization
         ├── 03 activity-metadata-extension
         │     └── 07 backend-tests
         └── 04 dashboard-invite-dialog-event-access
               ├── 05 dashboard-invitation-drawer-stale-classification
               │     └── 06 inline-edit-consistency
               └── 08 dashboard-tests
```

## Suggested Implementation Sequence

1. Land 01 first — pure documentation amendments unblock every later
   task that cross-references 0001 and 0006.
2. Land 02 next — backend audit-and-tighten is the source of truth.
   Implement the archived-event handling in `validateInvitationEventGrants`
   and `materializeInvitationEventGrants` and add co-located pure unit
   tests.
3. Land 03 alongside 02 in the same PR if convenient (activity
   extension follows from the same code path).
4. Land 07 alongside 02 + 03.
5. Land 04 (invite dialog) and 05 (drawer stale-classification) in two
   small PRs or a combined PR depending on review load. 06 layers on
   top of 05 and may share a PR with it.
6. Land 08 alongside 04–06.

Recommended PR cadence: 01 alone; 02 + 03 + 07 together; 04 alone; 05 +
06 together; 08 alongside 04–06.

## Cross-Spec Dependencies

- **Depends on 0001 core foundation** for `workspace_invitations`,
  `event_memberships`, `roles`, the `requireEventPermission` helper,
  and the canonical activity types.
- **Depends on 0006 workspace members and invitations** for the
  Invite dialog, the pending-invitation drawer, the existing
  invite/revoke mutations, and the active-member event-access editor
  primitives the new code reuses.
- **Coordinates with 0007 workspace roles and permissions** for the
  custom event role validation (the per-grant role lookup verifies
  `roles.scope = 'event'` and the role's workspace).
- **Independent of 0005 workspace settings.**
- **No dependency on 0010 transactional email** — the invite mutation
  already calls the mailer (or the dev/test transport) through 0010
  once 0010 ships; this spec does not change the mailer contract.

## Completion Checklist

- [ ] All eight task files written and reflect the approved spec text
  without inventing behavior.
- [ ] No new mutations, no new database tables, no migrations are
  introduced.
- [ ] `0001-core-foundation.md` and
  `0006-workspace-members-and-invitations.md` no longer contradict the
  shipped invitation event-grant behavior; both point at 0008.
- [ ] `inviteWorkspaceMember` re-validates each grant against the
  canonical rules (including archived-event rejection) and rejects
  duplicates.
- [ ] `acceptWorkspaceInvitation` materializes valid grants atomically,
  skipping stale entries silently (including newly-archived events)
  and tolerating duplicate `(workspace_membership_id, event_id,
  role_id)` rows without writing a second
  `event.membership_granted` row.
- [ ] `workspace.member_invited` metadata records `event_grants`
  (`{ event_id, role_id }` only) when present.
- [ ] `event.membership_granted` is recorded per **newly-created**
  membership in the accept transaction; pre-existing memberships
  (idempotent-skip) do not produce duplicate activity rows.
- [ ] The invite dialog shows the Event access section gated by
  `event.members.manage` on at least one event, reusing the drawer's
  inline-edit primitives.
- [ ] The workspace-wide-event-permissions case collapses to the
  read-only "All events" pill, using the shared operational-event
  permissions list.
- [ ] The pending invitation drawer remains the canonical edit
  surface; valid grants render with "Will receive on accept" and stale
  grants render disabled with "Will not apply".
- [ ] Workspace isolation is enforced server-side and the grants
  never leak across workspaces.
- [ ] Activity metadata for invitations and grants never contains
  tokens, hashes, raw URLs, storage keys, passwords, or secrets.
- [ ] i18n keys live under `members.eventAccess.*`.
- [ ] Backend tests cover the validation rules (including archived
  events and cross-workspace defense), accept-time materialization,
  idempotency without duplicate activity, transaction rollback, and
  metadata shape.
- [ ] Dashboard tests cover only pure helpers in `*.test.ts` files —
  invite-dialog draft state, error map, all-events-collapse predicate,
  stale-grant classifier, replacement payload builder. No `*.test.tsx`,
  no RTL, no jsdom, no MSW, no JSX-rendered tests.
- [ ] README dependency graph and sequence remain accurate as tasks
  are refined during implementation.
