# 0015 Workspace Deactivation Tasks

## Spec

[docs/specs/0015-workspace-deactivation-and-deletion.md](../../specs/0015-workspace-deactivation-and-deletion.md) — Status: shipped.

> Audit (2026-05-21): schema migration, central guard, deactivate +
> restore mutations, restorable-workspace query, deactivation email,
> dashboard danger zone + closed route + workspace-switcher group,
> and the integration/unit tests are all landed. Status column below
> has been bulk-updated from `todo` to `shipped`.

This task directory covers the **deactivation-only** MVP scope
documented in the spec. Hard deletion, retention, billing
cancellation, file purge, anonymization, backups, and the ops worker
needed for any of those are explicitly out of scope and deferred to a
future approved spec. Do not implement any future hard-delete or
retention behavior from this task directory.

## Overview

Spec 0015 introduces:

- Two nullable columns on `workspaces` (`deactivated_at`,
  `deactivated_by`).
- Two new mutations (`deactivateWorkspace`, `restoreWorkspace`).
- One new query (`restorableWorkspace`).
- An extension to the central authorization helper
  `requireWorkspacePermission` with an `allowDeactivated: true`
  opt-out.
- Two new canonical activity types (`workspace.deactivated`,
  `workspace.restored`).
- Two new Owner-only permission keys (`workspace.deactivate`,
  `workspace.restore`).
- A best-effort member notification email through 0010.
- A Danger zone "Deactivate workspace" affordance with typed-name
  confirmation in workspace settings.
- A "Closed" group in the workspace switcher, visible only to
  Owners of deactivated workspaces.
- A read-only restore surface at `/:workspaceSlug/closed`.
- Amendments to 0001, 0005, 0006, 0014, workspaces domain doc,
  activity domain doc.

## Task Order

| # | Task file | Purpose | Dependencies | Status |
|---|-----------|---------|--------------|--------|
| 01 | [01-amend-existing-docs.md](01-amend-existing-docs.md) | Docs-only amendments to 0001, 0005, 0006, 0014, workspaces.md, activity.md | 0015 spec approved | shipped |
| 02 | [02-backend-schema-migration.md](02-backend-schema-migration.md) | Add `workspaces.deactivated_at` + `workspaces.deactivated_by` | 01 | shipped |
| 03 | [03-backend-central-workspace-status-guard.md](03-backend-central-workspace-status-guard.md) | Extend `requireWorkspacePermission` with deactivation check + `allowDeactivated` opt-out | 02 | shipped |
| 04 | [04-backend-deactivate-workspace-mutation.md](04-backend-deactivate-workspace-mutation.md) | `deactivateWorkspace` SDL + resolver + activity + best-effort email enqueue | 03 | shipped |
| 05 | [05-backend-restore-workspace-mutation-and-read.md](05-backend-restore-workspace-mutation-and-read.md) | `restoreWorkspace` mutation + `restorableWorkspace` query | 03 | shipped |
| 06 | [06-backend-amend-invitation-leave-transfer.md](06-backend-amend-invitation-leave-transfer.md) | `acceptWorkspaceInvitation` rejects on deactivated workspace; 0014 mutations reject via central guard | 03 | shipped |
| 07 | [07-backend-deactivation-email.md](07-backend-deactivation-email.md) | Register `system.workspace_deactivated.*` template in 0010 registry; wire from task 04 | 04, 0010 | shipped |
| 08 | [08-backend-tests.md](08-backend-tests.md) | Backend integration tests for mutations, guard, amendments, activity, email enqueue | 04–07 | shipped |
| 09 | [09-dashboard-graphql-and-hooks.md](09-dashboard-graphql-and-hooks.md) | gql.tada documents + hooks for both mutations and the restore query | 04, 05 | shipped |
| 10 | [10-dashboard-danger-zone-deactivate.md](10-dashboard-danger-zone-deactivate.md) | Danger zone affordance + destructive confirm dialog with typed-name gate | 09 | shipped |
| 11 | [11-dashboard-workspace-switcher-closed-section.md](11-dashboard-workspace-switcher-closed-section.md) | Switcher partitioning + Closed group + recent-slug exclusion | 09 | shipped |
| 12 | [12-dashboard-restore-surface.md](12-dashboard-restore-surface.md) | `/:workspaceSlug/closed` route + restore page UI | 09, 11 | shipped |
| 13 | [13-i18n-and-accessibility.md](13-i18n-and-accessibility.md) | English keys under `workspaceSettings.dangerZone.*`, `workspaces.closed.*`, `shell.workspaceSwitcher.closedWorkspaces`; a11y polish | 10–12 | shipped |
| 14 | [14-dashboard-tests.md](14-dashboard-tests.md) | Pure-helper Vitest tests for confirmation matcher, switcher partition, restore-render decision, error mapping, redirect helper | 10–12 | shipped |
| 15 | [15-manual-qa.md](15-manual-qa.md) | Preview-workflow manual QA pass against spec acceptance criteria | 10–14 | shipped |

## Dependency Graph

```
01 amend-existing-docs
   └── 02 schema migration
         └── 03 central guard
               ├── 04 deactivate mutation ─┬── 07 email template
               │                            └── 08 backend tests
               ├── 05 restore mutation/read ┘
               └── 06 amend invitation/leave/transfer

04 + 05 ──> 09 dashboard graphql/hooks
                ├── 10 danger zone
                ├── 11 switcher closed section
                └── 12 restore surface
                       ├── 13 i18n/a11y
                       └── 14 dashboard tests
                                └── 15 manual QA
```

## Suggested Implementation Sequence

1. Land 01 (docs amendments) standalone.
2. Land 02 + 03 in one schema/auth PR.
3. Land 04 + 05 + 06 + 07 + 08 in one backend PR (or split 06 into a
   small follow-up if reviewers prefer).
4. Land 09 (gql.tada + hooks) before any UI PR.
5. Land 10 + 11 + 12 + 13 in one dashboard PR (or three small ones
   if reviewers prefer; the switcher and restore surface depend on
   each other for navigation, so keep them paired).
6. Land 14 alongside the dashboard work.
7. Run 15 (manual QA) before merging to main.

## Cross-Spec Dependencies

- **Depends on 0001** for workspace memberships, role rows, the
  Owner system role, and the existing
  `requireWorkspacePermission` plumbing.
- **Depends on 0010** for the transactional-email outbox; the
  email integration is best-effort and does not block deactivation
  on outbox enqueue failure.
- **Amends 0005, 0006, 0014** (see task 01).
- **Coordinates with 0013** — workspace activity feed will surface
  the two new activity types automatically once they ship.
- **Independent of any billing spec** — billing does not exist; no
  cancellation work is performed.

## Out of Scope

The following are explicitly **not** part of this task directory:

- Workspace hard delete (administrative or product-facing).
- Scheduled hard delete; grace-period transitions; ops worker.
- File / S3 object purge; partner-contact anonymization; backup
  retention; DSR automation.
- Billing cancellation, refunds, final invoices.
- `workspace.hard_deleted` activity type.
- `workspace.delete` product permission key.
- `workspaces.status` enum or any other lifecycle column besides
  `deactivated_at` and `deactivated_by` from task 02.

Any work in those areas must be deferred to a future approved spec and
its own task directory. Do not invent it here.

## Completion Checklist

- [ ] Spec amendments in task 01 are merged and the cross-references
  resolve.
- [ ] `workspaces.deactivated_at` and `workspaces.deactivated_by`
  exist with the documented behavior.
- [ ] `requireWorkspacePermission` rejects deactivated workspaces by
  default and accepts only the two documented restore-side callers
  via `allowDeactivated: true`.
- [ ] `deactivateWorkspace` and `restoreWorkspace` mutations exist
  with the documented authorization sequence and idempotent error
  semantics.
- [ ] `restorableWorkspace` query exists and is the only read path
  using `allowDeactivated: true`.
- [ ] `workspace.deactivated` and `workspace.restored` are written
  transactionally with the documented metadata shape.
- [ ] `system.workspace_deactivated.*` template is enqueued best-
  effort; outbox failure does not roll the transaction back.
- [ ] `acceptWorkspaceInvitation`, `leaveWorkspace`, and
  `transferWorkspaceOwnership` reject on deactivated workspaces.
- [ ] Danger zone "Deactivate workspace" affordance is Owner-only
  with typed-name confirmation.
- [ ] Workspace switcher exposes a Closed group only to Owners of
  deactivated workspaces; recent-slug logic skips them.
- [ ] `/:workspaceSlug/closed` renders for Owner only; non-Owner /
  active workspace path 404s.
- [ ] i18n source copy uses "Deactivate" wording; translation
  review is queued.
- [ ] All backend integration tests pass; pure-helper dashboard
  tests pass.
- [ ] Manual QA pass against the spec acceptance criteria is logged.
- [ ] No `workspace.delete` permission, no `workspace.hard_deleted`
  activity, no `workspaces.status` enum is introduced anywhere in
  the diff.
