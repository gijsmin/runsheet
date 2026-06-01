# 08. i18n and accessibility for self-leave and ownership transfer

## Goal

Add the documented keys to the `members.*` and `shell.*` namespaces
and polish accessibility.

## Dependencies

- Tasks 05, 06, 07.

## Scope

- Extend `packages/i18n/src/locales/en/members.ts` and
  `packages/i18n/src/locales/en/shell.ts` with the keys enumerated in
  [0014 §UI Notes — i18n](../../specs/0014-member-self-leave-and-ownership-transfer.md).
- Verify:
  - Confirm dialogs trap focus and Escape behaves as Cancel.
  - Buttons announce both action and destructive nature.
  - The disabled Leave button's helper copy uses `aria-describedby`.

## Non-scope

- New namespaces.

## Likely Files / Modules

- `packages/i18n/src/locales/en/members.ts`
- `packages/i18n/src/locales/en/shell.ts`
- The dashboard components from tasks 05–07.

## Acceptance Criteria

- Every documented key is consumed.
- Manual accessibility audit passes.

## Test Expectations

- The new translation entries are exercised by the existing i18n
  smoke test.

## Permission / Security Notes

- N/A.

## Activity Logging Notes

- N/A.

## Handoff Notes

- Task 09 covers dashboard pure-helper tests.
