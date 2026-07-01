output "application_ids" {
  description = "Map of logical app key => Cloudflare Access application ID."
  value       = { for k, a in cloudflare_zero_trust_access_application.this : k => a.id }
}

output "policy_id" {
  description = "The shared admins allow-policy ID."
  value       = cloudflare_zero_trust_access_policy.admins.id
}
