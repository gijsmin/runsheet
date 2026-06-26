resource "google_storage_bucket" "this" {
  project  = var.project_id
  name     = var.name
  location = var.location

  # State buckets: lock down access and keep history.
  uniform_bucket_level_access = true
  public_access_prevention    = "enforced"
  force_destroy               = var.force_destroy

  versioning {
    enabled = var.enable_versioning
  }

  # Optional housekeeping: prune very old noncurrent versions if a retention is set.
  dynamic "lifecycle_rule" {
    for_each = var.noncurrent_version_retention_days == null ? [] : [1]

    content {
      action {
        type = "Delete"
      }
      condition {
        with_state                 = "ARCHIVED"
        days_since_noncurrent_time = var.noncurrent_version_retention_days
      }
    }
  }
}

# Bucket-scoped IAM (least privilege): only the listed members get object admin on
# THIS bucket — not project-wide storage access.
resource "google_storage_bucket_iam_member" "object_admin" {
  for_each = toset(var.object_admin_members)

  bucket = google_storage_bucket.this.name
  role   = "roles/storage.objectAdmin"
  member = each.value
}

# Bucket-scoped READ-ONLY IAM: the plan SA can read state for plans but never write it.
resource "google_storage_bucket_iam_member" "object_viewer" {
  for_each = toset(var.object_viewer_members)

  bucket = google_storage_bucket.this.name
  role   = "roles/storage.objectViewer"
  member = each.value
}
