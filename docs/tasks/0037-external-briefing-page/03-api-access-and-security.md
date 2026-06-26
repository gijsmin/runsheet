# 03. API access and security

## Objective

Expose the briefing page to external attendees through a single public, unauthenticated endpoint
`POST /external/briefing/resolve` that reads the **external access key from the JSON body** (`{ key }`),
resolves it enumeration-safely to a bounded attendee context, and returns a render model — failing
**closed** to a generic "unavailable" for every error, with rate-limit buckets, security headers, and an
own-origin carve-out that never broadens dashboard CORS.

## Source files & docs

- [`apps/api/src/modules/email/routes/unsubscribe.ts`](../../../apps/api/src/modules/email/routes/unsubscribe.ts)
  — **the public REST route to model** (`app.createRateLimit`, format-check-before-DB, content-typed
  reply, 429 on limit).
- [`apps/api/src/modules/invitations/queries/invitation-by-token.ts`](../../../apps/api/src/modules/invitations/queries/invitation-by-token.ts)
  — **the enumeration-safe resolution shape to mirror** for `resolveBriefingContext` (the lookup here is
  a **direct** indexed read by `access_key`, no hashing/secret).
- [`apps/api/src/core/http/routes.ts`](../../../apps/api/src/core/http/routes.ts) — where route plugins
  register.
- [`apps/api/src/app/build-app.ts`](../../../apps/api/src/app/build-app.ts) — rate-limit plugin + the
  `onRequest` origin hook (add the briefing own-origin carve-out here; ensure the dashboard CSRF
  preHandler does **not** apply to this public cookieless route).
- [`apps/api/src/app/config/dashboard.ts`](../../../apps/api/src/app/config/dashboard.ts) — CORS/origin
  config pattern (add a **separate** external-origin config; do **not** add to `DASHBOARD_ORIGIN`).
- Spec §"Access Model" (the `resolveBriefingContext` pseudocode), §"API or Handler Changes" (4, 5),
  §"Fallback / Failure Behavior" (the failure matrix), §"Security & Privacy".

## Scope

1. **`resolveBriefingContext(repos, rawKey)`** (mirror `invitation-by-token.ts`'s enumeration-safe
   shape), returning either a bounded context `{ attendeeId, eventId, workspaceId, guestlistId }` or
   `UNAVAILABLE`:
   - `if !isAccessKeyFormat(rawKey) → UNAVAILABLE` (pre-DB; counts in the invalid bucket).
   - `findByAccessKey(rawKey)` (direct indexed lookup); null / `deletedAt` /
     status ∈ {pending, declined} → `UNAVAILABLE`.
   - event missing / `deletedAt` / `status === 'archived'` → `UNAVAILABLE`.
   - workspace missing / `deactivatedAt` → `UNAVAILABLE`.
   - on success: `touchExternalAccess(attendeeId)` (task 02), then return the bounded context.
   - The resolved scope **never** satisfies `requireAuth`. No `TOKEN_SECRET`/hash is involved.
2. **Public `POST /external/briefing/resolve`** Fastify route (dedicated, modeled on `unsubscribe.ts`):
   - Read the access key from the **JSON body** `{ key }` — **never** a query param, and **preferably
     not** a path param.
   - `200 { state: 'ok', model }` | `200 { state: 'unavailable' }` | `200 { state: 'no_template' }`
     (enumeration-safe) | `429 { code: 'RATE_LIMITED' }`.
   - A **missing/malformed body** (absent `key`, non-string, wrong format, wrong content-type) collapses
     to the **same** `200 { state: 'unavailable' }` — no distinct error shape, no oracle.
   - Any unhandled error / key-generation / internal failure **fails closed** to
     `200 { state: 'unavailable' }` — never a 500 with a stack, never a bypass.
   - Response headers: `Cache-Control: no-store`, `Referrer-Policy: no-referrer`, `Vary: Origin`.
   - (`state: 'ok'` builds the model via task 04's render pipeline; `no_template` comes from the
     resolution seam in task 04. This task owns the transport + access; it calls into 04's builder.)
3. **Rate-limit buckets** (mirror 0033), counted **pre-lookup**, via `app.createRateLimit`:
   - per-IP `BRIEFING_IP_RATE_LIMIT_PER_MINUTE` (~60),
   - per access key (post-resolve, per attendee) `BRIEFING_KEY_RATE_LIMIT_PER_MINUTE` (~30),
   - invalid-key per IP/hour `BRIEFING_INVALID_KEY_ATTEMPTS_PER_IP_PER_HOUR` (~60).
   Limit responses are enumeration-safe (`RATE_LIMITED` only).
4. **Own-origin carve-out** in `build-app.ts` `onRequest`: allow the `external.runsheet.events` origin to
   reach `POST /external/briefing/resolve` **without** touching dashboard CSRF/cookie CORS and
   **without** adding it to `DASHBOARD_ORIGIN`. The route is public and cookieless (a bearer key in the
   body → no ambient-auth CSRF surface), so it must be exempt from the dashboard CSRF preHandler. Add an
   external-origin env/config (e.g. `EXTERNAL_ORIGIN`) consumed only by this carve-out.
5. **Observability redaction (best-effort):** do **not** log the full access key; the request-body
   `key` is **redacted by default** in structured logs, and app logs use a short non-secret diagnostic
   reference (the resolved `attendeeId`, or a short fingerprint pre-lookup) instead of the key. The
   clean `/b/{accessKey}` document URL appearing in edge/CDN/browser/low-level access logs is
   **accepted** (cost of clean URLs). Keep redaction simple — don't build key-scanning that blocks
   implementation.

## Out of scope

- The render model itself (task 04 builds it; this task wires transport + access and returns it).
- Issuance/regeneration (task 02) and the internal preview query (task 08).
- Activity logging (task 09) — `touchExternalAccess` updates counters here; the debounced activity
  event is task 09.

## Implementation notes

- **No `requireAuth` anywhere** on this path. The endpoint is intentionally public; all safety comes
  from the access key + enumeration-safe failures + buckets + the bounded resolved scope.
- **One generic failure.** Every row in the spec's failure matrix that is reachable by probing
  (bad/unknown/regenerated key, pending/declined, deleted attendee, archived/deleted event, deactivated
  workspace, missing/malformed body) must produce the **identical** `unavailable` payload and headers.
  Only **misconfiguration / internal-error** paths (linked template archived/deleted/invalid;
  key-generation or other unhandled internal failure) emit a server-side warn/error admin-alert (task
  09) — and those are **never** reachable from the enumeration path, so probing regenerated keys can't
  trigger alerts.
- **Body, not path/query.** Enforce that the key is only accepted from the JSON body. The landing page
  (task 06) keeps the key out of the URL; the API must never read it from path/query.
- **Caching.** The API response is `Cache-Control: no-store` (personalized; per spec §Logging and Caching
  Stance). Static-asset + `/b/:accessKey` route-document caching is the app's concern (task 06).
- Keep the route handler small and total: parse body → buckets → `resolveBriefingContext` →
  (`no_template` | build model) → respond. Wrap in a catch that maps everything to `unavailable`.

## Acceptance criteria

- [ ] `POST /external/briefing/resolve` reads the access key from the body `{ key }`, returns `ok` /
      `unavailable` / `no_template` / `429 RATE_LIMITED`, with `Cache-Control: no-store`,
      `Referrer-Policy: no-referrer`, `Vary: Origin`.
- [ ] Missing/malformed body and any key-generation/internal failure **fail closed** to `unavailable` —
      no distinct shape, no 500/stack.
- [ ] `resolveBriefingContext` returns the bounded `{attendeeId,eventId,workspaceId,guestlistId}` only,
      never satisfies `requireAuth`, and returns `UNAVAILABLE` for every gate (format/attendee/event/
      workspace).
- [ ] The three rate-limit buckets enforce at their configured thresholds, counted pre-lookup, with
      enumeration-safe `RATE_LIMITED` responses.
- [ ] The `external.runsheet.events` origin reaches the endpoint via a dedicated carve-out; the route is
      exempt from the dashboard CSRF preHandler; dashboard CORS/CSRF is unchanged; `DASHBOARD_ORIGIN` is
      not broadened.
- [ ] The full access key is never logged: the request-body `key` is redacted by default and app logs
      use a non-secret diagnostic reference (`attendeeId`/fingerprint); the API response is
      `Cache-Control: no-store`. (The clean `/b/{accessKey}` URL in edge/CDN/access logs is accepted.)

## Tests

- **Unit (`*.test.ts`):** `resolveBriefingContext` returns `UNAVAILABLE` for each gate; format check
  short-circuits pre-DB; success returns the bounded context and calls `touchExternalAccess`.
- **Integration (`*.integration.test.ts`, `TEST_DATABASE_URL`):** every failure condition →
  byte-identical `unavailable`; missing/malformed body → `unavailable`; key in a query/path param is
  ignored (→ `unavailable`); rate-limit buckets trip at thresholds; headers present; the endpoint never
  satisfies `requireAuth` and exposes no workspace/event data; `no_template` path returns `no_template`
  (with task 04 wired).
- **Security:** log capture asserts the full key is not in app logs (request-body `key` redacted, a
  diagnostic reference is used); origin carve-out allows external, rejects others, leaves dashboard
  CORS/CSRF intact.

## Dependencies & order

- **Depends on:** 02 (columns/repo), and task 04's model builder for the `ok` path (04 can land in
  parallel; stub the builder if 04 is not yet merged). **Blocks:** 06 (the app calls this), 09.
