# dev/cloud-sql stack

Creates the dev Cloud SQL Postgres instance and the app database, using the
[`cloud-sql`](../../../modules/cloud-sql) module.

- **Depends on** `dev/network` (consumes `network_self_link` + `psa_range_name`) and on `dev/project-services` (ordering;
  needs the `sqladmin` API).
- **Runtime path:** private IP through Cloud Run Direct VPC egress.
- **Migration path:** public IPv4 is enabled with no authorized networks so CI can use the Cloud SQL Auth Proxy.
- Dev sizing: `POSTGRES_18`, `db-f1-micro`, 10 GiB `PD_SSD`, `ZONAL`, backups off, PITR off, `deletion_protection = false`.

## DB user / password are NOT Terraform-managed

By design, this stack creates the **instance and database** but **not** the app DB user, password, or `DATABASE_URL` —
those would land in Terraform state. The credential is bootstrapped out-of-band and the password / `DATABASE_URL` are
synced via **SOPS → Secret Manager** (the `DATABASE_URL` container exists in the `dev/secrets` stack). See
[secrets-sops.md](../../../docs/secrets-sops.md) and the module README. No `google_sql_user` or `random_password` exists.

## Cloud SQL client IAM is deferred

`roles/cloudsql.client` for `api-runtime` / `worker-runtime` is **not** granted here. It is granted by the stack that
owns the runtime path when those services attach their service accounts (least privilege).

## Notes

- Direct VPC egress is consumed by the Cloud Run stacks; this stack only creates the instance/database.
- A deleted Cloud SQL instance **name cannot be reused for ~1 week** — keep that in mind when tearing down dev.

```sh
cd infra/live/dev/cloud-sql
terragrunt init && terragrunt apply   # after dev/network
```
