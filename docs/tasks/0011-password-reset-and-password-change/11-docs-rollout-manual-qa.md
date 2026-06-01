# 11. Docs, rollout, and manual QA

## Goal

Update operational docs and finish the manual verification path after
implementation lands.

## Dependencies

- Tasks 01-10.

## Scope

- Update `docs/dev/auth.md` after the feature ships:
  - remove password reset/change from known limitations,
  - document new env vars,
  - document session revocation behavior,
  - document rate-limit coverage.
- Keep docs clear that 0010 sensitive outbox is a blocking dependency for reset
  email sending.
- Update this spec status from `needs revision` to `approved` only after the
  revised spec/tasks and 0010 dependency are accepted.
- Add or update rollout notes for:
  - `TOKEN_SECRET`
  - `PASSWORD_RESET_TTL_MINUTES` code constant
  - existing auth rate-limit env vars
  - secret rotation invalidating outstanding reset links.

## Manual QA checklist

- `/forgot-password` known and unknown emails show identical success.
- Capture provider shows one reset email for known accounts only.
- Repeating the request inside the forgot-password collapse window does not
  invalidate the first email's link.
- Reset link uses `/reset-password/<encoded-token>`.
- Expired, used, superseded, malformed, and missing-token links show the same
  invalid-link state.
- Successful reset signs out every existing session and requires login.
- Account dialog opens with `?account=password` on desktop and mobile.
- Change password with checkbox checked signs out other devices but keeps current
  session.
- Change password with checkbox unchecked leaves other sessions active.
- Wrong current password shows an inline error.
- Logs, DB rows, and operation logs contain no raw token, reset URL, password,
  plaintext email body, token hash, or GraphQL variables.

## Acceptance Criteria

- Rollout notes list every env var and dependency.
- Manual QA results are recorded in the implementing PR.
- No docs claim 0011 is shipped until backend, dashboard, email dependency, and
  tests are all complete.
