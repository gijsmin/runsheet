output "workload_identity_pool_id" {
  description = "Workload Identity Pool ID."
  value       = google_iam_workload_identity_pool.github.workload_identity_pool_id
}

output "workload_identity_pool_provider_name" {
  description = "Full provider resource name. Pass to google-github-actions/auth as `workload_identity_provider`."
  value       = google_iam_workload_identity_pool_provider.github.name
}

output "deploy_service_account_email" {
  description = "Email of the GitHub Actions deploy service account."
  value       = google_service_account.deploy.email
}

output "deploy_service_account_member" {
  description = "IAM member string for the deploy SA (serviceAccount:<email>), for granting it scoped roles."
  value       = "serviceAccount:${google_service_account.deploy.email}"
}

output "plan_service_account_email" {
  description = "Email of the read-only plan SA. Set as vars.GCP_PLAN_SERVICE_ACCOUNT for the infra-plan workflow."
  value       = google_service_account.plan.email
}

output "plan_service_account_member" {
  description = "IAM member string for the plan SA (serviceAccount:<email>), for granting it viewer + state read."
  value       = "serviceAccount:${google_service_account.plan.email}"
}
