output "bucket_name" {
  description = "Name of the Terraform state bucket."
  value       = google_storage_bucket.this.name
}

output "bucket_url" {
  description = "gs:// URL of the state bucket."
  value       = google_storage_bucket.this.url
}

output "backend_hint" {
  description = "Reminder of how to consume this bucket from a Terraform gcs backend."
  value       = "Configure a `backend \"gcs\"` block with bucket = \"${google_storage_bucket.this.name}\" and a per-stack `prefix` (e.g. live/dev/cloud-run-api)."
}
