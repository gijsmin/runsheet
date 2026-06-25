# 03. API access and security

## Objective

Expose the briefing page to external attendees through a single public, unauthenticated endpoint
`GET /api/briefing` that reads a briefing code from the `x-briefing-code` header, resolves it
enumeration-safely to a bounded attendee context, and returns a render model — failing **closed** to a
generic "unavailable" for every error, with rate-limit buckets, security headers, and an own-origin
carve-out that never broadens dashboard CORS.

## Source files & docs

- [`apps/api/src/modules/email/routes/unsubscribe.ts`](../../../apps/api/src/modules/email/routes/unsubscribe.ts)
  — **the public REST route to model** (`app.createRateLimit`, format-check-before-DB, content-typed
  reply, 429 on limit).
- [`apps/api/src/modules/invitations/queries/invitation-by-token.ts`](../../../apps/api/src/modules/invitations/queries/invitation-by-token.ts)
  — **the resolution pattern to mirror** for `resolveBriefingContext`.
- [`apps/api/src/core/http/routes.ts`](../../../apps/api/src/core/http/routes.ts) — where route plugins
  register.
- [`apps/api/src/app/build-app.ts`](../../../apps/api/src/app/build-app.ts) — rate-limit plugin + the
  `onRequest` origin hook (add the briefing own-origin carve-out here).
- [`apps/api/src/app/config/dashboard.ts`](../../../apps/api/src/app/config/dashboard.ts) — CORS/origin
  config pattern (add a **separate** external-origin config; do **not** add to `DASHBOARD_ORIGIN`).
- Spec §"Access Model" (the `resolveBriefingContext` pseudocode), §"API or Handler Changes" (4, 5),
  §"Fallback / Failure Behavior" (the failure matrix), §"Security & Privacy".

## Scope

1. **`resolveBriefingContext(repos, rawCode, secret)`** (mirror `invitation-by-token.ts`), returning
   either a bounded context `{ attendeeId, eventId, workspaceId, guestlistId }` or `UNAVAILABLE`:
   - `if !isInvitationTokenFormat(rawCode) → UNAVAILABLE` (pre-DB; counts in the invalid bucket).
   - `findByBriefingTokenHash(hashInvitationToken(rawCode, secret))`; null / `deletedAt` /
     status ∈ {pending, declined} → `UNAVAILABLE`.
   - event missing / `deletedAt` / `status === 'archived'` → `UNAVAILABLE`.
   - workspace missing / `deactivatedAt` → `UNAVAILABLE`.
   - on success: `touchBriefingOpened(attendeeId)` (task 02), then return the bounded context.
   - The resolved scope **never** satisfies `requireAuth`.
2. **Public `GET /api/briefing`** Fastify route (dedicated, modeled on `unsubscribe.ts`):
   - Read `x-briefing-code` (header only — never a path/query param).
   - `200 { state: 'ok', model }` | `200 { state: 'unavailable' }` | `200 { state: 'no_template' }`
     (enumeration-safe) | `429 { code: 'RATE_LIMITED' }`.
   - A **missing/malformed header** (absent, wrong content-type) collapses to the **same**
     `200 { state: 'unavailable' }` — no distinct error shape, no oracle.
   - Any unhandled error / missing `TOKEN_SECRET` / HMAC throw **fails closed** to
     `200 { state: 'unavailable' }` — never a 500 with a stack, never a bypass.
   - Response headers: `Cache-Control: no-store`, `Referrer-Policy: no-referrer`, `Vary: Origin`.
   - (`state: 'ok'` builds the model via task 04's render pipeline; `no_template` comes from the
     resolution seam in task 04. This task owns the transport + access; it calls into 04's builder.)
3. **Rate-limit buckets** (mirror 0033), counted **pre-lookup**, via `app.createRateLimit`:
   - per-IP `BRIEFING_IP_RATE_LIMIT_PER_MINUTE` (~60),
   - per attendee/hash `BRIEFING_CODE_RATE_LIMIT_PER_MINUTE` (~30),
   - invalid-code per IP/hour `BRIEFING_INVALID_CODE_ATTEMPTS_PER_IP_PER_HOUR` (~60).
   Limit responses are enumeration-safe (`RATE_LIMITED` only).
4. **Own-origin carve-out** in `build-app.ts` `onRequest`: allow the `apps/external` origin to reach
   `/api/briefing` **without** touching dashboard CSRF/cookie CORS and **without** adding it to
   `DASHBOARD_ORIGIN`. Add an external-origin env/config (e.g. `EXTERNAL_ORIGIN`) consumed only by this
   carve-out.
5. **Observability redaction:** never log the raw code, the hash, the briefing URL, or `referer`; the
   `x-briefing-code` header value is redacted in any request logging.

## Out of scope

- The render model itself (task 04 builds it; this task wires transport + access and returns it).
- Issuance/rotation (task 02) and the internal preview query (task 08).
- Activity logging (task 09) — `touchBriefingOpened` updates counters here; the debounced activity
  event is task 09.

## Implementation notes

- **No `requireAuth` anywhere** on this path. The endpoint is intentionally public; all safety comes
  from the code + enumeration-safe failures + buckets + the bounded resolved scope.
- **One generic failure.** Every row in the spec's failure matrix that is reachable by probing
  (bad/unknown/rotated code, pending/declined, deleted attendee, archived/deleted event, deactivated
  workspace, missing/malformed header, secret/HMAC failure) must produce the **identical**
  `unavailable` payload and headers. Only **misconfiguration** paths (linked template archived/deleted/
  invalid; secret/HMAC failure) emit a server-side warn/error admin-alert (task 09) — and those are
  **never** reachable from the enumeration path, so probing rotated codes can't trigger alerts.
- **Header, not path.** Enforce that the code is only accepted from `x-briefing-code`. The landing
  page (task 06) is responsible for keeping the code out of the URL; the API must never read it from
  path/query.
- Keep the route handler small and total: validate header → buckets → `resolveBriefingContext` →
  (`no_template` | build model) → respond. Wrap in a catch that maps everything to `unavailable`.

## Acceptance criteria

- [ ] `GET /api/briefing` reads `x-briefing-code`, returns `ok` / `unavailable` / `no_template` /
      `429 RATE_LIMITED`, with `Cache-Control: no-store`, `Referrer-Policy: no-referrer`, `Vary: Origin`.
- [ ] Missing/malformed header and any `TOKEN_SECRET`/HMAC/internal failure **fail closed** to
      `unavailable` — no distinct shape, no 500/stack.
- [ ] `resolveBriefingContext` returns the bounded `{attendeeId,eventId,workspaceId,guestlistId}` only,
      never satisfies `requireAuth`, and returns `UNAVAILABLE` for every gate (format/attendee/event/
      workspace).
- [ ] The three rate-limit buckets enforce at their configured thresholds, counted pre-lookup, with
      enumeration-safe `RATE_LIMITED` responses.
- [ ] The `apps/external` origin reaches `/api/briefing` via a dedicated carve-out; dashboard CORS/CSRF
      is unchanged; `DASHBOARD_ORIGIN` is not broadened.
- [ ] Raw code, hash, briefing URL, and `referer` never appear in logs; `x-briefing-code` is redacted.

## Tests

- **Unit (`*.test.ts`):** `resolveBriefingContext` returns `UNAVAILABLE` for each gate; format check
  short-circuits pre-DB; success returns the bounded context and calls `touchBriefingOpened`.
- **Integration (`*.integration.test.ts`, `TEST_DATABASE_URL`):** every failure condition →
  byte-identical `unavailable`; missing header → `unavailable`; rate-limit buckets trip at thresholds;
  headers present; the endpoint never satisfies `requireAuth` and exposes no workspace/event data;
  `no_template` path returns `no_template` (with task 04 wired).
- **Security:** log capture asserts no code/hash/URL/referer; origin carve-out allows external,
  rejects others, leaves dashboard CORS intact.

## Dependencies & order

- **Depends on:** 02 (columns/repo), and task 04's model builder for the `ok` path (04 can land in
  parallel; stub the builder if 04 is not yet merged). **Blocks:** 06 (the app calls this), 09.
