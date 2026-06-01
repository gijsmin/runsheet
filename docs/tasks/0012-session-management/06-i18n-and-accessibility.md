# 06. i18n and accessibility for active sessions

## Goal

Add the documented `account.sessions.*` keys and polish
accessibility.

## Dependencies

- Task 05.

## Scope

- Extend `packages/i18n/src/locales/en/account.ts` with the keys
  enumerated in
  [0012 §UI Notes — i18n](../../specs/0012-session-management.md).
- Verify:
  - "This device" pill includes accessible text.
  - Each session row has an `aria-label` summarizing the session.
  - The confirm dialogs use focus trap and Escape-to-close.
  - Toasts use `role="status"` / `role="alert"` per outcome.

## Non-scope

- New i18n namespaces. The `account.*` namespace already exists from
  0009.

## Likely Files / Modules

- `packages/i18n/src/locales/en/account.ts`
- `apps/dashboard/src/modules/account/components/active-sessions-card.tsx`
- The two confirm dialog components.

## Acceptance Criteria

- All documented keys are added and consumed.
- Manual accessibility audit passes.

## Test Expectations

- None — manual verification.

## Permission / Security Notes

- N/A.

## Activity Logging Notes

- N/A.

## Handoff Notes

- Tasks 07 + 08 cover backend and dashboard tests.
