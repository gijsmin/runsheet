# Cloud SQL Postgres with a private IP (runtime path) and an OPTIONAL public IP (the CI
# migration path via the Cloud SQL Auth Proxy). The service networking connection (from
# the network stack) must already exist — the dev/cloud-sql stack depends on dev/network.
resource "google_sql_database_instance" "this" {
  project          = var.project_id
  name             = var.instance_name
  region           = var.region
  database_version = var.database_version

  # Terraform-level guard against `terraform destroy`. Provider default is true; we
  # default it false for dev so the instance is disposable. Set true for prd.
  deletion_protection = var.deletion_protection

  settings {
    tier                  = var.tier
    edition               = var.edition
    availability_type     = var.availability_type
    disk_type             = var.disk_type
    disk_size             = var.disk_size_gb
    disk_autoresize       = var.disk_autoresize
    disk_autoresize_limit = var.disk_autoresize_limit

    # GCP-level instance deletion protection (mirrors the Terraform-level guard).
    deletion_protection_enabled = var.deletion_protection

    ip_configuration {
      # Private IP is always on (runtime path, reached via Cloud Run Direct VPC egress).
      # Public IPv4 is OPTIONAL and only for the Cloud SQL Auth Proxy migration path from
      # CI: we declare NO authorized_networks, so the public IP accepts ONLY Auth Proxy
      # connections (authenticated via the Admin API + roles/cloudsql.client) — never a
      # direct internet client.
      ipv4_enabled       = var.public_ip_enabled
      private_network    = var.private_network
      allocated_ip_range = var.allocated_ip_range

      # Optional SSL enforcement. Leave null until the runtime (private-IP) connection is
      # SSL-configured — otherwise ENCRYPTED_ONLY would break app DB access. The Auth Proxy
      # is encrypted regardless of this setting.
      ssl_mode = var.ssl_mode
    }

    backup_configuration {
      enabled = var.backup_enabled
      # PITR (Postgres). Only valid when backups are enabled.
      point_in_time_recovery_enabled = var.point_in_time_recovery_enabled
    }

    dynamic "database_flags" {
      for_each = var.database_flags
      content {
        name  = database_flags.value.name
        value = database_flags.value.value
      }
    }
  }
}

# Application database (schema container). Created via the Cloud SQL Admin API — this
# does NOT require a SQL user or a DB connection.
resource "google_sql_database" "app" {
  project  = var.project_id
  name     = var.app_database_name
  instance = google_sql_database_instance.this.name
}

# DELIBERATELY NOT MANAGED HERE:
#   - google_sql_user (the app DB user)
#   - random_password (the app DB password)
#   - the DATABASE_URL secret value
# Managing the user/password in Terraform would put the credential in Terraform state.
# Instead the app DB user is created out-of-band, and the password / DATABASE_URL are
# stored as SOPS-encrypted secrets and synced to the Secret Manager containers created
# by the dev/secrets stack. See secrets-sops.md and this module's README.
