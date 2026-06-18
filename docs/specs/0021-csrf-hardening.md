# CSRF Double-Submit Token Hardening

## Status

shipped-with-gaps

The CSRF double-submit token plumbing has landed on `main` and runs in
report-only mode as designed (`CSRF_MODE = "report-only"`). Backend
middleware, the `/auth/csrf` bootstrap route, and the dashboard urql
exchange/header attachment are all live, with co-located tests on both
sides. The remaining work — flipping `CSRF_MODE` to enforcing per the
rollout plan in §Rollout/Migration Notes — is intentionally deferred to
a follow-up change rather than missing.

## Audit notes (2026-05-21)

- Final status: `shipped-with-gaps`.
- Evidence:
  - Backend middleware
    [apps/api/src/app/security/csrf.ts](../../apps/api/src/app/security/csrf.ts)
    with `CSRF_MODE` constant, exempt-path handling, and
    `CSRF_VALIDATION_FAILED` failure code, plus co-located
    `csrf.test.ts`.
  - Bootstrap route
    `apps/api/src/modules/auth/routes/csrf.ts` registered in
    `routes.ts`.
  - Dashboard helper
    [apps/dashboard/src/lib/csrf.ts](../../apps/dashboard/src/lib/csrf.ts)
    with `CSRF_COOKIE_NAME`/`CSRF_HEADER_NAME` and `csrf.test.ts`.
  - Urql client wires bootstrap fetch + header attachment
    (`apps/dashboard/src/lib/urql-client.ts`) with
    `urql-client.test.ts`.
- Remaining gaps: `CSRF_MODE` remains `"report-only"` by design. Per the
  **WP-11 update (2026-06-18)** below, the integration-harness and
  unsubscribe-exemption prerequisites are now cleared (plus a dashboard
  `csrfRetryExchange` re-bootstrap/replay); the enforce-mode flip is gated only on
  blocker 1 (the production report-only monitoring window) and coordination with the
  dashboard-CSP task (WP-27). The 2026-05-22 closeout below predates that update.

## Closeout verification (2026-05-22)

Status stays `shipped-with-gaps`. All locally verifiable behavior was
exercised and logged; the enforce-mode flip is **not** performed because
its two prerequisites are unmet (below). The code constant is unchanged:
`apps/api/src/app/security/csrf.ts` declares
`export const CSRF_MODE: "report-only" | "enforce" = "report-only";`
(the literals are `"report-only"` and `"enforce"`).

### CSRF tests (commands + results)

- `pnpm --filter @runsheet/api exec vitest run --config vitest.config.ts
  src/app/security/csrf.test.ts` → **7/7**.
- `pnpm --filter @runsheet/api exec vitest run --config
  vitest.integration.config.ts src/modules/auth/auth.integration.test.ts`
  → **23/23** (bootstrap sets `rs_csrf`; idempotent re-fetch;
  login/register/refresh rotation; logout clears).
- `pnpm --filter @runsheet/dashboard exec vitest run --config
  vitest.config.ts src/lib/csrf.test.ts src/lib/urql-client.test.ts` →
  **21/21**.

### Golden path + missing/invalid behavior (proven by existing tests)

| Leg | Proof |
| --- | --- |
| Bootstrap `GET /auth/csrf` issues `rs_csrf` | `auth.integration.test.ts`; dashboard `csrf.test.ts` (`ensureCsrfBootstrap`). Live: `GET /auth/csrf` → `204`, cookie set. |
| Authenticated mutation carries `X-CSRF-Token` | dashboard `csrf.test.ts` (`addCsrfHeaderToOperation`), wired at `urql-client.ts` + `App.tsx`. Live: post-bootstrap mutations passed CSRF cleanly. |
| Matching token accepted (enforce) | `csrf.test.ts` "enforces matching cookie and header" → `200`. |
| Missing/invalid token rejected (enforce) | `csrf.test.ts` → `403` `CSRF_VALIDATION_FAILED`. |
| Exempt routes work; `/auth/csrf` + OAuth POST not exempt | `csrf.test.ts` "keeps the exemption surface narrow". |
| Report-only logs and allows through | `csrf.test.ts` "logs report-only failures and allows the request through" (`enforced:false`). |

### Telemetry (local evidence only — NOT the rollout gate)

No production telemetry sink exists in this environment. Locally,
report-only emits `request.log.warn({event:"auth.csrf_validation_failed",
enforced:false, …})` (`csrf.ts`). While driving the live dashboard, those
warnings appeared only on **anonymous, pre-bootstrap** `POST /graphql`
requests (`has_cookie:false`); once `ensureCsrfBootstrap` had run and the
user authenticated, legitimate mutations carried a matching token and
produced no warnings. This is **local supporting evidence only** and does
**not** satisfy the production monitoring requirement.

Note: the initial anonymous `AppBootstrap` query is sent as `POST /graphql`
and currently fires before the CSRF cookie is established (`App.tsx` calls
`ensureCsrfBootstrap` fire-and-forget, not awaited). In report-only this is
a logged warning; **in enforce mode those pre-bootstrap requests would be
rejected with 403** until the bootstrap sequencing is awaited. This is
exactly the kind of edge the report-only monitoring window exists to
catch, and it reinforces blocker 1.

### Concrete blockers gating the enforce flip

1. **Production monitoring evidence is unmet.** Task 07's rollout contract
   requires a report-only window in a real environment showing the
   dashboard consistently bootstraps via `GET /auth/csrf` and sends
   matching headers before enforcement. No such telemetry exists here, and
   the local observation above is not a substitute. The pre-bootstrap
   `AppBootstrap` POST noted above is an open question the monitoring
   window must resolve before flipping.
2. **The integration test harness is not enforcement-ready.**
   `apps/api/test/helpers/graphql.ts` (`injectGraphQL` /
   `registerGraphQLUser`) threads only `rs_access` / `rs_refresh`, never
   `rs_csrf` / `x-csrf-token`. The CSRF prehandler is global
   (`build-app.ts`, using the module `CSRF_MODE`), so flipping to
   `"enforce"` would `403` every authenticated `POST /graphql` in the
   integration suite. Flipping therefore requires first updating the
   harness to thread a matching cookie/header (and auditing all
   `app.inject` POST sites) — a separate, larger change beyond this
   closeout's scope.

When both are resolved, the flip itself is the one-line constant change to
`"enforce"` plus the harness update; the enforce-mode behavior is already
proven by `csrf.test.ts`.

### WP-11 update (2026-06-18) — enforce prerequisites cleared

`CSRF_MODE` stays `"report-only"` (the flip remains deferred, gated only on
blocker 1's production monitoring window). The remaining prerequisites are now in
place:

- **Blocker 2 resolved.** `apps/api/test/helpers/graphql.ts` `registerGraphQLUser`
  now threads `rs_csrf` in the cookie and a matching `x-csrf-token` header via
  `AuthHeaders`, so the authenticated integration suite passes under enforce. The
  full `apps/api` integration suite is green with the threading in place.
- **Unsubscribe exemption (a latent third blocker).** `POST /email/unsubscribe`
  is authenticated by its own signed token and is reached from an email client
  with no dashboard CSRF cookie/header, so it would `403` under enforce. It is now
  in `EXEMPT_EXACT_PATHS` (origin allow-list still applies). `csrf.test.ts` covers
  the exemption.
- **Report-only metric.** The prehandler emits a dedicated info-level
  `auth.csrf_report_only_failure` event (privacy-safe fields only) alongside the
  existing debug line, so the report-only window is observable for blocker 1.
- **Pre-bootstrap edge self-heals.** A `CSRF_VALIDATION_FAILED` 403 is now handled
  by `csrfRetryExchange` (dashboard), which re-bootstraps the token via
  `ensureCsrfBootstrap` and replays the operation once (a context flag prevents
  looping), independent of the session-recovery path. This covers the
  anonymous pre-bootstrap `AppBootstrap` POST noted above.

## Context

The dashboard ↔ API protocol currently relies on origin allow-list
checks (`env.dashboardOrigins`) and `SameSite=Lax` cookies as the only
browser-side CSRF protection for unsafe HTTP methods. The relevant gap
is documented in [docs/dev/auth.md](../dev/auth.md), and the dashboard
still carries an explicit TODO in
[apps/dashboard/src/lib/urql-client.ts](../../apps/dashboard/src/lib/urql-client.ts).

Current code already proves a few important constraints that this spec
must preserve:

- `POST /auth/refresh` uses the signed `rs_refresh` cookie and is
  already a REST endpoint outside GraphQL.
- `POST /auth/logout` is intentionally idempotent and must stay
  available even when the caller's CSRF cookie is stale or missing.
- Google OAuth routes are `GET /auth/oauth/google/start` and
  `GET /auth/oauth/google/callback`, so they do not need unsafe-method
  exemptions.
- Stripe webhooks depend on raw request-body preservation for signature
  verification, so the CSRF layer must not consume or mutate the body.

Origin-based protection is useful defense-in-depth, but it is not a
complete browser CSRF defense for unsafe requests. This spec adds a
double-submit token model that works for the dashboard's GraphQL and
REST flows while preserving narrow, explicit exemptions for routes that
validate intent another way.

Affected personas: every dashboard user and every API maintainer. This
is transport security only; there is no intended product-surface change.

## Goals

- Add a CSRF double-submit token model for same-origin unsafe API
  requests.
- Introduce `GET /auth/csrf` as the bootstrap endpoint that ensures the
  browser has a CSRF cookie before any anonymous dashboard
  `POST /graphql`.
- Require the dashboard bootstrap flow to await `GET /auth/csrf` before
  anonymous GraphQL mutations such as `login` and `register`.
- Preserve origin validation on unsafe methods as defense-in-depth,
  including for CSRF-exempt routes.
- Keep the exemption list small, exact, and auditable.
- Keep rollout report-only in the first implementation PR via a
  code-level constant, not an env var.
- Document offline-queue compatibility so future event-mode work does
  not persist CSRF or session credentials.

## Non-Goals / Out of Scope

- `SameSite=Strict` experiments. `SameSite=Lax` remains the cookie
  policy.
- Removing origin validation.
- Adding OAuth GET routes to the unsafe-method exemption list.
- Adding `/auth/csrf` to unsafe-method exemptions. It is a safe `GET`
  endpoint and does not need one.
- Adding a broad `/auth/oauth/` runtime prefix exemption.
- Making CSRF rollout mode environment-configurable in this PR.
- Offline queue implementation details such as IndexedDB, service
  workers, or sync UI.
- WebSocket/SSE CSRF. No real-time transport exists today.

## Product Docs Consulted

- [docs/README.md](../README.md)
- [docs/dev/auth.md](../dev/auth.md)
- [docs/dev/operating-manual.md](../dev/operating-manual.md)

## Domain Docs Consulted

- Not applicable. This is transport security, not domain behavior.

## Decisions Applied

- **Bootstrap endpoint.** `GET /auth/csrf` is the canonical bootstrap
  endpoint. The dashboard must await it before any anonymous
  `POST /graphql`.
- **Token transport.** The browser stores `rs_csrf` in a non-HttpOnly
  cookie and echoes it in the `X-CSRF-Token` header on unsafe requests
  that are not exempt.
- **Cookie lifecycle.** `GET /auth/csrf` establishes the token for
  anonymous flows. Auth establishment / rotation continues to issue a
  fresh CSRF token on login and refresh. Logout clears it.
- **Unsafe-method exemptions.** The initial exact exemption list is:
  - `/auth/refresh`
  - `/auth/logout`
  - `/webhooks/stripe`
- **Prefix exemptions.** `EXEMPT_PREFIX_PATHS` exists for future use
  but is initially empty.
- **No OAuth exemptions.** OAuth routes stay out of the unsafe-method
  exemption list because they are `GET` routes. There is no
  `/auth/oauth/` prefix exemption.
- **`/auth/refresh` defense-in-depth.** It is CSRF-exempt for
  availability but still requires the origin allow-list and the signed
  refresh cookie.
- **`/auth/logout` defense-in-depth.** It is CSRF-exempt for
  availability but remains origin-checked.
- **Webhook preservation.** `/webhooks/stripe` is exempt from the CSRF
  cookie/header match, but the CSRF layer must preserve the raw body so
  Stripe signature verification still works.
- **Rollout mode.** `CSRF_MODE` is a code-level constant, not an env
  var. It remains `"report-only"` in the first implementation PR.
- **Failure mode.** In enforce mode, missing or mismatched tokens on a
  non-exempt unsafe request return HTTP 403 with
  `CSRF_VALIDATION_FAILED`. In report-only mode the server logs a
  warning instead of blocking.
- **No new permission keys.** This is transport security only.

## Offline / queued requests compatibility

CSRF protection applies at request-send time, not at action-creation
time. Future offline queue systems must follow these rules:

- Do not persist CSRF tokens, access tokens, refresh tokens, or auth
  cookies in queued payloads.
- Persist only the user intent, payload, a client-generated idempotency
  key, and local metadata.
- On reconnect, the normal API client attaches the current CSRF header
  and cookies at send time.
- If auth refresh is needed, refresh first. Queued actions are not
  discarded merely because auth needs renewal.
- Use server-side idempotency keys so replay cannot double-apply
  check-ins or other state changes.

IndexedDB, service-worker retry, sync-status UI, and other queue UX are
explicitly out of scope for 0021.

## Data Model Changes

None.

## API or Handler Changes

No GraphQL SDL changes.

### Server

- Add `GET /auth/csrf`, which ensures the browser has a valid
  `rs_csrf` cookie before the dashboard sends anonymous unsafe
  requests.
- Set or rotate `rs_csrf` on login and refresh, and clear it on
  logout.
- Install CSRF middleware for unsafe methods (`POST`, `PUT`, `PATCH`,
  `DELETE`) that:
  - skips exact matches from `EXEMPT_PATHS`;
  - skips prefix matches from `EXEMPT_PREFIX_PATHS` when that list is
    later populated;
  - preserves the existing origin allow-list regardless of exemption;
  - does not read or alter the Stripe webhook raw body.
- Keep `/auth/csrf` out of the unsafe-method exemption lists.

### Dashboard

- The app bootstrap flow must await `GET /auth/csrf` before anonymous
  `POST /graphql`.
- The urql client reads `rs_csrf` and attaches `X-CSRF-Token` on
  unsafe GraphQL/REST requests that need it.
- The existing TODO in `urql-client.ts` is removed when implementation
  lands.

### GraphQL surface

- No SDL changes. The CSRF layer stays below GraphQL transport.

### REST surface

- `GET /auth/csrf` is the new bootstrap route.
- `POST /auth/refresh` and `POST /auth/logout` are exact CSRF-exempt
  routes, but they remain origin-checked.
- `POST /webhooks/stripe` is exact-match exempt for Stripe signature
  verification.

## Permissions

No new permission catalog entries.

## Activity Log

No `activity_log` rows. Structured logging only:

- `auth.csrf_validation_failed` with `path`, `method`, `user_id` when
  known, `request_ip`, and the active `csrf_mode`.

## File Handling, If Relevant

Not applicable.

## Token/Code Handling

- CSRF token: random 32 bytes, base64url-encoded.
- Cookie name: `rs_csrf`.
- Cookie attributes: `SameSite=Lax`, `Secure` in production, `Path=/`,
  not `HttpOnly`.
- The token is not persisted server-side; trust comes from the
  cookie/header match plus origin validation.

## Validation Rules

- Unsafe non-exempt requests must send `X-CSRF-Token` and it must match
  `rs_csrf`.
- Missing cookie or header is a CSRF validation failure.
- Exact exemptions are limited to `/auth/refresh`, `/auth/logout`, and
  `/webhooks/stripe`.
- `EXEMPT_PREFIX_PATHS` is empty in this spec revision.
- OAuth GET routes and `/auth/csrf` are not unsafe-method exemptions.

## State Transitions

No new state machine. `rs_csrf` is established by `GET /auth/csrf`,
rotated on login/refresh, and cleared on logout.

## UI Notes

No intentional user-visible UI redesign. The only behavior change is
transport sequencing:

- a fresh dashboard load waits for `GET /auth/csrf` before anonymous
  `POST /graphql`;
- report-only mode logs warnings instead of blocking while the rollout
  is monitored;
- enforce mode will eventually turn those warnings into 403s.

## Test Plan

Backend integration:

- `GET /auth/csrf` sets `rs_csrf` with the documented cookie
  attributes.
- Successful login sets or rotates `rs_csrf`.
- Successful refresh rotates `rs_csrf`.
- Logout clears `rs_csrf`.
- `POST /graphql` with a matching header succeeds.
- `POST /graphql` with a missing or mismatched header emits the CSRF
  warning in report-only mode and returns 403 in enforce mode.
- `POST /auth/refresh` is exempt from the token match but still rejects
  a bad `Origin`.
- `POST /auth/logout` is exempt from the token match but still obeys
  origin checks.
- `POST /webhooks/stripe` stays CSRF-exempt and Stripe raw-body
  verification still receives the original body.
- Safe methods remain ungated.

Dashboard unit/integration:

- Fresh bootstrap waits for `GET /auth/csrf` before anonymous
  `POST /graphql`.
- The client attaches `X-CSRF-Token` on unsafe requests after
  bootstrap.
- Report-only warnings do not dead-end the user during rollout.

Manual QA notes:

- Fresh dashboard load waits for `GET /auth/csrf` before
  `POST /graphql`.
- Verify `rs_csrf` cookie attributes.
- Verify login and refresh token rotation behavior.
- Verify `POST /graphql` carries a matching `X-CSRF-Token` header.
- Verify report-only warnings are emitted while `CSRF_MODE` remains
  `"report-only"`.
- Verify logout remains available.
- Verify webhook exemption still allows Stripe signature handling.
- Verify a bad `Origin` on `POST /auth/refresh` is rejected.
- Verify monitoring is in place before PR-B switches enforcement.

## Acceptance Criteria

1. Spec status is `approved` and the task directory matches the locked
   decisions in this document.
2. `GET /auth/csrf` is the documented bootstrap endpoint, and the
   dashboard bootstrap is required to await it before anonymous
   `POST /graphql`.
3. The exact unsafe-method exemption list is `/auth/refresh`,
   `/auth/logout`, and `/webhooks/stripe`; `EXEMPT_PREFIX_PATHS`
   exists but is initially empty.
4. `/auth/refresh` and `/auth/logout` are documented as CSRF-exempt but
   still origin-checked defense-in-depth routes.
5. `/auth/csrf` is not added to unsafe-method exemptions, and OAuth GET
   routes are not added to unsafe-method exemptions or covered by a
   `/auth/oauth/` prefix exemption.
6. The rollout plan documents `CSRF_MODE` as a code-level constant that
   remains `"report-only"` in the first implementation PR.
7. The task set preserves webhook raw-body requirements, awaited
   dashboard bootstrap sequencing, and monitoring/QA expectations.
8. No new permission keys or domain-model changes are introduced.

## Rollout / Migration Notes

- No data migration.
- PR-A is docs/spec/task alignment only.
- PR-B begins implementation with `CSRF_MODE = "report-only"` in code.
- Monitoring must show the dashboard is consistently bootstrapping via
  `GET /auth/csrf` and sending matching headers before any later PR
  flips enforcement.
- Cross-spec coordination:
  - 0018 Google OAuth relies on the absence of a broad OAuth exemption;
    its routes remain safe `GET`s.
  - 0020 Billing relies on the exact `/webhooks/stripe` exemption and
    raw-body preservation.
