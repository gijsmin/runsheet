# 11. Tests, Observability, And Rollout

## Objective

Close the feature with cross-flow negative tests, observability checks,
email assertions, manual QA, and production rollout notes.

## Dependencies

- Task 06.
- Task 07.
- Task 09.
- Task 10.

## Files Likely Touched

- `apps/api/src/modules/auth/oauth/*.integration.test.ts`
- `apps/api/src/modules/auth/oauth/*.test.ts`
- `apps/api/src/core/http/routes.integration.test.ts`
- `apps/api/src/app/build-app.integration.test.ts` if CSP/CSRF path
  behavior changed.
- `apps/dashboard/src/modules/auth/lib/*.test.ts`
- `apps/dashboard/src/modules/account/lib/*.test.ts`
- `docs/dev/auth.md`
- `docs/specs/0018-google-oauth-social-sign-in.md`
- `docs/tasks/0018-google-oauth-social-sign-in/README.md`
- Release or rollout note file if the repo has one by implementation time.

## Steps

1. Build a final backend negative-test matrix across state, token, linking,
   disconnect, invitation, and avatar import.
2. Add replay and callback failure tests that confirm the OAuth cookie is
   cleared on failure.
3. Add log-redaction tests or targeted assertions:
   - no raw state,
   - no raw nonce,
   - no PKCE verifier,
   - no raw Google subject,
   - no raw token/cookie,
   - no raw invitation token,
   - no email body.
4. Assert structured logs use coarse reason codes for rejected callbacks.
5. Assert link/unlink security emails are enqueued with mandatory template
   types and without plaintext token/provider secrets.
6. Assert no Google identity action writes `activity_log` rows.
7. Add dashboard pure helper tests for all URL and error-mapping helpers
   introduced by tasks 08-10.
8. Run generated checks:
   - `pnpm codegen:check`,
   - `pnpm db:check`,
   - `pnpm typecheck`,
   - targeted tests,
   - broader test suites as time allows.
9. Update rollout notes:
   - Google Console redirect URI,
   - required production env before deploy,
   - dashboard buttons are always visible,
   - OAuth state cleanup,
   - monitoring query/event names,
   - CSP report-only sequencing,
   - rollback behavior.
10. Complete manual QA and record any skipped cases with reasons.

## Tests

Minimum verification before calling the feature complete:

- `pnpm codegen:check`
- `pnpm db:check`
- `pnpm typecheck`
- `pnpm --filter @runsheet/api test`
- `pnpm --filter @runsheet/api test:integration`
- `pnpm --filter @runsheet/dashboard test`

If a full suite is too slow in the implementation session, run the targeted
commands from each prior task and document the unrun full-suite risk.

## Acceptance Criteria

- Required negative tests from spec 0018 are implemented.
- Security email behavior is tested.
- Log redaction and no-activity-log boundaries are tested.
- Rollout notes are complete enough for an operator who did not read the
  implementation PRs.
- Manual QA covers login, register, linking, disconnect protections, avatar
  import happy path, and invitation acceptance.

## Non-Goals

- Expanding provider scope.
- Enforcing CSP in production without a report-only observation window.
- Adding account email change or passwordless recovery flows.
