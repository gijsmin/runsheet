# Observability Refactor Plan

## Current Structure

- `packages/observability/src/index.ts` exports logger, Sentry, OpenTelemetry,
  Google Cloud logging, request serialization, and telemetry sanitization APIs.
- Apps initialize observability in process entrypoints, then import `logger`
  from `@runsheet/observability`.
- Redaction lives in `packages/observability/src/redaction.ts`.
- Telemetry sanitization lives in
  `packages/observability/src/telemetry-sanitizer.ts`.

## Findings

- `packages/observability/src/logger.ts` builds Pino with redaction and request
  serializers.
- `packages/observability/src/redaction.ts:1` includes tokens, cookies,
  passwords, storage URLs, email bodies, recipient emails, and secret env keys.
- `packages/observability/src/telemetry-sanitizer.ts` redacts sensitive key
  patterns and strips query/fragment data from URL-like fields.
- `docs/dev/operating-manual.md:312` documents logger and telemetry rules.
- No unused observability exports were reported by Knip.

## Refactor Opportunities

### Keep Redaction Updated With New Sensitive Fields

- **Severity:** High
- **Effort:** Small
- **Impact:** Security
- **Type:** Guardrail
- **Files:** `packages/observability/src/redaction.ts`,
  `packages/observability/src/telemetry-sanitizer.ts`,
  `apps/api/src/core/activity/metadata.ts`
- **Problem:** New features can introduce sensitive field names not covered by
  existing redaction patterns.
- **Recommendation:** Treat redaction updates as required whenever adding new
  token, URL, storage, email, billing, or secret fields to logs/metadata.
- **Steps:** Review log fields in code review; add tests when adding redaction
  patterns.
- **Risks:** Over-redaction can reduce debugging value, but under-redaction is
  worse.
- **Verify:** Observability tests and targeted sanitizer tests.

### Add Operational Signals For Push-Only Recovery

- **Severity:** Medium
- **Effort:** Medium
- **Impact:** Reliability
- **Type:** Observability improvement
- **Files:** `apps/worker/src/handlers/*`,
  `packages/email/src/worker/*`,
  `packages/billing/src/outbox/*`,
  `docs/pubsub-migration.md`
- **Problem:** Push-only outbox flows need clear signals for stale rows and
  trigger failures.
- **Recommendation:** Add dashboards/alerts or documented log queries after
  recovery runbooks are written. Keep logs compact and non-sensitive.
- **Steps:** Identify existing log event names; document queries; add missing
  structured fields only if needed.
- **Risks:** Logging payloads or recipient data would violate repo rules.
- **Verify:** Log review, observability tests where helpers change.

### Keep Sentry Sourcemap Release Coupling Documented

- **Severity:** Medium
- **Effort:** Small
- **Impact:** Operability
- **Type:** Documentation
- **Files:** `packages/builder/src/node-bundle.ts`,
  `apps/api/Dockerfile`, `apps/worker/Dockerfile`,
  `.github/workflows/deploy.yml`
- **Problem:** Sourcemap upload depends on matching build-time and runtime
  `SENTRY_RELEASE`.
- **Recommendation:** Keep builder/Docker/deploy docs aligned when deploy flow
  changes.
- **Steps:** Update docs with any change to build args or release source.
- **Risks:** Mismatched release values make production stack traces less useful.
- **Verify:** CI build logs and Sentry release settings.

## Dead Code / Unused Exports

No observability unused exports were reported by Knip.

## Dependency Review

Observability owns OpenTelemetry, Sentry, Pino, and Pino Pretty. API/worker
manifests also list some of these packages because of bundle externalization.
Do not remove app-level deps without Docker verification.

## Security Notes

Redaction coverage is strong. Continue to prohibit logging GraphQL variables,
tokens, cookies, hashes, raw URLs, storage keys, and email bodies.

## Performance Notes

Telemetry initialization is best-effort. Keep high-cardinality or large payloads
out of logs and Sentry contexts.

## Test Coverage Gaps

Add redaction tests when new sensitive key patterns are introduced. No broad gap
was found.

## Recommended Order

1. Add runbook/alert signals for push-only worker recovery.
2. Update redaction whenever new sensitive fields appear.
3. Keep Sentry release documentation synchronized with deploy changes.

