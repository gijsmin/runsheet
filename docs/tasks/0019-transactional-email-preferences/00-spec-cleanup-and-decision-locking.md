# 00. Spec Cleanup And Decision Locking

## Objective

Keep spec 0019 and this task directory approval-ready before application
code changes begin.

## Dependencies

- None.

## Files Likely Touched

- `docs/specs/0019-transactional-email-preferences.md`
- `docs/tasks/0019-transactional-email-preferences/README.md`
- `docs/tasks/0019-transactional-email-preferences/*.md`

## Steps

1. Confirm the spec status is `draft (approved-ready implementation plan)`.
2. Confirm all former open questions are resolved as explicit decisions.
3. Confirm the manage-preferences URL is
   `/workspaces?account=notifications`.
4. Confirm the unsubscribe token design is signed payload, not raw HMAC.
5. Confirm active catalog entries are limited to registered template
   families.
6. Confirm future billing and account-email-change classifications are
   documented as future-only entries; Google identity security templates
   are active mandatory entries once 0018 is present.
7. Confirm the task order matches the dependency order in `README.md`.
8. Confirm no task asks for a notifications table, notification center,
   bell wiring, activity rows, or new permission keys.

## Tests

Docs-only task. Run:

- `rg -n "/account|raw HMAC|notification center|notifications table|activity_log" docs/specs/0019-transactional-email-preferences.md docs/tasks/0019-transactional-email-preferences`

Expected:

- No stale `/account` manage-preferences URL.
- No stale unsubscribe secret name; unsubscribe tokens use `TOKEN_SECRET`
  is documented.
- No raw-HMAC token design.
- Any notification-center, notifications-table, or activity-log mentions
  are explicit non-goals.

## Acceptance Criteria

- Spec and tasks are decision-complete enough for another Codex run to
  implement without re-planning.
- Scope constraints are explicit.
- No application code changes are included in this task.

## Non-Goals

- Database migration.
- Backend implementation.
- Dashboard implementation.
- Test implementation.
