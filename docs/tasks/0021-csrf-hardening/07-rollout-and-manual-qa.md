# 07. Rollout + manual QA

## Goal

Document the report-only rollout, monitoring requirements, and manual
QA that must pass before any later enforcement PR.

## Dependencies

- Tasks 04, 06.

## Scope

### Rollout

- Keep `CSRF_MODE = "report-only"` in the first implementation PR.
- Do not introduce an env var for rollout mode.
- Require monitoring evidence before any follow-up PR considers
  enforcement.

### Manual QA checklist

- Fresh dashboard load waits for `GET /auth/csrf` before
  `POST /graphql`.
- Verify `rs_csrf` cookie attributes in the browser.
- Verify login and refresh rotate the CSRF token as expected.
- Verify `POST /graphql` sends a matching `X-CSRF-Token` header.
- Verify report-only warnings are emitted while requests still succeed.
- Verify logout remains available.
- Verify `/webhooks/stripe` stays exempt and Stripe signature handling
  still receives the raw body.
- Verify `POST /auth/refresh` rejects a bad `Origin`.
- Verify monitoring is in place before PR-B follow-up enforcement work.

### Documentation

- Keep `docs/dev/auth.md` and `docs/dev/operating-manual.md` aligned
  with the report-only rollout and later enforcement gate.

## Non-scope

- Flipping to enforcement in this task set.

## Implementation Notes

- This task is the release/verification gate, not the implementation
  trigger for enforcement.

## Likely Files / Modules

- `docs/dev/auth.md`
- `docs/dev/operating-manual.md`
- PR description / rollout notes

## Acceptance Criteria

- Report-only rollout is documented without an env var.
- Manual QA covers bootstrap, cookie attrs, rotation, matching header,
  warnings, logout, webhook exemption, and bad-Origin refresh
  rejection.
- Monitoring is explicitly required before any later enforcement PR.

## Test Expectations

- Manual QA plus review of automated test coverage from tasks 04 and 06.

## Permission / Security Notes

- Enforcement is blocked on operational evidence, not just code
  readiness.

## Activity Logging Notes

- Review the structured warning/failure logs during report-only
  monitoring.

## Handoff Notes

- Any future enforcement PR must cite the monitoring window and confirm
  these QA checks stayed green.

## Local verification (2026-05-22)

Closeout review of the report-only rollout. Status remains
`shipped-with-gaps`; `CSRF_MODE` is unchanged at `"report-only"` (the code
union is `"report-only" | "enforce"`). Full detail is in the spec's
**Closeout verification (2026-05-22)** section.

- **Tests (all green):** `csrf.test.ts` 7/7; `auth.integration.test.ts`
  23/23 (bootstrap, rotation, logout-clear); dashboard `csrf.test.ts` +
  `urql-client.test.ts` 21/21.
- **Golden path / missing-invalid:** verified via the existing tests
  (matching token → 200; missing/invalid → 403 `CSRF_VALIDATION_FAILED`;
  exempt-surface narrow; report-only logs and allows). Live: `GET
  /auth/csrf` → 204; post-bootstrap authenticated mutations passed CSRF
  cleanly.
- **Telemetry:** no production sink locally. Report-only
  `auth.csrf_validation_failed` warnings (`enforced:false`) were observed
  only on anonymous pre-bootstrap `POST /graphql`. **Local evidence only —
  not the production monitoring gate.**

Two concrete blockers still gate the enforcement PR:

1. **Production monitoring evidence is unmet** (this task's own gate). No
   real-environment report-only window exists here. An open edge to resolve
   in that window: the anonymous `AppBootstrap` `POST /graphql` currently
   fires before `ensureCsrfBootstrap` completes (`App.tsx`, fire-and-forget)
   — harmless in report-only, but a 403 in enforce mode.
2. **The integration test harness is not enforcement-ready.**
   `apps/api/test/helpers/graphql.ts` never sends `rs_csrf` /
   `x-csrf-token`, and the prehandler is global, so flipping to `"enforce"`
   would 403 the entire authenticated integration suite. Enforcement
   requires updating the harness first (separate, larger change).
