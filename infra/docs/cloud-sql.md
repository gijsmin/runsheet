# Cloud SQL (Postgres)

Managed Cloud SQL for Postgres. No self-hosted Postgres ([ADR 0003](../adr/0003-use-cloud-sql-not-self-hosted-postgres.md)).
Only `api` and `worker` connect; `web` never does.

## 1. Tiers (Decided direction, sizes Tentative)

Grow the instance with the business. Four tiers:

| Tier | When | Machine | Storage | HA | Backups | PITR | Auto storage | Stage estimate (env total) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **Dev** | Always (dev project) | `db-f1-micro` | 10 GiB SSD | No | Off / minimal | No | Optional | ~$10–20/mo (dev env; DB-dominated) |
| **Prd beta** | Beta / pilots | `db-g1-small` | 10–20 GiB SSD | No (single-zone) | On | Optional initially | On | ~$50–100/mo (prd env) |
| **First customers** | First serious paid customers | Enterprise dedicated-core, 1 vCPU / 3.75 GiB | 20–50 GiB SSD | No (single-zone) | On | On | On | ~$90–150/mo (dev+prd combined) |
| **Event-critical** | Serious paid live events | Upgrade to **HA** | as needed | **Yes** | On | On | On | Higher; accept for reputation-critical nights |

Shared-core (`f1-micro`/`g1-small`) is fine for dev and beta/pilots but **not** ideal for serious production — move to
dedicated-core at the first real customers tier.

> **The estimate column is the whole-environment monthly total** (Cloud SQL + Cloud Run + misc), **not Cloud SQL alone.**
> Cloud SQL is the dominant line item early — e.g. `db-g1-small` by itself is only a fraction of the prd-beta figure;
> the remainder is min-1 Cloud Run and other services. DB-only pricing differs from these stage totals. See
> [cost-strategy.md](cost-strategy.md).

## 2. Networking (Decided)

- **Private IP, no public IP** where practical.
- Reached via VPC + private service access; Cloud Run connects with **Direct VPC egress, "private ranges only"** (only
  private-IP traffic traverses the VPC; public egress stays direct). See [networking.md](networking.md).
- `web` has no Cloud SQL access.

## 3. Connection pooling (Decided)

The app uses Drizzle + `postgres-js` with a tunable pool (`DATABASE_POOL_MAX`, idle/connect/statement timeouts).

- Keep Cloud Run **concurrency × pool size** well under the instance's `max_connections`. With `api` max 3 instances ×
  pool 5 = 15 connections — comfortable for a shared-core instance.
- `worker` sizes its pool above the API default when running multiple loops (per the async-jobs doc).
- A connection pooler (PgBouncer / Cloud SQL connector pooling) is **deferred** until connection pressure appears.

## 4. Backups & recovery (Decided)

- **Dev:** backups off or minimal — disposable data.
- **Prd beta:** automated backups **on**; PITR optional at first, enable as data matters.
- **First customers and up:** backups + PITR **on**; auto storage increase **on**.
- Restore procedure and "no automatic down-migrations" rule: see [operations.md](operations.md).

## 5. Event-critical upgrade (Decided trigger, Tentative timing)

Before serious paid live events where downtime would damage reputation:

- [ ] Upgrade the prd instance to **HA** (regional) ahead of time.
- [ ] Consider raising Cloud Run `min` instances for the event window ([operations.md](operations.md)).
- [ ] Verify backups + PITR are healthy.

HA is **not** kept on permanently during beta — it roughly doubles instance cost.
