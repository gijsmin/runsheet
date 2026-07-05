# Data Sources

[Rec] Grafana LGTM receives technical telemetry only:

- API traces, logs, metrics, and backend errors.
- Worker traces, logs, metrics, and backend errors.
- Dashboard and external frontend telemetry in a late phase.
- Postgres host/service metrics.
- Valkey host/service metrics and stream metrics.
- Container and host metrics.
- Alloy self/component metrics.

## Apps

- `api`: HTTP, GraphQL, auth, billing webhook, producer-side async enqueue.
- `worker`: stream handlers, email/billing outbox work, reconciliation loops.
- `dashboard`: late browser telemetry, no session replay.
- `external`: late browser telemetry, with `/b/<key>` scrubbing.
- `web`: static site uptime and frontend telemetry are future decisions.

## Datastores

[Found] Postgres uses `postgres.js` through Drizzle. Query tracing must be
treated as an explicit future capability, not assumed automatic behavior.

[Found] Valkey Streams and Pub/Sub need custom metrics. The Alloy agent's Redis
exporter data is not enough for stream backlog, consumer-group pending, oldest
pending age, publish failures, or subscriber reconnects.

## Not Data Sources

- Product analytics.
- PostHog.
- GA.
- Session replay.
- GraphQL variables, request bodies, tokens, cookies, secrets, raw URLs, or
  attendee/customer PII.
