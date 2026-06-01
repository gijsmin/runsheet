# 14. Permission, archived read-only, mobile, and accessibility polish

Status: **not started**

## Spec Section

[0030 §UI Notes](../../specs/0030-workspace-partners-and-partner-contacts.md) (mobile/accessibility).

## Goal

Finalize the permission-aware / archived-read-only / static access-limited states and the mobile +
accessibility behavior across the partners list, detail drawer, and nested contact drawer.

## Design Reference

- `docs/designs/partners/access-limited.png` (static access-limited), `partners-restore.png`
  (archived read-only banner). Designs are desktop; mobile behavior follows the workspace shell's
  list/detail swap (`WorkspaceDetailLayout`, members/roles precedent).

## Dependencies

- 10, 11, 12, 13.

## Scope

- **Permission-aware affordances** — every create/edit/archive/restore/set-primary control is hidden
  or disabled (with a clear label) without its `partner.*` key. Reads pause without `partner.view`;
  the Activity tab respects `partner.activity.view`; the Contacts tab respects
  `partner.contacts.view`.
- **Static access-limited** — confirm the list renders the static card naming `partner.view` with no
  `requestAccess` action, and the **Partners nav entry stays visible** without the permission.
- **Archived read-only** — archived partners disable Edit, contact add/edit/archive/restore, and
  set-primary; show the read-only banner; only Restore is enabled. (Backend also rejects — Tasks
  07/08.)
- **Mobile** — list/detail swap via `WorkspaceDetailLayout`'s breakpoint (no toolbar/list/drawer
  overlap); touch-friendly row + action sizes; the partner drawer and the nested contact drawer
  stack correctly on small screens.
- **Accessibility** — partner drawer and contact drawer **trap focus and return focus to the
  opener** on close; archive/restore + set-primary are keyboard reachable; `DrawerTabLink` exposes
  current-tab ARIA; disabled/read-only controls have accessible labels; destructive confirmations are
  keyboard operable.

## Non-scope

- New components/behaviors (this is polish over Tasks 10–13). No new API.

## Implementation Notes

- Reuse the workspace shell's existing mobile/focus behavior; do not invent a new responsive pattern.
- Verify focus return for the **nested** contact drawer specifically (drawer-over-drawer).

## Likely Files / Modules

- Edits across `apps/dashboard/src/modules/partners/components/*` (list, drawer, tabs, contact
  drawer) and the access-limited card. No new files expected beyond small a11y helpers.

## Acceptance Criteria

- [ ] All mutating affordances gated by their `partner.*` key (hidden/disabled + labeled).
- [ ] Access-limited is static (no `requestAccess`); nav stays visible without `partner.view`.
- [ ] Archived partners are read-only except Restore; read-only banner shown.
- [ ] Mobile list/detail swap works with no overlap; touch targets adequate.
- [ ] Partner + nested contact drawers trap focus and return focus to the opener; current-tab ARIA;
      keyboard-reachable archive/restore/set-primary; labeled disabled/read-only controls.

## Test Expectations

- [ ] Task 15 manual/design QA covers permission, archived read-only, access-limited, mobile, and
      a11y (incl. focus return on both drawers).

## Validation

- [ ] `pnpm --filter @runsheet/dashboard typecheck`
- [ ] `pnpm --filter @runsheet/dashboard test -- src/modules/partners`

## Permission / Security Notes

- Client gating is defense-in-depth; the backend (Tasks 06–08) remains the source of truth. The
  static access-limited state must not leak partner data or expose a non-existent request-access
  workflow.

## Activity Logging Notes

- None (client-side).

## Handoff Notes

- Task 15 runs the full manual/design QA + Storybook checklist; Task 16 is the final gate.
