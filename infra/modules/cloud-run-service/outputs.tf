output "service_name" {
  description = "Cloud Run service name."
  value       = google_cloud_run_v2_service.this.name
}

output "uri" {
  description = "HTTPS URL of the service. Used as the Pub/Sub push endpoint host (worker) and for smoke checks (api)."
  value       = google_cloud_run_v2_service.this.uri
}

output "latest_ready_revision" {
  description = "Name of the latest revision that became ready."
  value       = google_cloud_run_v2_service.this.latest_ready_revision
}
