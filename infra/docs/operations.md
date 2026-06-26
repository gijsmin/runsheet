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

## 4.1 Per-service rollback — commands (Decided)

Each Cloud Run service has its own stack and state, so rolling one **never touches the other**, and no
path rebuilds. Set `ENV` (dev|prd), `PROJECT` (ado-dev|ado-prd), `REGION=europe-west4`, `SVC` (api|worker),
and `NAME` (a Secret Manager id, e.g. `DATABASE_URL`).

### API or Worker image rollback

Terraform owns the deployed digest (ADR 0006), so the durable rollback is **re-applying the previous
digest** to that one stack:

```sh
# 1. Find the previous good digest (revisions + images are immutable, sha-tagged):
gcloud run revisions list --service "$ENV-$SVC" --region "$REGION" --project "$PROJECT" \
  --format='table(metadata.name, spec.containers[0].image, metadata.creationTimestamp)'
# 2. Re-apply ONLY that service with the previous digest (operator with deploy creds):
TF_VAR_image="<…/$SVC@sha256:PREV>" terragrunt apply --working-dir "infra/live/$ENV/cloud-run-$SVC"
```

**Emergency stopgap** (instant, but Terraform still records the bad image — follow with the re-apply
above, or the next apply rolls forward):

```sh
gcloud run services update-traffic "$ENV-$SVC" --region "$REGION" --project "$PROJECT" \
  --to-revisions "<PREVIOUS_REVISION>=100"
```

The other service is untouched in both paths.

### Config rollback

Non-secret config lives in Terraform. **Revert the terragrunt/Terraform change in a PR** and let the
normal apply re-run (dev: push to `main`; prd: `release-production.yml` / `infra-apply.yml`). To force a
revision when the runtime config source already changed, [`roll-service.yml`](../../.github/workflows/roll-service.yml)
`reason=config` rolls the current digest with a `config-revision` bump.

### Secret rollback

- **Preferred (reviewed):** revert/fix the value in a SOPS PR → merge → `sync-secrets.yml` writes a new
  Secret Manager version and rolls the service. No rebuild.
- **Break-glass (incident):** restore the previous value directly, then roll, then reconcile via PR:

```sh
gcloud secrets versions list "$NAME" --project "$PROJECT"                          # find the previous version N
gcloud secrets versions access "<N>" --secret "$NAME" --project "$PROJECT" \
  | gcloud secrets versions add "$NAME" --project "$PROJECT" --data-file=-          # promote it as newest
```

Then run [`roll-service.yml`](../../.github/workflows/roll-service.yml) `reason=secret` for the affected
service and open a SOPS reconciliation PR ([secrets-sops.md §3.1](secrets-sops.md)). Handle secret
values only in a secure session — never echo them or pass them as command-line arguments.

### Migration rollback

Default is **forward-fix** (write a new migration) — there are no automatic down-migrations. Use the
two-step destructive pattern (§3) so a release never needs a schema rollback. A destructive rollback or
a **PITR/restore** ([cloud-sql.md](cloud-sql.md)) is for **severe incidents only** and requires explicit
approval.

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
