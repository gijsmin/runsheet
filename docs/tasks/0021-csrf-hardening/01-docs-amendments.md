# 01. Docs amendments

## Goal

Align the CSRF docs with the approved `0021` plan without claiming app
code has already changed.

## Dependencies

- 0021 spec approved.

## Scope

- Update `docs/dev/auth.md` to describe the approved target:
  `GET /auth/csrf` bootstrap, exact exemptions, report-only rollout,
  and offline-queue compatibility.
- Update `docs/dev/operating-manual.md` to document:
  - `GET /auth/csrf` as a sanctioned REST route;
  - exact exemptions for `/auth/refresh`, `/auth/logout`, and
    `/webhooks/stripe`;
  - `EXEMPT_PREFIX_PATHS` existing but initially empty;
  - `CSRF_MODE` as a code-level constant, not an env var.
- Ensure the docs preserve the current-code truth that origin checks
  exist today and the double-submit implementation is still pending.

## Non-scope

- App code changes.
- Spec/task changes outside `0021`.

## Implementation Notes

- Phrase the docs as "current behavior + approved target" because this
  PR is docs-only.
- Keep the offline-queue contract compact and implementation-neutral.

## Likely Files / Modules

- `docs/dev/auth.md`
- `docs/dev/operating-manual.md`

## Acceptance Criteria

- Both docs match the approved `0021` decisions.
- Both docs preserve the current-code distinction until PR-B lands.
- Offline-queue compatibility rules are documented.

## Test Expectations

- N/A.

## Permission / Security Notes

- Do not weaken the documented origin allow-list language.

## Activity Logging Notes

- N/A.

## Handoff Notes

- Task 02 turns the bootstrap contract into code.
