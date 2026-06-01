# 0003. Use Cloud SQL, not self-hosted Postgres

## Status

Accepted — 2026-05-28

## Context

The app needs Postgres (Drizzle + `postgres-js`). Running our own Postgres means we own backups, patching, failover, and
storage growth — not worth it for a small team at beta scale.

## Decision

Use managed **Cloud SQL for Postgres**, on **private IP**. Grow through defined tiers (dev → beta → first-customers →
event-critical HA). See [cloud-sql.md](../docs/cloud-sql.md).

## Consequences

- Managed backups, PITR, auto storage increase, and HA-on-demand.
- Connect over private IP via VPC + Direct VPC egress; only `api`/`worker` connect.
- Cloud SQL is the dominant early cost — right-size per tier.
- `DATABASE_URL` keeps the door open to other Postgres hosts later.

## Alternatives considered

- **Self-hosted Postgres on a VM** — cheaper sticker price, much higher ops/risk.
- **Other managed Postgres (Neon/Supabase/RDS)** — fine technically; staying within GCP simplifies networking/IAM now.
