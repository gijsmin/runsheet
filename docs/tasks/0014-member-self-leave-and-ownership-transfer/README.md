# 0014 Member Self-Leave & Ownership Transfer Tasks

## Spec

[docs/specs/0014-member-self-leave-and-ownership-transfer.md](../../specs/0014-member-self-leave-and-ownership-transfer.md) — Status: shipped.

> Audit (2026-05-21): `leaveWorkspace` and `transferWorkspaceOwnership`
> mutations, activity types, dashboard affordances in the member
> drawer and settings danger zone, and dashboard tests are all landed.
> Status column below has been bulk-updated from `todo` to `shipped`.

## Overview

Spec 0014 adds two new mutations (`leaveWorkspace` and
`transferWorkspaceOwnership`), two new activity types
(`workspace.member_left`, `workspace.ownership_transferred`), the
"Leave workspace" affordance in the member drawer + sidebar user menu,
and the "Transfer ownership" affordance in the member drawer.

## Task Order

| # | Task file | Purpose | Dependencies | Status |
|---|-----------|---------|--------------|--------|
| 01 | [01-amend-existing-docs.md](01-amend-existing-docs.md) | Amend `activity.md`, `workspaces.md`, `users-roles-and-permissions.md`, and 0006 spec to reflect the new flow | 0014 spec approved | shipped |
| 02 | [02-backend-leave-workspace.md](02-backend-leave-workspace.md) | Implement `leaveWorkspace` resolver with last-Owner protection and event-membership cascade | 0001 | shipped |
| 03 | [03-backend-transfer-ownership.md](03-backend-transfer-ownership.md) | Implement `transferWorkspaceOwnership` with atomic role swap + canonical activity row | 0001 | shipped |
| 04 | [04-backend-tests.md](04-backend-tests.md) | Backend integration tests for both mutations | 02, 03 | shipped |
| 05 | [05-dashboard-leave-affordance.md](05-dashboard-leave-affordance.md) | Wire the "Leave workspace" button in the member drawer + the destructive confirm dialog | 02 | shipped |
| 06 | [06-dashboard-transfer-affordance.md](06-dashboard-transfer-affordance.md) | Wire the "Transfer ownership" kebab + destructive confirm dialog with role select | 03 | shipped |
| 07 | [07-shell-leave-workspace-menu-item.md](07-shell-leave-workspace-menu-item.md) | Add "Leave workspace" to the sidebar UserMenu | 05 | shipped |
| 08 | [08-i18n-and-accessibility.md](08-i18n-and-accessibility.md) | New keys under `members.*` and `shell.*`; accessibility polish | 05–07 | shipped |
| 09 | [09-dashboard-tests.md](09-dashboard-tests.md) | Dashboard pure-helper tests (leave-decision helper, transfer-payload helper, error mappers) | 05–07 | shipped |

## Dependency Graph

```
01 amend-existing-docs
   ├── 02 backend-leave-workspace
   │     └── 04 backend-tests
   │     └── 05 dashboard-leave-affordance
   │           └── 07 shell-leave-workspace-menu-item
   ├── 03 backend-transfer-ownership
   │     └── 04 backend-tests
   │     └── 06 dashboard-transfer-affordance
05–07 ──> 08 i18n-and-accessibility
05–07 ──> 09 dashboard-tests
```

## Suggested Implementation Sequence

1. Land 01 (doc amendments).
2. Land 02 + 03 + 04 in one backend PR.
3. Land 05 + 06 + 07 in one dashboard PR (or three small ones).
4. Land 08 + 09 alongside the dashboard work.

## Cross-Spec Dependencies

- **Depends on 0001** for the workspace membership and role rows, the
  last-Owner protection helper, and the existing activity wiring.
- **Coordinates with 0013** — the activity feed surfaces the new
  activity types automatically when both ship.
- **Independent of 0010 / 0011** in MVP. A future enhancement may email
  the new Owner; the spec leaves that as an open question.

## Completion Checklist

- [ ] Both mutations exist with the documented atomicity guarantees.
- [ ] The activity domain doc lists `workspace.member_left` and
  `workspace.ownership_transferred`.
- [ ] The member drawer and UserMenu expose the new affordances per
  spec.
- [ ] Workspace isolation is enforced server-side.
- [ ] i18n keys live under `members.*` and `shell.*`.
- [ ] Tests cover the documented cases.
