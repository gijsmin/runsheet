# 09. Security hardening, logging, and leakage tests

## Objective

Complete and prove the leakage controls for the write-capable bearer key: structured-log redaction,
client-storage prohibitions, activity-metadata denylist coverage, regeneration-race atomicity,
byte-identical enumeration-safe failures, and the dedicated abuse suites. Tasks 02/03/07/08 implement
most controls; this task closes the redaction/config gaps and ships the permanent test net.

## Source files & docs

- Spec §Token Handling and Leakage Controls (authoritative control list), §Rate Limiting / Abuse
  Controls, D7; 0032 §Token/Code Handling (the paired internal-side controls).
- [`apps/api/src/core/activity/metadata.ts`](../../../apps/api/src/core/activity/metadata.ts) —
  denylist (0032/08 verified/extended it; this task asserts from the portal side).
- API structured-logging configuration (redaction serializers) — wherever the briefing route's
  body-`key` redaction is configured, extend for the portal paths.
- Tasks 02 (uniform failures), 03 (transport/buckets/headers), 07 (activity), 08 (client handling).

## Scope

1. **Log redaction:** request-body `key` redacted by default in structured logs for every
   `/external/order/*` path; app logs use the resolved `orderId` as the diagnostic reference (a short
   non-secret fingerprint pre-resolve if needed); the redaction set covers `key`, `referer`, and
   `/o/{…}` path segments in server/access logs **where feasible** — the clean document URL in
   browser history/edge logs is the accepted 0037-stance cost. Keep it simple; no key-scanning
   framework.
2. **Client-side prohibitions, asserted:** the key exists in memory only — tests/instrumentation
   assert nothing writes it to localStorage/sessionStorage/IndexedDB, analytics, or error-report
   payloads (08's implementation; this task's assertions).
3. **Activity denylist assertions (portal side):** no key, no URL containing it, no note free-text in
   any activity metadata, summary, or export produced by portal actions.
4. **Regeneration race atomicity:** an open racing a regeneration (0032/05) resolves to exactly one
   of old-key-invalid / new-key-valid — never both valid, never an error oracle.
5. **Enumeration-safety proof:** every probe-reachable failure (bad/unknown/regenerated key,
   deleted order, archived event, deactivated workspace, revoked live portal, malformed body,
   key-in-path/query) produces the **byte-identical** unavailable payload and headers; invalid
   attempts are counted pre-lookup so bucket behavior can't distinguish outcomes.
6. **Surface checks:** `no-store`/`no-referrer` on every portal response; CORS scoped to
   `externalOrigins` without credentials; dashboard CSRF/cookie surface untouched (diff-level
   assertion against the config); all four buckets trip at thresholds with enumeration-safe 429s.

## Out of scope

- Internal-side key controls — reveal/regenerate/revoke gating, GraphQL non-projection, outbox body
  encryption (0032 tasks 05/08, tested in 0032/10).
- New abuse mechanisms beyond the spec's four buckets (warn-only deadline modes etc. are future).
- Generic secret-scanning infrastructure — targeted redaction only.

## Implementation notes

- Prefer serializer-level redaction (field name based: `key`) over regex-scanning bodies; the goal is
  that the default log line is safe, not that every conceivable sink is filtered.
- The enumeration suite should snapshot one canonical `unavailable` response and compare all others
  against it (payload + status + headers) — drift fails loudly.
- Race test: interleave `resolve(oldKey)` with regeneration in a transaction-controlled sequence;
  assert the two permitted outcomes only.

## Acceptance criteria

- [ ] Captured structured logs for every portal endpoint show a redacted body `key` and no raw key
      anywhere; diagnostics reference `orderId`.
- [ ] Client assertions prove no storage/analytics/error-payload sink receives the key.
- [ ] Portal-produced activity rows/summaries/exports contain no key material or URLs (denylist
      enforced end to end).
- [ ] The regeneration race yields exactly old-invalid XOR new-valid.
- [ ] The byte-identical failure suite passes across the full probe matrix, incl. revoked-live-portal
      vs closed-order divergence being the **only** valid-key state observable without portal access.
- [ ] Headers/CORS/CSRF/bucket assertions green; dashboard security config unchanged.

## Tests

This task **is** primarily tests plus redaction config:

- **Integration (security):** log-capture redaction per endpoint; enumeration byte-equality matrix;
  key-in-path/query rejection; bucket thresholds incl. the write budget; CORS matrix; CSRF
  preHandler split (portal exempt, dashboard enforced); regeneration race; activity metadata sweep.
- **Frontend logic-only:** storage/telemetry sink assertions around the key lifecycle (08's route).

## Dependencies & order

- **Depends on:** 02, 03, 07, 08 (the controls being proven). **Blocks:** 10 (rides on a hardened
  surface).

## Safety checks

- Assertions verify redaction rather than assuming it (capture real log output).
- No test fixture ever writes a real-format key into committed snapshots or golden files.
- If any control conflicts with a spec statement, the spec's §Token Handling list wins — do not
  weaken a control to green a test.
