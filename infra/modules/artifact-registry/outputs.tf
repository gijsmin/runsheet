output "repository_id" {
  description = "Artifact Registry repository ID."
  value       = google_artifact_registry_repository.this.repository_id
}

output "repository_name" {
  description = "Full Artifact Registry repository resource name."
  value       = google_artifact_registry_repository.this.name
}

output "registry_host" {
  description = "Docker registry host for `docker login` / image references."
  value       = "${var.location}-docker.pkg.dev"
}

output "image_path_prefix" {
  description = "Prefix for image references; append /<service>:<tag> or @sha256:<digest>."
  value       = "${var.location}-docker.pkg.dev/${var.project_id}/${var.repository_id}"
}
