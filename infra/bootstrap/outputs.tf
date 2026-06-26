output "enabled_services" {
  description = "Shared-project APIs enabled by bootstrap."
  value       = module.project_services.enabled_services
}

output "state_bucket_name" {
  description = "GCS bucket for Terraform remote state. Use it as the `bucket` in dev/prd `gcs` backend blocks (with a per-stack `prefix`)."
  value       = module.tfstate_bucket.bucket_name
}

output "artifact_registry_image_path_prefix" {
  description = "Image path prefix; append /<service>@sha256:<digest>."
  value       = module.artifact_registry.image_path_prefix
}

output "workload_identity_provider" {
  description = "Pass to google-github-actions/auth as `workload_identity_provider`."
  value       = module.github_oidc.workload_identity_pool_provider_name
}

output "deploy_service_account_email" {
  description = "Pass to google-github-actions/auth as `service_account`."
  value       = module.github_oidc.deploy_service_account_email
}

output "plan_service_account_email" {
  description = "Pass to google-github-actions/auth as `service_account` in the infra-plan workflow (set vars.GCP_PLAN_SERVICE_ACCOUNT)."
  value       = module.github_oidc.plan_service_account_email
}

output "sops_kms_key_id" {
  description = "Full KMS crypto key resource ID. Use as `gcp_kms` in .sops.yaml."
  value       = module.sops_kms.crypto_key_id
}
