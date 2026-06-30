# Operations

Migrations, rollback, deploy ordering, backups, and the event-night runbook for the self-hosted VM. Day-to-day commands
live in [`infra/README.md`](../README.md); this doc is the rules and the runbook.

## 1. Database migrations (Decided)

Migrations are Drizzle Kit (author with `pnpm db:generate`, verify with `pnpm db:check`; files in
`packages/database/migrations`). They run from CI via the **migrator image** (`migrate-dev.yml` / `migrate-prd.yml`,
or `infra/bin/migrate <env> <git-sha>`), **not** from app startup.

**Migration compatibility checklist:**

- [ ] Prefer **additive** migrations (add columns/tables/indexes).
- [ ] Deploy code that **tolerates both old and new schema** during the rollout window.
- [ ] **Do not drop/rename** a column in the same release that stops writing it — use the **two-step** pattern (§3).
- [ ] Migrations run **once** per release.
- [ ] The **worker must not** process jobs that require a future schema before the migration completes (mixed-version window).

## 2. Deploy ordering — prd (Decided)

Run the backward-compatible migration **first** (`migrate-prd.yml`, approval-gated), then promote the new image
(`deploy-prd-api.yml` / `deploy-prd-worker.yml`, approval-gated), so the old revision keeps working until the new one is
live. **Nothing past the `prd` Environment approval runs without a human** ([ci-cd.md](ci-cd.md)).

## 3. Destructive migrations — two-step (Decided)

Never remove schema in the same release that stops using it:

1. **Release 1:** add new schema + code that writes both / reads new-with-fallback. Backfill if needed.
2. **Release 2:** remove old schema/behavior once nothing reads or writes it.

## 4. Rollback rules (Decided)

| Layer | Rollback |
| --- | --- |
| **App** | Redeploy the **previous Git SHA** image: `infra/bin/rollback-api <env>` / `rollback-worker <env>` (`kamal rollback`). |
| **Config** | Revert the Ansible / Kamal / host-descriptor change and re-run provision / deploy. |
| **Database** | **No automatic down-migrations** — prefer a **forward fix**. A pgBackRest **PITR/restore** is for **severe incidents only** and requires approval. |
| **Secret** | Fix the value in a SOPS PR, then **re-deploy** the affected service so its container picks up the new env ([secrets-sops.md](secrets-sops.md)). |

Because app rollback is just "deploy the previous SHA," keeping immutable SHA-tagged GHCR images
([releases-and-versioning.md](releases-and-versioning.md)) is what makes rollback fast and safe.

## 5. Backups (pgBackRest)

```sh
infra/bin/backup-now <env>         # take a backup now
infra/bin/restore-check <env>      # verify a restore is possible
```

Backups use pgBackRest (a local stanza for dev). **Off-box (S3/R2) backups + a tested restore are required before prd is
considered safe** ([ADR 0014](../adr/0014-native-postgres-and-valkey-on-vm.md)).

## 6. Verify a deployment

`infra/bin/verify <env>` asserts: API `/health`, worker container health, Postgres + Valkey reachable, disk, pgBackRest
status, and the Docker/UFW firewall rules (public cannot reach Postgres/Valkey; the Docker bridge can).

## 7. Event-night runbook (Decided triggers)

Before a serious paid live event where downtime would damage reputation:

- [ ] Verify backups are healthy and a **restore has been tested**.
- [ ] Confirm `worker` is running, healthy, and schema-compatible.
- [ ] Pre-check Sentry + logs ([observability.md](observability.md)); confirm VM headroom (CPU / disk).
- [ ] Know the rollback command. There is **no autoscaling** — it is a single VM; **size up the instance ahead of time**
      if a burst is expected, and size back down afterwards.

## 8. API/worker coupling (Decided)

Do **not** treat an API-only runtime as a complete production system — email, billing-outbox dispatch, over-limit
reconciliation, and the domain-event relay all live in `worker` (per
[`docs/dev/async-jobs-and-events.md`](../../docs/dev/async-jobs-and-events.md)).

- If a change touches **DB schema, domain events, jobs, email, billing outbox, attendee limits, or any API behavior that
  produces worker-owned side effects**, include `worker` in validation **and** deployment planning.
- A **purely isolated API fix** (e.g. response-text tweak with no worker-side effect) may not require a new `worker`
  deploy — but `worker` must remain **running, healthy, and schema-compatible**.
- During mixed-version windows, follow the migration-compatibility rules in §1.
