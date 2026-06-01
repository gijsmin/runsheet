# 0025 Event Settings and Memberships Tasks

## Spec

[docs/specs/0025-event-settings-and-memberships.md](../../specs/0025-event-settings-and-memberships.md)
— Source spec status: **draft**. Human approval has been applied in
[Task 00](00-decision-locking-and-spec-alignment.md), so this task plan is
approved for implementation even if the source spec file has not yet been
promoted.

**Implementation status:** Task 00 decisions are locked by human approval.
Tasks 01-11 are eligible to start in order, subject only to their technical
dependencies.

## Process Notes

Task generation followed the repo AI workflow in
[`docs/ai/agents/task-generation-flow.md`](../../ai/agents/task-generation-flow.md)
and the shared playbook in
[`docs/ai/agents/shared-agent-playbook.md`](../../ai/agents/shared-agent-playbook.md).
The requested Superpowers workflow was checked first; this repo currently only
contains `docs/superpowers/specs/2026-05-12-seeder-workspace-invitations-design.md`,
not a reusable Superpowers planning workflow. The analysis therefore used the
repo's canonical AI task-generation, discovery, testing, and verification
workflows plus specialist agent findings.

## Summary

Spec 0025 owns the Event Settings surface under the 0024 event shell:

- **Settings → General** becomes the single edit surface for an existing event's
  image, name, slug, description, location, timezone, and event dates.
- General is redesigned from the v1 settings-panel/modal flow to the
  create-event card pattern with Event basics and Dates only.
- Dates move from a modal editor to inline rows with quick-add chips, duplicate,
  remove, a `ShowDayToggle` Show day control, inline validation, and a card
  banner.
- **Settings → Memberships** keeps the v1 behavior: list explicit event
  memberships; grant an active workspace member an event role; change role by
  revoke + grant; revoke access.
- No database migration is expected; existing `events`, `event_dates`, and
  `event_memberships` tables already contain the required fields.

## Current Repository State

- v1 routes already exist under
  `apps/dashboard/src/routes/_app/$workspaceSlug/events/$eventSlug/settings/`.
- `events/$eventSlug/members` already redirects to Settings → Memberships.
- Backend SDL already exposes `Event.description`, `Event.location`,
  `EventDate.isShowDay`, event-date mutations, `eventMemberships`, and
  membership grant/revoke mutations.
- Dashboard `EventBySlug` and `UpdateEvent` documents already select and return
  `description` and `location`.
- The General page is still v1: `SettingsPanel`, read-only Status block,
  standalone archived notice, and modal `EventDatesEditor`.
- `useEventSettingsForm` only supports `name | slug | timezone`.
- `useEventDates` refreshes `EventBySlug` after every mutation, without
  coalescing.

## Assumptions

- Existing validation limits are authoritative for implementation:
  `description <= 2000`, `location <= 255`.
- `events.description` and `events.location` are already migrated in all target
  environments; null values render as empty fields.
- Event date overlap remains a server-side hard rejection. The dashboard must
  block overlapping/duplicate date commits before submission and must not allow
  an overlapping row to persist.
- `event_dates.is_show_day` stays the only typed date flag. Quick-add chip kinds
  are dashboard-only UI presets and do not create a `kind` enum.
- Membership role changes remain non-atomic revoke + grant because there is no
  update mutation in MVP.

## Cross-Spec Boundary

| Spec | Owns | Does not own |
|---|---|---|
| 0024 | Event shell, slugged event routes, Settings nav slot, obsolete `members/` redirect | Editing event details or membership UI behavior |
| 0025 | Existing-event Settings → General, Settings → Memberships, reusable event form sections | Event create flow, lifecycle actions, guestlists/items/templates |
| 0026 | Guestlists and custom fields | Settings → General/Memberships core behavior |
| 0027 | Items | Settings → General/Memberships core behavior |
| 0028 | Event create flow and lifecycle actions; future create wrapper consuming 0025 primitives | Rebuilding the existing-event Settings editor |

## Locked Decisions

Task 00 records human approval for the implementation defaults below:

- Treat this task plan as approved for implementation even though the source spec
  file may still say `draft`.
- General event writes require backend enforcement of both
  `event.settings.manage` and the relevant existing mutation/update permission,
  such as `event.update`; do not rely on UI-only gating.
- Direct event role grants use subset-based grantability and cannot grant roles
  beyond what the actor is allowed to manage for that event.
- Workspace invitation `eventGrants` use the same grantability/escalation model
  as direct event membership grants.
- Backend prevents self-lockout when a user would remove or downgrade their own
  last effective ability to manage the event/settings.
- Archived membership mutations are denied by default; archived memberships are
  read/display only according to manager-only visibility.
- Membership lists are manager-only and must not expose broader workspace member
  data than necessary.
- Dedicated event-scoped role/member option queries are added or used when
  workspace-level option queries are too broad or require excessive permissions.
- Overlap/duplicate date edits are blocking validation errors before commit.
- Last-date behavior counts persisted rows only; active events cannot remove the
  last persisted date.
- Quick-add chip labels are snapshotted free text in `event_dates.name`.
- Backend regression tests are required for security and permission behavior.

## Non-Blocking Follow-Ups

- The source spec can be cleaned up later to replace its `draft` status and older
  "Backend: none" wording with the approved Task 00 decisions.
- Product may later decide whether General needs additional MVP settings or
  whether implicit Owner/Admin access should be surfaced read-only beside
  explicit memberships. Those are not blockers for this implementation plan.

## Affected Areas / Files

Backend and database, mostly verification/hardening:

- `apps/api/schema/event.schema.graphql`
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
- `apps/api/src/modules/workspaces/invitations/event-grants.ts`
- `apps/api/src/modules/workspaces/queries/roles.ts`
- `apps/api/src/modules/workspaces/queries/workspace-members.ts`
- `packages/database/src/schema/events.ts`
- `packages/database/src/schema/event-dates.ts`
- `packages/database/src/schema/event-memberships.ts`
- `packages/database/src/repositories/events/core.ts`
- `packages/database/src/repositories/event-dates.repo.ts`
- `packages/database/src/repositories/event-memberships.repo.ts`
- `packages/validation/src/index.ts`

Dashboard:

- `apps/dashboard/src/routes/_app/$workspaceSlug/events/$eventSlug/settings/*`
- `apps/dashboard/src/modules/events/components/event-general-settings-page.tsx`
- `apps/dashboard/src/modules/events/components/event-memberships-page.tsx`
- `apps/dashboard/src/modules/events/components/event-dates-editor.tsx`
- `apps/dashboard/src/modules/events/components/event-date-form-dialog.tsx`
- `apps/dashboard/src/modules/events/components/event-image-control.tsx`
- `apps/dashboard/src/modules/events/components/event-slug-change-confirm-dialog.tsx`
- `apps/dashboard/src/modules/events/components/event-timezone-field.tsx`
- `apps/dashboard/src/modules/events/hooks/use-event-settings-form.ts`
- `apps/dashboard/src/modules/events/api/use-event-dates.ts`
- `apps/dashboard/src/modules/events/api/use-update-event.ts`
- `apps/dashboard/src/modules/events/lib/event-settings-autosave.ts`
- `apps/dashboard/src/modules/events/lib/event-date-form.ts`
- `apps/dashboard/src/lib/permissions.ts`
- `apps/dashboard/src/graphql/queries/event-role-options.ts`
- `apps/dashboard/src/graphql/queries/event-by-slug.ts`
- `apps/dashboard/src/graphql/mutations/update-event.ts`
- `packages/i18n/src/locales/en/events.ts`

Likely new dashboard files:

- `apps/dashboard/src/modules/events/components/event-basics-section.tsx`
- `apps/dashboard/src/modules/events/components/event-basics-settings-form.tsx`
- `apps/dashboard/src/modules/events/components/event-date-ranges-section.tsx`
- `apps/dashboard/src/modules/events/components/event-date-row.tsx`
- `apps/dashboard/src/modules/events/components/show-day-toggle.tsx`
- `apps/dashboard/src/modules/events/lib/event-date-chip.ts`

## Task Order

| # | Task file | Purpose | Dependencies |
|---|-----------|---------|--------------|
| 00 | [00-decision-locking-and-spec-alignment.md](00-decision-locking-and-spec-alignment.md) | Record approved security/UX decisions before coding | — |
| 01 | [01-backend-permission-and-membership-hardening.md](01-backend-permission-and-membership-hardening.md) | Implement approved backend security decisions | 00 |
| 02 | [02-backend-update-event-regression-tests.md](02-backend-update-event-regression-tests.md) | Add backend regression tests for surfaced fields and approved hardening | 00, 01 |
| 03 | [03-dashboard-helper-models-and-tests.md](03-dashboard-helper-models-and-tests.md) | Add pure helper model for autosave, chips, date rows, banners | 00 |
| 04 | [04-dashboard-settings-form-description-location.md](04-dashboard-settings-form-description-location.md) | Wire description/location into the settings form and autosave hook | 03 |
| 05 | [05-dashboard-event-dates-hook-save-state.md](05-dashboard-event-dates-hook-save-state.md) | Debounce date refresh and expose date save/error state | 03 |
| 06 | [06-dashboard-presentational-event-form-components.md](06-dashboard-presentational-event-form-components.md) | Build reusable presentational basics/date/toggle components | 03 |
| 07 | [07-dashboard-general-settings-v2-composition.md](07-dashboard-general-settings-v2-composition.md) | Replace v1 General with create-event-aligned v2 composition | 04, 05, 06 |
| 08 | [08-dashboard-memberships-regression-and-access-polish.md](08-dashboard-memberships-regression-and-access-polish.md) | Preserve/harden Memberships behavior after approved decisions | 00, 01 |
| 09 | [09-i18n-codegen-and-cleanup.md](09-i18n-codegen-and-cleanup.md) | Add copy, remove obsolete v1 components/keys, verify generated-artifact drift | 07, 08 |
| 10 | [10-focused-tests-and-manual-qa.md](10-focused-tests-and-manual-qa.md) | Run helper/backend tests and complete the manual QA matrix | 01-09 |
| 11 | [11-final-verification-and-handoff.md](11-final-verification-and-handoff.md) | Full verification, drift checks, and implementation handoff | 10 |

## Dependency Graph

```
00 decision locking
   ├── 01 backend permission/membership hardening
   │     └── 02 backend regression tests
   ├── 03 dashboard helper models/tests
   │     ├── 04 settings form description/location
   │     ├── 05 date hook save state/debounce
   │     └── 06 presentational components
   │           └── 07 General v2 composition
   └── 08 Memberships regression/access polish
         └── 09 i18n/codegen/cleanup
               └── 10 focused tests + manual QA
                     └── 11 final verification
```

## Suggested PR Cadence

1. **PR 1:** Task 00 only, because it records approved security and UX
   decisions.
2. **PR 2:** Tasks 01-02 for backend hardening and regression tests.
3. **PR 3:** Task 03 pure helpers/tests.
4. **PR 4:** Tasks 04-07 General v2 dashboard implementation.
5. **PR 5:** Task 08 Memberships regression/access polish.
6. **PR 6:** Tasks 09-11 cleanup, QA, and final verification.

## Completion Checklist

- [x] Task 00 decisions are resolved before implementation.
- [ ] General edit authorization wording is aligned across spec, backend tasks,
  and frontend affordance tasks.
- [ ] No DB migration is added unless implementation discovers an actual schema
  gap requiring a new approved migration task.
- [ ] Backend permission and membership-management behavior matches the locked
  decisions and has negative-path tests.
- [ ] `eventMemberships` list queries are workspace-filtered at the repository
  layer and covered by workspace-isolation tests.
- [ ] Direct event membership grants and invitation event grants share the locked
  escalation-prevention rule.
- [ ] Self-lockout protection and archived membership mutation denial are
  backend-enforced.
- [ ] General reads/writes image, name, slug, description, location, timezone,
  and dates from one page.
- [ ] General matches the create-event card pattern: Event basics + Dates only;
  no v1 Status section; no General-owned standalone archived notice; no
  Guestlists/Items.
- [ ] Description/location autosave, clear-to-null, and max-length validation are
  covered by helper and backend tests.
- [ ] Inline date rows support chip add, valid draft-to-saved transition,
  duplicate, Show day toggle, remove, validation captions, and card banners.
- [ ] `useEventDates` coalesces refreshes and does not refresh once per burst.
- [ ] Archived General is read-only with an inline basics-card alert.
- [ ] Memberships lists explicit memberships for managers and supports
  add/change/revoke only when allowed by the approved permissions and
  archived-event policy.
- [ ] Removed v1 modal components and orphan i18n keys are swept after they are
  unused.
- [ ] Dashboard pure helper tests, backend integration tests, `pnpm codegen:check`,
  `pnpm typecheck`, targeted tests, and final verification pass.
