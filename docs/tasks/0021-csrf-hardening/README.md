# 0021 CSRF Double-Submit Token Hardening Tasks

## Spec

[docs/specs/0021-csrf-hardening.md](../../specs/0021-csrf-hardening.md)
— Status: **shipped-with-gaps**.

> Audit (2026-05-21): bootstrap route, cookie helper, middleware,
> dashboard urql exchange + header attachment, and tests are all
> landed. `CSRF_MODE` remains `"report-only"` per the spec's rollout
> contract; the enforcing-mode flip described in §Rollout/Migration
> Notes is a deliberate follow-up. Status column below has been
> bulk-updated from `todo` to `shipped`.
>
> Closeout (2026-05-22): all locally verifiable CSRF behavior was
> re-verified and logged (tests green; golden path + missing/invalid
> proven; report-only telemetry observed locally only). Status stays
> `shipped-with-gaps` — the enforce flip is gated on (1) production
> monitoring evidence (unmet) and (2) the integration harness threading
> CSRF tokens (not yet done). See the spec's **Closeout verification
> (2026-05-22)** and [07-rollout-and-manual-qa.md](07-rollout-and-manual-qa.md).

This PR-A task update locks the implementation plan around these
decisions:

- `GET /auth/csrf` is the bootstrap endpoint.
- The dashboard must await bootstrap before anonymous
  `POST /graphql`.
- The initial exact unsafe-method exemption list is
  `/auth/refresh`, `/auth/logout`, and `/webhooks/stripe`.
- `EXEMPT_PREFIX_PATHS` exists but starts empty.
- `/auth/refresh` and `/auth/logout` stay origin-checked even though
  they are CSRF-exempt.
- OAuth GET routes are not added to unsafe-method exemptions.
- `CSRF_MODE` is a code-level constant and remains `"report-only"` in
  the first implementation PR.

## Overview

Spec 0021 introduces:

- a bootstrap `GET /auth/csrf` route that establishes the CSRF cookie
  before anonymous dashboard mutations;
- a non-HttpOnly `rs_csrf` cookie plus `X-CSRF-Token` header on
  unsafe requests;
- exact-match unsafe-method exemptions for `/auth/refresh`,
  `/auth/logout`, and `/webhooks/stripe`;
- report-only rollout first, with monitoring before any enforcement PR;
- offline-queue compatibility rules so future event-mode work does not
  persist credentials.

## Task Order

| # | Task file | Purpose | Dependencies | Status |
|---|-----------|---------|--------------|--------|
| 01 | [01-docs-amendments.md](01-docs-amendments.md) | Align docs with the approved target and rollout contract | spec approved | shipped |
| 02 | [02-backend-token-generator-and-cookie-lifecycle.md](02-backend-token-generator-and-cookie-lifecycle.md) | Add `GET /auth/csrf` and manage the `rs_csrf` cookie lifecycle | 01 | shipped |
| 03 | [03-backend-csrf-middleware-and-exempt-list.md](03-backend-csrf-middleware-and-exempt-list.md) | Add report-only middleware, exact exemptions, and origin-preserving checks | 02 | shipped |
| 04 | [04-backend-tests.md](04-backend-tests.md) | Cover bootstrap, cookie lifecycle, origin defense-in-depth, and webhook raw-body preservation | 02, 03 | shipped |
| 05 | [05-dashboard-urql-exchange-and-header.md](05-dashboard-urql-exchange-and-header.md) | Await bootstrap and attach `X-CSRF-Token` on unsafe dashboard requests | 03 | shipped |
| 06 | [06-dashboard-tests.md](06-dashboard-tests.md) | Test bootstrap sequencing, header attachment, and retry/report-only behavior | 05 | shipped |
| 07 | [07-rollout-and-manual-qa.md](07-rollout-and-manual-qa.md) | Document monitoring, manual QA, and the gate before any later enforcement PR | 04, 06 | shipped |

## Dependency Graph

```text
01 docs amendments
   └── 02 backend bootstrap + cookie lifecycle
         └── 03 backend middleware + exact exemptions
               ├── 04 backend tests
               └── 05 dashboard bootstrap + header
                     ├── 06 dashboard tests
                     └── 07 rollout + manual QA
```

## Suggested Implementation Sequence

1. Land **01** as docs-only alignment.
2. Land **02 + 03 + 04** as the first backend implementation PR with
   `CSRF_MODE = "report-only"`.
3. Land **05 + 06** as the dashboard implementation PR if it does not
   fit cleanly in the backend PR.
4. Land **07** with rollout notes, monitoring evidence, and manual QA.
5. Only after report-only monitoring is healthy should a follow-up PR
   consider enforcement.

Total: 7 tasks. The first implementation phase is explicitly
report-only; enforcement is a later PR, not part of this task set.

## Cross-Spec Dependencies

- **0018 Google OAuth** depends on keeping OAuth on safe `GET` routes
  without a broad `/auth/oauth/` exemption.
- **0020 Billing** depends on the exact `/webhooks/stripe` exemption and
  raw-body preservation for Stripe signature verification.
- **Future event-mode offline queue work** inherits the compatibility
  rules documented in task 01.

## Out of Scope

- `SameSite=Strict` experiments.
- Removing origin validation.
- Broad prefix-based OAuth exemptions.
- Environment-variable rollout switches for CSRF mode.
- Offline queue implementation details.

## Completion Checklist

- [ ] Spec status is `approved` and task instructions match the locked
      decisions.
- [ ] `GET /auth/csrf` is treated as the dashboard bootstrap contract.
- [ ] The exact unsafe-method exemption list is `/auth/refresh`,
      `/auth/logout`, and `/webhooks/stripe`.
- [ ] `EXEMPT_PREFIX_PATHS` exists and is initially empty.
- [ ] `/auth/refresh` and `/auth/logout` remain origin-checked.
- [ ] Stripe webhook raw-body preservation remains explicit.
- [ ] Dashboard bootstrap waits for `GET /auth/csrf` before anonymous
      `POST /graphql`.
- [ ] `CSRF_MODE` stays a code-level `"report-only"` constant in the
      first implementation PR.
- [ ] Monitoring and manual QA are required before any later
      enforcement PR.
