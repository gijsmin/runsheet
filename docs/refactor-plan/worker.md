# Worker Refactor Plan

## Current Structure

- `apps/worker/src/server.ts` starts health, over-limit reconciliation, and
  Pub/Sub push handling.
- `apps/worker/src/pubsub/register-pubsub-routes.ts` mounts the GCP push route.
- `apps/worker/src/handlers/*` process handled Pub/Sub topics.
- `apps/worker/src/events/relay.ts` contains a domain-event relay implementation.
- Worker config slices live under `apps/worker/src/config/*` and use
  `WORKER_` prefix resolution from `@runsheet/config`.

## Findings

- `apps/worker/src/server.ts:32` explicitly says outbox rows are event-driven
  only and there is no poller fallback.
- `apps/worker/src/server.ts:84` starts over-limit reconciliation when enabled.
- `apps/worker/src/server.ts:89` starts Pub/Sub push when enabled.
- `apps/worker/src/pubsub/register-pubsub-routes.ts:26` logs a warning when no
  `PUBSUB_GCP_PUSH_TOKEN` is set, but still registers an unauthenticated route.
- `apps/worker/src/config/pubsub-push.ts:16` makes the push token optional.
- `apps/worker/src/events/relay.ts:73` says it builds a dormant relay loop, but
  README and the operating manual still say the worker runs the relay.
- `docs/pubsub-migration.md:82` says `domain_events` is inactive and the relay is
  not started.

## Refactor Opportunities

### Require Push Token In Production

- **Severity:** High
- **Effort:** Small
- **Impact:** Security
- **Type:** Config hardening
- **Files:** `apps/worker/src/config/pubsub-push.ts`,
  `apps/worker/src/pubsub/register-pubsub-routes.ts`,
  `infra/live/*/cloud-run-worker/terragrunt.hcl`
- **Problem:** An enabled push consumer can be registered without request
  authentication.
- **Recommendation:** Treat missing token as a production config error when
  `PUBSUB_GCP_PUSH_ENABLED=true`.
- **Steps:** Add config validation; keep dev default lenient if useful; update
  worker infra secret/env; add tests for enabled-without-token.
- **Risks:** Deploys can fail until environment variables are populated.
- **Verify:** `pnpm --filter @runsheet/worker test`,
  `pnpm check:required-env`, and CI production smoke.

### Reconcile Domain-Event Relay Docs And Runtime

- **Severity:** Medium
- **Effort:** Small
- **Impact:** Operational clarity
- **Type:** Documentation/runtime alignment
- **Files:** `README.md`, `docs/dev/operating-manual.md`,
  `docs/dev/async-jobs-and-events.md`, `docs/pubsub-migration.md`,
  `apps/worker/src/server.ts`, `apps/worker/src/events/relay.ts`
- **Problem:** Some docs say the worker runs the domain-event relay; current
  runtime does not start it and migration docs call it inactive.
- **Recommendation:** For now, update docs to say the relay code remains dormant
  and not configured. Only wire it into startup if a live producer/spec needs it.
- **Steps:** Update docs; remove stale `DOMAIN_EVENTS_RELAY_*` references from
  active quickstart docs; keep relay tests if code is intentionally retained.
- **Risks:** Removing docs without documenting the dormant code can hide future
  migration context.
- **Verify:** `rg "DOMAIN_EVENTS_RELAY|domain event relay" README.md docs apps/worker`.

### Add Push-Only Recovery Runbook

- **Severity:** Medium
- **Effort:** Small
- **Impact:** Reliability
- **Type:** Operational docs
- **Files:** `docs/pubsub-migration.md`,
  `packages/pubsub/src/registry.ts`, `apps/worker/src/server.ts`
- **Problem:** Push-only outbox triggers have no runtime poller fallback; publish
  failures need manual recovery.
- **Recommendation:** Document exact recovery steps per flow: email outbox,
  billing action outbox, and backfill scripts.
- **Steps:** Add docs for finding stale rows and publishing trigger messages;
  note idempotency guarantees; reference existing topic names.
- **Risks:** Runbook commands can become dangerous if they include live secrets
  or real IDs.
- **Verify:** Review docs only; `pnpm check:pubsub-sync`.

## Dead Code / Unused Exports

No worker production exports were reported by Knip. Some test files use
`deps: any` with Biome ignores; keep those local to tests unless they spread.

## Dependency Review

Worker dependencies overlap with shared packages because the Docker bundle
externalizes third-party packages imported by bundled workspace code. `knip.json`
ignores several worker deps for this reason. Audit against `apps/worker/Dockerfile`
before moving dependencies to package-only ownership.

## Security Notes

The push route uses constant-time token comparison when a token is configured.
The issue is optionality, not verifier implementation.

## Performance Notes

The worker avoids outbox polling for email and billing. Over-limit
reconciliation remains a scheduled loop by design. Keep handler work bounded to
one outbox row per push trigger.

## Test Coverage Gaps

- Config test for `PUBSUB_GCP_PUSH_ENABLED=true` without token in production.
- Runbook-only recovery steps do not need tests, but pubsub sync should stay in
  CI.

## Recommended Order

1. Update docs to match dormant relay reality.
2. Require push token in production when push is enabled.
3. Add recovery runbook for push-only flows.

