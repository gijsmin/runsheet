# 03. Public REST endpoints, CORS/CSRF, and rate limits

## Objective

Mount the portal's public transport: the `POST /external/order/*` route set (key in the JSON body
only), security headers, exact-path CORS delegation to `externalOrigins` with `credentials: false`,
CSRF-exempt + origin-check carve-outs, and four rate-limit buckets including a write budget — all
mirroring the shipped briefing endpoint, without touching the dashboard cookie-CORS surface.

## Source files & docs

- Spec §Transport and Endpoints (endpoint list — authoritative), §Rate Limiting / Abuse Controls
  (bucket names + defaults), D2.
- [`apps/api/src/modules/briefing/routes/resolve.ts`](../../../apps/api/src/modules/briefing/routes/resolve.ts) — the public-endpoint pattern end to end (body key, uniform failures, buckets, headers).
- [`apps/api/src/core/http/routes.ts`](../../../apps/api/src/core/http/routes.ts) — route-plugin registration (like `briefingRoutes`).
- [`apps/api/src/core/http/rate-limit.ts`](../../../apps/api/src/core/http/rate-limit.ts) — `app.createRateLimit`.
- [`apps/api/src/app/build-app.ts`](../../../apps/api/src/app/build-app.ts) + [`apps/api/src/app/config/origins.ts`](../../../apps/api/src/app/config/origins.ts) — per-path CORS delegation to `externalOrigins`.
- [`apps/api/src/app/security/csrf.ts`](../../../apps/api/src/app/security/csrf.ts) — CSRF-exempt exact-path list + origin-check carve-outs.

## Scope

1. **Routes** (new module routes dir, registered like `briefingRoutes`), all `POST`, key **only** in
   the JSON body — never path or query:
   - `POST /external/order/resolve` — `{ key }` → `{ state: 'ok', portal, template }` |
     `{ state: 'closed' | 'declined' | 'readOnly' … }` | `{ state: 'unavailable' }` |
     `429 { code: 'RATE_LIMITED' }`. Calls 02's resolution; `ok` embeds 04's view model + resolved
     template.
   - `POST /external/order/attendee/create` · `/attendee/update` · `/attendee/remove` — `{ key, … }`
     (behavior in 05).
   - `POST /external/order/item-request/set` — `{ key, itemId, eventDateId?, scope, attendeeId?,
     quantity }` (behavior in 06).
   - `POST /external/order/submit` — `{ key }` (behavior in 07).
   This task ships the transport shells (parse body → buckets → resolve scope → delegate) with
   05/06/07 plugging in their handlers.
2. **Uniform failure + headers:** missing/malformed body, wrong content-type, or any internal error
   collapses to the same `{ state: 'unavailable' }` — no distinct shapes, no 500s with internals.
   Responses: `Cache-Control: no-store`, `Referrer-Policy: no-referrer` (+ `Vary: Origin` per the
   briefing precedent). A key found in path or query is ignored/rejected as unavailable.
3. **Rate-limit buckets** (constants in the module; env overrides; fail-fast on invalid config;
   mirror the briefing wiring):
   - `ORDER_PORTAL_IP_RATE_LIMIT_PER_MINUTE` (default 60) — all portal endpoints, per IP.
   - `ORDER_PORTAL_ORDER_RATE_LIMIT_PER_MINUTE` (default 30) — post-resolve, keyed on the non-secret
     order id.
   - `ORDER_PORTAL_INVALID_KEY_ATTEMPTS_PER_IP_PER_HOUR` (default 60) — enumeration brake, counted
     **pre-lookup**.
   - `ORDER_PORTAL_WRITE_RATE_LIMIT_PER_MINUTE` (default 20/order) — write endpoints only
     (create/update/remove/set/submit): a shared write-capable key gets a bounded write budget.
   Limit responses are enumeration-safe (`RATE_LIMITED` only).
4. **Mounting security:** exact-path CORS delegation for the `/external/order/*` set to
   `externalOrigins` (`credentials: false`, `POST, OPTIONS`, `content-type` only); CSRF-exempt list +
   origin-check carve-outs extended with the exact paths — the same three touchpoints the briefing
   route uses in `build-app.ts`/`csrf.ts`. **Dashboard cookie CORS is never broadened**; GraphQL is
   not exposed to the portal.

## Out of scope

- Business behavior of the write endpoints (05/06/07) and the resolve payload contents (02/04).
- Log-redaction configuration and the leakage/abuse test suites (09 — this task wires transport; 09
  proves it).
- The `apps/external` client (08).

## Implementation notes

- Concurrency safety for allocation is the per-order advisory lock (0032 task 06), **not** the rate
  limit — the write budget is abuse control only.
- Keep handlers small and total (briefing precedent): parse → buckets → resolve → delegate → respond;
  one catch mapping everything to `unavailable`.
- The invalid-key bucket counts before any lookup success can be inferred, so probing regenerated
  keys cannot distinguish outcomes by rate-limit behavior.

## Acceptance criteria

- [ ] All six endpoints mounted, `POST`-only, body-only key; path/query keys never reach resolution.
- [ ] Uniform `unavailable` for malformed bodies and internal failures; headers present on every
      response.
- [ ] All four buckets enforce at configured thresholds with env overrides and fail-fast invalid
      config; write budget applies only to the five write endpoints.
- [ ] Preflight + simple CORS pass for `externalOrigins` without credentials; every other origin
      rejected; dashboard CORS/CSRF config byte-identical for non-portal paths.
- [ ] The exact paths appear in the CSRF-exempt + origin-check carve-out lists; no wildcard
      exemptions.

## Tests

- **Integration:** per-endpoint smoke through the shells; four buckets trip at thresholds with
  enumeration-safe 429s; malformed-body matrix → uniform payload; headers asserted; CORS matrix
  (external origin ok, dashboard origin + random origin rejected, credentials never allowed); CSRF
  preHandler skipped for these exact paths and still active for dashboard routes.
- **Unit:** bucket-config parsing (defaults, overrides, fail-fast).

## Dependencies & order

- **Depends on:** 02 (resolution + scope guard). **Blocks:** 05, 06, 07, 08, 09.

## Safety checks

- `credentials: false` on the portal CORS delegation is non-negotiable — the portal is cookieless by
  design; no ambient-auth surface.
- No CSRF exemption wider than the exact `/external/order/*` paths.
- Enumeration safety is a property of every failure path in this task, including rate-limit and
  parse errors.
