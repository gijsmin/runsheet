variable "project_id" {
  type        = string
  description = "Shared GCP project that hosts the Workload Identity pool and deploy service account."
}

variable "pool_id" {
  type        = string
  description = "Workload Identity Pool ID."
  default     = "github-pool"
}

variable "pool_display_name" {
  type        = string
  description = "Display name for the Workload Identity Pool."
  default     = "GitHub Actions"
}

variable "provider_id" {
  type        = string
  description = "Workload Identity Pool Provider ID."
  default     = "github-oidc"
}

variable "github_org" {
  type        = string
  description = "GitHub organization/owner that owns the repository (example placeholder; no real value committed)."
}

variable "github_repo" {
  type        = string
  description = "GitHub repository name allowed to use this provider (example placeholder)."
}

variable "service_account_id" {
  type        = string
  description = "Account ID (local part) for the deploy service account."
  default     = "github-deploy"
}

variable "service_account_display_name" {
  type        = string
  description = "Display name for the deploy service account."
  default     = "GitHub Actions deploy"
}

variable "allowed_branch" {
  type        = string
  description = "If set (e.g. \"main\"), only workflows on this branch may impersonate the deploy SA. If null, any ref in the repository may (still gated to this repository by the provider attribute condition). Recommended: set to your default branch for deploys."
  default     = null
}

variable "plan_service_account_id" {
  type        = string
  description = "Account ID (local part) for the read-only plan service account used by the infra-plan / PR-preview workflow. Kept SEPARATE from the deploy SA so a plan can never mutate. Granted only state read (here) + project viewer (by the dev/prd stacks or the operator — see iam.md)."
  default     = "github-plan"
}

variable "plan_service_account_display_name" {
  type        = string
  description = "Display name for the read-only plan service account."
  default     = "GitHub Actions plan (read-only)"
}
