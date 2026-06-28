output "mapped_domain" {
  description = "The custom domain mapped to the Cloud Run service."
  value       = google_cloud_run_domain_mapping.this.name
}

output "resource_records" {
  description = "DNS record(s) Cloud Run requires (each has name, type, rrdata). Mirrored into Cloudflare."
  value       = google_cloud_run_domain_mapping.this.status[0].resource_records
}

output "mapped_route_name" {
  description = "Cloud Run service the domain resolves to (from the mapping status)."
  value       = try(google_cloud_run_domain_mapping.this.status[0].mapped_route_name, null)
}
