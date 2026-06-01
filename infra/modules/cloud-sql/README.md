# Module: cloud-sql

A Cloud SQL for Postgres instance (private IP always on; **optional** public IP for CI migrations) plus the application
database. Managed Postgres only ([ADR 0003](../../adr/0003-use-cloud-sql-not-self-hosted-postgres.md)); sizing follows
[cloud-sql.md](../../docs/cloud-sql.md) §1.

- `ip_configuration.ipv4_enabled = var.public_ip_enabled` → private IP (from the VPC's PSA range) is always on; **public IPv4 is off by default**.
- Requires the network stack's `network_self_link` (→ `private_network`) and `psa_range_name` (→ `allocated_ip_range`).
- Creates the **app database** (`google_sql_database`) via the Cloud SQL Admin API.

## Migrations & the optional public IP

Runtime traffic uses the **private IP** via Cloud Run Direct VPC egress. CI migrations run from a GitHub runner through
the **Cloud SQL Auth Proxy**, which a GitHub-hosted runner can only reach over a **public IP**. Set `public_ip_enabled = true`
for that path: the module declares **no `authorized_networks`**, so the public IP accepts *only* Auth Proxy connections
(IAM-gated by `roles/cloudsql.client`), never a direct internet client. Leave `ssl_mode` null until the app's private-IP
connection is SSL-configured — `ENCRYPTED_ONLY` would otherwise break runtime DB access; the proxy is encrypted regardless.

## Credentials are deliberately NOT Terraform-managed

This module does **not** create `google_sql_user`, `random_password`, or any `DATABASE_URL` value — that would write the
credential into Terraform state. Instead:

1. The app DB **user/password are created out-of-band** (e.g. a one-time admin step against the instance).
2. The password and the assembled **`DATABASE_URL`** are stored as **SOPS-encrypted** secrets and synced into the
   Secret Manager containers from the `dev/secrets` stack (see [secrets-sops.md](../../docs/secrets-sops.md)).
3. Runtime services read `DATABASE_URL` from Secret Manager at deploy time.

> Creating the **database** needs no SQL user (it uses the Admin API), and `terraform validate` performs no DB
> connection — so no postgres user is required to validate or to create the database object.

## Dev defaults (cloud-sql.md §1)

`POSTGRES_16` · `db-f1-micro` · `europe-west4` · 10 GiB `PD_SSD` · `ZONAL` · backups off · PITR off ·
`deletion_protection = false` · `disk_autoresize = true`. Raise these per the prd-beta / first-customers tiers later.

## Usage

```hcl
module "cloud_sql" {
  source = "../modules/cloud-sql"

  project_id         = "runsheet-dev"   # example placeholder
  instance_name      = "runsheet-db"
  private_network    = module.network.network_self_link
  allocated_ip_range = module.network.psa_range_name
}
```

## Inputs

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `project_id` | string | — | Owning project. |
| `region` | string | `europe-west4` | Instance region. |
| `instance_name` | string | — | Instance name (no reuse for ~1 week after delete). |
| `database_version` | string | `POSTGRES_16` | Engine version. |
| `tier` | string | `db-f1-micro` | Machine tier. |
| `disk_size_gb` | number | `10` | Data disk size. |
| `disk_type` | string | `PD_SSD` | Disk type. |
| `disk_autoresize` | bool | `true` | Auto storage increase. |
| `disk_autoresize_limit` | number | `0` | Max auto-resize (0 = no limit). |
| `availability_type` | string | `ZONAL` | ZONAL (dev) or REGIONAL (HA). |
| `private_network` | string | — | VPC self link for private IP. |
| `allocated_ip_range` | string | `null` | PSA range name; null = pick any. |
| `public_ip_enabled` | bool | `false` | Optional public IPv4 for the CI Auth Proxy migration path (no authorized networks; proxy-only). |
| `ssl_mode` | string | `null` | Optional SSL enforcement; keep null until the app connects with SSL. |
| `deletion_protection` | bool | `false` | Delete guard (TF + GCP). |
| `backup_enabled` | bool | `false` | Automated backups. |
| `point_in_time_recovery_enabled` | bool | `false` | PITR (needs backups). |
| `app_database_name` | string | `runsheet` | App database to create. |
| `database_flags` | list(object) | `[]` | Optional Postgres flags. |

## Outputs

| Name | Description |
| --- | --- |
| `instance_name` | Instance name. |
| `instance_connection_name` | `project:region:instance` for connectors. |
| `private_ip_address` | Private DB host (not a secret). |
| `self_link` | Instance self link. |
| `app_database_name` | Created app database name. |
