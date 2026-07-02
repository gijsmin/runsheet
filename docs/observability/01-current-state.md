# Current State

[Found] Runsheet is a pnpm monorepo with these relevant apps:

- `apps/api`: Fastify and GraphQL Yoga producer.
- `apps/worker`: Valkey stream consumer and scheduled worker loops.
- `apps/dashboard`: authenticated React dashboard on Cloudflare Pages.
- `apps/external`: public React runtime for external attendee links.
- `apps/web`: public marketing site.

[Found] `packages/observability` already exists. It currently owns:

- `createLogger` and the package-level contextual `logger`.
- `initObservability`.
- Pino JSON logging defaults and redaction.
- OpenTelemetry Node SDK setup.
- Sentry setup, pending removal in PR2.

[Found] API and worker entrypoints already call `initObservability` before
loading server code. This program is not greenfield app instrumentation.

[Found] Postgres access uses `postgres.js` through Drizzle. Do not claim
automatic `postgres.js` query tracing until it is explicitly implemented and
verified.

[Found] Valkey Streams and Pub/Sub are the deployed async messaging transport
through `@runsheet/pubsub`. Stream length, pending, lag, reconnect, and handler
duration metrics need custom helpers.

[Found] Dozzle, Beszel, and Uptime Kuma are planned/configured in the repo, but
were never deployed. They are being removed before rollout; there is no live
migration or operational shutdown.

[Assumption] Existing Sentry and internal-tool files remain until later PRs.
PR1 only records the target direction.
