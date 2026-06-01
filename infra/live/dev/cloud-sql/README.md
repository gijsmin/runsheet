# dev/cloud-sql stack

Creates the dev **private-IP-only** Cloud SQL Postgres instance and the app database, using the
[`cloud-sql`](../../../modules/cloud-sql) module.

- **Depends on** `dev/network` (consumes `network_self_link` + `psa_range_name`) and on `dev/project-services` (ordering;
  needs the `sqladmin` API).
- **Private IP only** — `ipv4_enabled = false`, no public IPv4.
- Dev sizing: `POSTGRES_16`, `db-f1-micro`, 10 GiB `PD_SSD`, `ZONAL`, backups off, PITR off, `deletion_protection = false`.

## DB user / password are NOT Terraform-managed

By design, this stack creates the **instance and database** but **not** the app DB user, password, or `DATABASE_URL` —
those would land in Terraform state. The credential is bootstrapped out-of-band and the password / `DATABASE_URL` are
synced via **SOPS → Secret Manager** (the `DATABASE_URL` container exists in the `dev/secrets` stack). See
[secrets-sops.md](../../../docs/secrets-sops.md) and the module README. No `google_sql_user` or `random_password` exists.

## Cloud SQL client IAM is deferred

`roles/cloudsql.client` for `api-runtime` / `worker-runtime` is **not** granted here — nothing connects yet. It is
granted in the Cloud Run phase, when those services exist and attach the SAs (least privilege). `web-runtime` never gets
Cloud SQL access.

## Notes

- Direct VPC egress (how Cloud Run will reach this private IP) is a **later** phase; this stack only creates the instance.
- A deleted Cloud SQL instance **name cannot be reused for ~1 week** — keep that in mind when tearing down dev.

```sh
cd infra/live/dev/cloud-sql
terragrunt init && terragrunt apply   # after dev/network
```
