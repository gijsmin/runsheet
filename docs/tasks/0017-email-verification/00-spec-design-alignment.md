# 00. Spec and design alignment

## Goal

Keep spec 0017 and this task directory approval-ready before product
implementation begins.

## Dependencies

- None.

## Scope

- Confirm [docs/specs/0017-email-verification.md](../../specs/0017-email-verification.md)
  is marked `approved` once implementation begins.
- Confirm former open questions are represented as resolved MVP
  decisions:
  - no login gate,
  - no invitation-accept gate,
  - no destructive-action gate,
  - 24h token TTL,
  - auto-send after registration,
  - no backfill,
  - Profile-tab resend as the only persistent in-app nudge,
  - no dashboard-wide banner,
  - no new email template,
  - no new `activity_log` rows.
- Keep design references aligned with:
  - `docs/designs/account/account-dialog.profile.png`,
  - `docs/designs/account/account-dialog.profile.mobile.png`,
  - `docs/designs/auth/*` route/card conventions,
  - `docs/designs/emails/email-verification.png`,
  - `docs/designs/emails/email-verification.mobile.png`,
  - `docs/designs/design-system.md`.
- Update related reference docs only when implementation starts and the
  feature is approved:
  - `docs/domains/users-roles-and-permissions.md` should document
    `users.email_verified_at` after the column lands.
  - `docs/specs/0009-user-account-and-profile.md` should stay aligned
    with 0017's no-login-gating MVP behavior.

## Non-scope

- Product implementation code.
- Migrations, generated artifacts, tests, GraphQL documents, routes, or
  i18n files.
- Reverting 0017 to draft after implementation begins.

## Implementation Notes

- Treat the spec as the source for task semantics. If tasks and spec
  disagree, update the task plan before implementation.
- Do not invent new UI surfaces beyond the designs. The account Profile
  tab badge/resend affordance is in scope; a dashboard-wide banner and
  registration-success verification hint are out of scope.

## Likely Files / Modules

- `docs/specs/0017-email-verification.md`
- `docs/tasks/0017-email-verification/README.md`
- `docs/tasks/0017-email-verification/*.md`
- `docs/domains/users-roles-and-permissions.md` after approval
- `docs/specs/0009-user-account-and-profile.md` after approval

## Acceptance Criteria

- Spec status is approved for implementation.
- Resolved MVP decisions are explicit and match this task directory.
- Design references are accurate.
- No implementation files are changed by this docs-alignment task.

## Test Expectations

- Docs-only task. Run a stale-reference search for obsolete token-error
  codes, non-null verify payloads, and decision-stub status wording
  across `docs/specs/0017-email-verification.md` and
  `docs/tasks/0017-email-verification`.

## Permission / Security Notes

- Backend authorization and workspace isolation remain mandatory for
  implementation tasks; frontend guards are convenience only.

## Activity Logging Notes

- 0017 remains structured-log-only and does not add workspace
  `activity_log` rows.

## Handoff Notes

- Task 01 begins product implementation after this task set is approved.
