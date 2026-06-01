# 11. Backend CSP plugin + Stripe allowlist

## Goal

Enable a Content Security Policy header on dashboard responses.
**`js.stripe.com` is NOT required in the MVP CSP allowlist** —
MVP uses Stripe Checkout (`https://checkout.stripe.com`) and
Customer Portal (`https://billing.stripe.com`) via top-level
navigation only, which does not require CSP entries. This task
ships the CSP plugin and the first-party + 0018 OAuth allowlist;
Stripe-specific CSP entries (`js.stripe.com`, `api.stripe.com`,
`hooks.stripe.com`) are added by a future spec only if Stripe
Elements or Stripe.js is later embedded in the dashboard.

## Dependencies

- Task 05 (Stripe SDK install).
- Coordinate with 0018 OAuth which also enables CSP. Whichever
  spec ships first owns the initial CSP plugin install; the other
  adds its origins to the allowlist.

## Scope

### Install or extend the Helmet CSP plugin

The current dashboard ships without CSP (per
[docs/dev/auth.md](../../dev/auth.md) "No CSP"). This task:

- Installs `@fastify/helmet` (or extends the existing Helmet plugin
  config if 0018 already installed it).
- Enables CSP with a `contentSecurityPolicy` config that:
  - Defaults `default-src 'self'`.
  - `script-src 'self' 'unsafe-inline'` (the `'unsafe-inline'` is
    required for the dashboard's existing inline runtime; we
    accept it as a known limitation rather than re-engineering
    the bootstrap to use nonce or hash). **No `js.stripe.com`
    entry in MVP.**
  - `frame-src 'self'` (no Stripe frames in MVP — Checkout and
    Portal are top-level navigations).
  - `connect-src 'self'`. **No `api.stripe.com`** — the dashboard
    does not call the Stripe API directly. Stripe API calls are
    server-side only.
  - `img-src 'self' data: https:` (general permissiveness for
    user-uploaded images and avatars).
  - `style-src 'self' 'unsafe-inline'` (UI library inline styles).
  - `font-src 'self' data:`.
- **For 0018 coordination**: if 0018 ships first, this task adds
  `accounts.google.com` to the allowlist (`script-src`,
  `frame-src`, `connect-src` as appropriate). If 0020 ships first,
  0018's task 11-equivalent adds the Google origins.
- **Stripe Elements / Stripe.js (future)**: a future spec that
  introduces embedded Stripe Elements or Stripe.js will add
  `https://js.stripe.com` (script-src + frame-src),
  `https://api.stripe.com` (connect-src), and
  `https://hooks.stripe.com` (frame-src). Document the future
  hook so the change is small.

### Phased rollout

Use the standard Helmet CSP rollout pattern:

1. **Report-only mode** in staging / production for one release:
   `Content-Security-Policy-Report-Only` header, monitor violations
   for a week.
2. **Enforce mode** in the subsequent release.

In test/dev environments, enforce immediately.

### Document

- Update `docs/dev/auth.md` "No CSP" entry: replace with a
  reference to this task / the CSP config file.

## Non-scope

- Reworking the dashboard bootstrap to remove `'unsafe-inline'`
  (deferred; would require non-trivial Vite config + index.html
  changes).
- CSP for the email-preview app or other secondary surfaces.
- HSTS, frame-options, and other Helmet options beyond CSP (leave
  any pre-existing config in place).

## Implementation Notes

- The CSP applies to the dashboard's served HTML responses. API
  responses (JSON / GraphQL) are not affected.
- The `report-only` header collects violations to a logging endpoint
  (no new endpoint; reuse the existing structured-log surface in
  the dashboard).
- Document in the PR description that the report-only period must
  precede the enforce-mode switch.
- The CSP config is environment-aware: dev/test enforce
  immediately; staging/production go through report-only first
  (env-controlled).
- For coordination with 0018: if 0018's task ships the CSP plugin,
  this task simply extends the allowlist. If 0020 ships first,
  this task installs the plugin and 0018's task extends. Either
  way, both specs must finalize the allowlist together before
  enforce-mode flips.

## Likely Files / Modules

- `apps/api/package.json` (`@fastify/helmet` if not yet present)
- `apps/api/src/app/build-app.ts` (Helmet registration with CSP
  config)
- `apps/api/src/app/security/csp-config.ts` (new — the CSP rules)
- `apps/api/.env.example` (env var: `CSP_MODE` =
  `report-only` / `enforce`)
- `docs/dev/auth.md` (update the "No CSP" note)

## Acceptance Criteria

- Helmet CSP plugin is registered.
- CSP config defines first-party + 0018 OAuth allowlist only.
- **`js.stripe.com`, `api.stripe.com`, `hooks.stripe.com` are NOT
  in the MVP CSP allowlist.** A future spec adds them only if
  embedded Stripe Elements / Stripe.js ships.
- In dev/test, CSP is enforced.
- In staging/prod, CSP defaults to report-only via env var;
  switching to enforce is a one-line config change.
- Dashboard renders correctly with CSP enforced. Stripe Checkout
  and Customer Portal load via top-level navigation without CSP
  violations.
- `docs/dev/auth.md` no longer claims "No CSP".

## Test Expectations

- Manual: load the dashboard with CSP enforced; verify no console
  CSP violations.
- Manual: trigger Stripe Checkout (top-level navigation to
  `checkout.stripe.com`) and Customer Portal (top-level
  navigation to `billing.stripe.com`) flows; verify both load
  without CSP violations.
- Backend smoke test: assert the CSP header is set on a dashboard
  HTML response.

## Permission / Security Notes

- The `'unsafe-inline'` directive is a known limitation. The
  short-term mitigation is everything else in the CSP locks down
  external script loading; the long-term goal (out of scope) is to
  rework the dashboard bootstrap.
- Because MVP never embeds Stripe iframes or loads `js.stripe.com`,
  the CSP surface is smaller. Adding Stripe origins is gated on a
  future embedded-Stripe spec.

## Activity Logging Notes

- N/A.

## Handoff Notes

- 0018 OAuth task 11-equivalent extends this CSP config with
  Google origins.
- A future spec that introduces embedded Stripe Elements / Stripe.js
  extends this CSP config with `https://js.stripe.com`,
  `https://api.stripe.com`, and `https://hooks.stripe.com` per the
  scope note above.
- Future hardening to remove `'unsafe-inline'` is a separate
  follow-up.
