output "secret_ids" {
  description = "Sorted list of created secret container IDs (no versions/payloads)."
  value       = sort([for s in google_secret_manager_secret.this : s.secret_id])
}

output "secret_names" {
  description = "Map of secret_id => full secret resource name."
  value       = { for k, s in google_secret_manager_secret.this : k => s.name }
}
