# Operations

Migrations, rollback, deploy ordering, and the event-night runbook.

## 1. Database migrations (Decided)

Migrations are Drizzle Kit (`pnpm db:migrate`, generate with `pnpm db:generate`, verify with `pnpm db:check`; files in
`packages/database/migrations`). They run **from CI/CD, not from Cloud Run startup**.

**Migration compatibility checklist:**

- [ ] Prefer **additive** migrations (add columns/tables/indexes).
- [ ] Deploy code that **tolerates both old and new schema** during the rollout window.
- [ ] **Do not drop/rename** a column in the same release that stops writing it.
- [ ] Use **two-step destructive** migrations (see §3).
- [ ] Migrations run **once** from CI/CD per release.
- [ ] The **worker must not** process jobs that require a future schema before the migration has completed (mind the
      mixed-version window).

## 2. Deploy ordering — prd (Decided)

```mermaid
flowchart LR
  build[Build + tag images] --> plan[terraform plan]
  plan --> approve{Approval}
  approve --> migrate[Run migrations]
  migrate --> apply[terraform apply Cloud Run image/config]
  apply --> smoke[Smoke check]
```

Backward-compatible migrations run **before** the new code is applied, so the old revision keeps working until the new
one is live. **Nothing past the approval gate runs without approval** — no prd migration, Terraform apply, or Cloud Run
revision update happens before a human approves (see [ci-cd.md](ci-cd.md) §5 and
[releases-and-versioning.md](releases-and-versioning.md)).

## 3. Destructive migrations — two-step (Decided)

Never remove schema in the same release that stops using it:

1. **Release 1:** add new schema + code that writes both / reads new-with-fallback. Backfill if needed.
2. **Release 2:** remove old schema/behavior once nothing reads or writes it.

## 4. Rollback rules (Decided)

| Layer | Rollback |
| --- | --- |
| **App** | Re-apply the Cloud Run service stack with the **previous image digest/version**. |
| **Config** | **Revert the Terraform commit** and re-apply the stack (`deploy.yml` config-only for Cloud Run, `infra-apply.yml` for foundation). |
| **Database** | **No automatic down-migrations.** Prefer a **forward fix**. Restore from **backup/PITR only for severe incidents** ([cloud-sql.md](cloud-sql.md)). |
| **Secret** | Promote the **previous Secret Manager version** (or re-sync the old value from SOPS history), then **roll the revision** — `sync-secrets` bumps the `runsheet.events/secrets-revision` annotation so Cloud Run picks up `latest` without a rebuild. |
| **Infra (foundation)** | Revert the Terraform commit and re-apply via `infra-apply.yml`; the GCS state bucket is versioned for recovery. |

Because rollback of an app is just "deploy the previous digest," keeping immutable sha-tagged images
([releases-and-versioning.md](releases-and-versioning.md)) is what makes rollback safe and fast.

## 5. Event-night runbook (Decided triggers, Tentative thresholds)

Before a serious paid live event where downtime would damage reputation:

- [ ] Upgrade Cloud SQL to **HA** ahead of time ([cloud-sql.md](cloud-sql.md)).
- [ ] Raise Cloud Run **min instances** for `api` for the event window to avoid cold starts.
- [ ] Confirm `worker` capacity for the expected check-in/email burst.
- [ ] Verify backups + PITR are healthy.
- [ ] Pre-check dashboards/alerts ([observability.md](observability.md)).
- [ ] After the event: revert min instances and (if appropriate) HA to control cost.

## 6. API/worker coupling (Decided)

Do **not** treat an API-only runtime as a complete production system — email, billing-outbox dispatch, over-limit
reconciliation, and the domain-event relay all live in `worker` (per
[`docs/dev/async-jobs-and-events.md`](../../docs/dev/async-jobs-and-events.md)).

- If a change touches **DB schema, domain events, jobs, email, billing outbox, attendee limits, or any API behavior that
  produces worker-owned side effects**, include `worker` in validation **and** deployment planning.
- A **purely isolated API fix** (e.g. response-text tweak with no worker-side effect) may not require a new `worker`
  image deploy — but `worker` must remain **running, healthy, and schema-compatible**.
- During mixed-version windows, follow the migration-compatibility rules in §1.
