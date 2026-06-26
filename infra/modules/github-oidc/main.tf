locals {
  repo = "${var.github_org}/${var.github_repo}"

  # principalSet that may impersonate the deploy SA.
  # - Branch-scoped if allowed_branch is set (tightest; relies on the provider's
  #   attribute_condition already restricting the pool to this repository).
  # - Otherwise repository-scoped: any ref in this repository.
  principal_set = var.allowed_branch == null ? "principalSet://iam.googleapis.com/${google_iam_workload_identity_pool.github.name}/attribute.repository/${local.repo}" : "principalSet://iam.googleapis.com/${google_iam_workload_identity_pool.github.name}/attribute.ref/refs/heads/${var.allowed_branch}"
}

resource "google_iam_workload_identity_pool" "github" {
  project                   = var.project_id
  workload_identity_pool_id = var.pool_id
  display_name              = var.pool_display_name
  description               = "OIDC identity pool for GitHub Actions (keyless CI auth via WIF)."
}

resource "google_iam_workload_identity_pool_provider" "github" {
  project                            = var.project_id
  workload_identity_pool_id          = google_iam_workload_identity_pool.github.workload_identity_pool_id
  workload_identity_pool_provider_id = var.provider_id
  display_name                       = "GitHub OIDC"
  description                        = "GitHub Actions OIDC provider for ${local.repo}."

  attribute_mapping = {
    "google.subject"             = "assertion.sub"
    "attribute.repository"       = "assertion.repository"
    "attribute.repository_owner" = "assertion.repository_owner"
    "attribute.ref"              = "assertion.ref"
  }

  # Gate the provider to tokens issued for THIS repository only. Tokens from any
  # other repo (including forks) are rejected before they can reach an SA.
  attribute_condition = "assertion.repository == \"${local.repo}\""

  oidc {
    issuer_uri = "https://token.actions.githubusercontent.com"
  }
}

# Keyless CI identity. No JSON key is ever created; GitHub Actions impersonates
# this SA through WIF (see ADR 0004 / secrets-sops.md).
resource "google_service_account" "deploy" {
  project      = var.project_id
  account_id   = var.service_account_id
  display_name = var.service_account_display_name
  description  = "GitHub Actions deploy identity (impersonated via Workload Identity Federation; no JSON keys)."
}

# Allow the restricted GitHub principal to impersonate the deploy SA.
resource "google_service_account_iam_member" "wif_impersonation" {
  service_account_id = google_service_account.deploy.name
  role               = "roles/iam.workloadIdentityUser"
  member             = local.principal_set
}

# Read-only PLAN identity for the infra-plan workflow (PR previews). Separate from the deploy SA so
# a plan can never mutate: it is granted only project viewer + state read (see iam.md / bootstrap).
resource "google_service_account" "plan" {
  project      = var.project_id
  account_id   = var.plan_service_account_id
  display_name = var.plan_service_account_display_name
  description  = "GitHub Actions read-only plan identity (impersonated via Workload Identity Federation; no JSON keys)."
}

resource "google_service_account_iam_member" "plan_wif_impersonation" {
  service_account_id = google_service_account.plan.name
  role               = "roles/iam.workloadIdentityUser"
  member             = local.principal_set
}
