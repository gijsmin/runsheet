# 10. Focused tests and manual QA

## Spec Section

[0025 §Test Plan](../../specs/0025-event-settings-and-memberships.md),
§Failure States, §UI Notes.

## Objective

Run the focused automated tests and complete a manual QA matrix for the Settings
→ General redesign and Memberships regression surface.

## Dependencies

- Tasks 01-09.

## Files Likely Affected

- No production files expected.
- Test files touched by Tasks 02, 03, and 08.
- Optional QA notes in this task file or PR description.

## Concrete Implementation Steps

- Run targeted dashboard helper tests for:
  - `event-settings-autosave.test.ts`;
  - `event-date-form.test.ts`;
  - `event-date-chip.test.ts`;
  - date refresh/save scheduling helper tests;
  - membership option/role-change helper tests if changed.
- Run targeted backend integration tests added or affected by Tasks 01-02.
- Run `pnpm typecheck`.
- Manually verify Settings → General:
  - page uses create-event card layout with Event basics + Dates only;
  - no Status footer, no General-owned standalone archived notice, no
    Guestlists/Items;
  - image replace/remove behavior remains unchanged;
  - name autosaves on blur/Enter and page save tag flips;
  - slug change opens confirm dialog; success navigates; collision/reserved/network
    failure surfaces correctly;
  - description and location autosave and clear to null;
  - description over 2000 chars and location over 255 chars show validation
    errors, do not submit, and retry successfully after correction;
  - server validation/network errors for description/location remain inline and
    retry on the next valid blur;
  - timezone saves on selection;
  - each quick-add chip creates the expected draft row;
  - `+ Other` shows the Untitled placeholder;
  - valid draft row persists via `createEventDate`;
  - invalid draft row stays client-only;
  - Show day toggle updates persisted row;
  - duplicate creates a verbatim draft without id and follows approved blocking
    overlap behavior;
  - missing start/end and end-before-start show row errors and error banner;
  - overlap shows blocking validation and does not commit until corrected;
  - remove obeys locked last-date policy;
  - network failures keep dirty values visible for retry;
  - date mutation bursts do not issue a full refetch per mutation.
- Manually verify permissions:
  - both General keys → editable;
  - missing `event.settings.manage` → read-only General;
  - missing `event.update` → read-only General;
  - members-only manager can reach Memberships and sees General read-only;
  - check-in staff without settings access cannot edit.
- For read-only General states, attempt blur/Enter on fields, Show day toggle,
  quick-add chips, duplicate, and remove controls; confirm disabled/hidden
  controls do not issue mutations or network requests.
- Manually verify archived state:
  - General fields read-only;
  - inline basics-card alert shown;
  - chip tray/duplicate/remove hidden;
  - Show day toggle not toggleable;
  - Memberships is read/display-only with add/change/revoke disabled or hidden.
- Manually verify Memberships:
  - empty state explains explicit memberships and implicit Owner/Admin access;
  - add member;
  - change role;
  - revoke with confirmation;
  - partial grant failure retry, covered by helper/backend tests if manual
    simulation is impractical;
  - unauthorized user access-limited state.
- Verify Memberships negative paths through manual setup or Task 01/02
  integration-test evidence:
  - direct privilege escalation grant is denied;
  - invitation `eventGrants` privilege escalation is denied;
  - inactive member cannot be granted;
  - cross-workspace member cannot be granted;
  - workspace-scoped role cannot be granted;
  - duplicate grant is rejected/surfaced;
  - self-lockout denial follows approved Task 00 behavior;
  - archived grant/revoke is denied;
  - `event.view` without `event.members.manage` cannot list explicit
    memberships;
  - option queries deny users without `event.members.manage`;
  - option-query failures disable controls instead of showing misleading empty
    states.
- Manually verify mobile layout at the dashboard breakpoint:
  - basics fields stack correctly;
  - date rows stack with full-width Starts/Ends and 44 x 44 actions;
  - text does not overlap controls.

## Acceptance Criteria

- Focused automated tests pass.
- Manual QA checklist is completed with any deviations filed back to owning
  tasks.
- QA evidence records scenario, actor/permissions, expected result, command or
  manual evidence, and owner for any deviation.
- Permission and archived-state checks match approved Task 00 decisions.
- No uncaught runtime errors appear during the manual flow.

## Testing Requirements

- Targeted dashboard Vitest helper tests.
- Targeted backend integration tests for Task 01/02 hardening.
- `pnpm typecheck`.
- `pnpm codegen:check` if generated artifacts changed.

## Risks / Edge Cases

- Manual QA may reveal date timezone behavior that was not captured by helper
  tests; document it and decide whether it is in scope before changing behavior.
- Some partial-failure cases may require test doubles or backend manipulation; if
  not feasible manually, ensure pure helper/backend tests cover the plan.

## Permission Keys Touched

- `event.settings.manage`
- `event.update`
- `event.members.manage`
- `event.view`

## Activity Log Entries

Backend tests must assert activity rows for:

- `event.updated`
- `event.date_created`
- `event.date_updated`
- `event.date_removed`
- `event.membership_granted`
- `event.membership_revoked`

Manual QA may observe the activity UI where available, but activity correctness
must not rely on manual observation only.

## Handoff Notes

Do not treat this task as a substitute for final repo-wide verification in Task
11.
