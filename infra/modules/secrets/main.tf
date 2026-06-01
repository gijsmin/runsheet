locals {
  # Flatten to (secret_id, member) pairs so each accessor is a separate, secret-scoped binding.
  secret_accessor_pairs = merge([
    for sid, cfg in var.secrets : {
      for m in cfg.accessor_members : "${sid}::${m}" => {
        secret_id = sid
        member    = m
      }
    }
  ]...)
}

# Containers ONLY — this module never creates google_secret_manager_secret_version.
# Payload values are synced separately (SOPS -> Secret Manager) by CI; see secrets-sops.md.
resource "google_secret_manager_secret" "this" {
  for_each = var.secrets

  project   = var.project_id
  secret_id = each.key
  labels    = each.value.labels

  replication {
    # EU data residency by default (user-managed). Empty replication_locations => automatic.
    dynamic "auto" {
      for_each = length(var.replication_locations) == 0 ? [1] : []
      content {}
    }

    dynamic "user_managed" {
      for_each = length(var.replication_locations) == 0 ? [] : [1]
      content {
        dynamic "replicas" {
          for_each = var.replication_locations
          content {
            location = replicas.value
          }
        }
      }
    }
  }
}

# Per-secret accessor IAM (least privilege): a member can read ONLY the secrets it is listed on.
resource "google_secret_manager_secret_iam_member" "accessors" {
  for_each = local.secret_accessor_pairs

  project   = var.project_id
  secret_id = google_secret_manager_secret.this[each.value.secret_id].secret_id
  role      = "roles/secretmanager.secretAccessor"
  member    = each.value.member
}
