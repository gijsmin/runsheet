# 12. Partner detail drawer, Details tab, and Activity tab

Status: **not started**

## Spec Section

[0030 §UI Notes](../../specs/0030-workspace-partners-and-partner-contacts.md) (detail drawer tabs,
archive/restore).

## Goal

Add the partner detail drawer with `DrawerTabLink` tabs (Details / Contacts N / Activity), the
Details tab, the Activity tab (driven by `partnerActivity`), and the archive/restore actions with
the archived read-only banner.

## Design Reference

- `docs/designs/partners/partners-detail.png` — drawer header (avatar, name, type + status badges,
  overflow, close), tabs, Details tab (inline "Edit", Name/Type/Website/Email domain/Phone, Notes,
  Created/Last updated), footer "Archive partner" (destructive) + explanatory copy.
- `docs/designs/partners/partners-activity.png` — Activity tab: time-grouped entries (THIS WEEK /
  EARLIER), each with icon + title + actor + timestamp; "Partner details updated · Phone changed,
  Notes changed" (the `{changed:true}` rendering).
- `docs/designs/partners/partners-restore.png` — archived partner: read-only banner ("can't be
  edited until restored. History is preserved.") + neutral "Restore partner".

## Dependencies

- 09 (hooks incl. `use-partner-activity`), 10 (route shell), 11 (edit form opened from Details).

## Scope

- **Drawer frame + tabs** — mirror `member-detail-drawer.tsx`: header (avatar, name, type + status
  badges, overflow menu, close → return to list), `DrawerTabLink` tabs **Details / Contacts N /
  Activity** with current-tab ARIA. Tab routing via the drawer route segments (Task 10).
- **Details tab** — read view of Name, Type (badge), Website (link), Email domain, Phone, Notes,
  Created, Last updated; inline **Edit** (opens Task 11 edit drawer; gated `partner.update`).
- **Activity tab** — driven by **`use-partner-activity` (`partnerActivity`)**; time-grouped; resolves
  the actor and the contact-id → contact name at read time; renders bounded deltas + `{changed:true}`
  free-text safely (e.g. "Phone changed, Notes changed"). Maps the 7 activity types (+ the
  set-primary `is_primary` delta → "Primary contact changed to …") to labels. Gated by
  `partner.activity.view` (hide the tab / show a permission note without it).
- **Archive / restore** — header overflow + footer button. **Archive** = destructive confirm
  (`Dialog`, pattern from `role-delete-action.tsx` / `DropdownMenuItem variant="destructive"`),
  gated `partner.archive`. **Restore** = neutral, gated `partner.restore`. Archived partners show the
  read-only banner and disable Edit/Archive-of-contacts affordances (full polish in Task 14).

## Non-scope

- Contacts tab content + contact CRUD/set-primary (Task 13); mobile/a11y polish (Task 14).

## Implementation Notes

- The Activity tab is the reason `partnerActivity` exists (Task 05/06) — do not try to filter
  `workspaceActivity` client-side.
- Reuse the type-badge + status-badge components from the list. Confirmation copy from the design
  ("It is not deleted — you can restore it anytime, and its history is kept.").

## Likely Files / Modules

- `apps/dashboard/src/modules/partners/components/{partner-detail-drawer,partner-details-tab,partner-activity-tab,partner-more-actions-menu,partner-archive-dialog}.tsx`.
- `apps/dashboard/src/modules/partners/lib/partner-activity-labels.ts`.

## Acceptance Criteria

- [ ] Drawer with Details / Contacts N / Activity tabs; current-tab ARIA; close returns to list.
- [ ] Details tab renders all fields + inline Edit (gated `partner.update`).
- [ ] Activity tab renders `partnerActivity`, time-grouped, with safe `{changed:true}` rendering and
      mapped labels; gated `partner.activity.view`.
- [ ] Archive (destructive confirm, `partner.archive`) + restore (neutral, `partner.restore`);
      archived shows the read-only banner.

## Test Expectations

- [ ] Task 15 dashboard logic: activity-label mapping (created/updated/archived/restored,
      primary-changed, contact added/updated/archived/restored). Manual/design QA: details, activity,
      archive/restore, archived banner. Storybook stories for details/activity/archived states.

## Validation

- [ ] `pnpm --filter @runsheet/dashboard typecheck`
- [ ] `pnpm --filter @runsheet/dashboard test -- src/modules/partners`

## Permission / Security Notes

- Edit gated `partner.update`, archive `partner.archive`, restore `partner.restore`, Activity tab
  `partner.activity.view`. Affordances hidden/disabled without the key; backend re-checks.

## Activity Logging Notes

- Reads `partnerActivity`; records nothing. The labels reflect the 7 activity types + the
  set-primary `is_primary` delta.

## Handoff Notes

- Task 13 fills the Contacts tab; Task 14 finalizes archived read-only + focus management for this
  drawer.
