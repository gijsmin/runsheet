output "emails" {
  description = "Map of account_id => service account email."
  value       = { for k, sa in google_service_account.this : k => sa.email }
}

output "members" {
  description = "Map of account_id => IAM member string (serviceAccount:<email>) for granting scoped roles elsewhere."
  value       = { for k, sa in google_service_account.this : k => "serviceAccount:${sa.email}" }
}

output "ids" {
  description = "Map of account_id => fully-qualified service account resource name."
  value       = { for k, sa in google_service_account.this : k => sa.name }
}
