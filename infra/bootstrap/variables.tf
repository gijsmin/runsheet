variable "project_id" {
  type        = string
  description = "Shared GCP project ID. EXAMPLE PLACEHOLDER: ado-shared. No real project ID is committed; set it in terraform.tfvars."
  default     = "ado-shared"
}

variable "region" {
  type        = string
  description = "Default region for Artifact Registry and KMS."
  default     = "europe-west4"
}

variable "enabled_services" {
  type        = list(string)
  description = "Shared-project Google service APIs to enable for the bootstrap foundation and later shared stacks."
  default = [
    "cloudresourcemanager.googleapis.com",
    "serviceusage.googleapis.com",
    "iam.googleapis.com",
    "iamcredentials.googleapis.com",
    "sts.googleapis.com",
    "artifactregistry.googleapis.com",
    "cloudkms.googleapis.com",
    "storage.googleapis.com",
    # Cross-project quota: the CI deploy SA lives in THIS (shared) project, so its run/sqladmin API
    # calls that do NOT go through a Terraform provider — `gcloud run services describe` (config-only
    # digest resolution) and the Cloud SQL Auth Proxy (CI migrations) — quota against this project and
    # 403 unless the APIs are enabled here. (Alternative: pass --quota-project <env> on those calls;
    # see infra/scripts/{resolve-image-digest,migrate-via-proxy}.sh. Terraform's own cross-project
    # calls already bill the env project via root.hcl user_project_override.)
    "run.googleapis.com",
    "sqladmin.googleapis.com",
  ]
}

# --- Terraform state bucket ---

variable "state_bucket_name" {
  type        = string
  description = "Globally-unique GCS bucket name for Terraform remote state. EXAMPLE: ado-shared-tfstate."
  default     = "ado-tfstate"
}

variable "state_bucket_location" {
  type        = string
  description = "Location for the Terraform state bucket."
  default     = "europe-west4"
}

# --- Artifact Registry ---

variable "artifact_registry_repository_id" {
  type        = string
  description = "Artifact Registry Docker repository ID."
  default     = "runsheet"
}

variable "artifact_registry_immutable_tags" {
  type        = bool
  description = "Enable immutable tags. Keep false — we deploy by digest, not by tag."
  default     = false
}

# --- GitHub OIDC / Workload Identity Federation ---

variable "github_org" {
  type        = string
  description = "GitHub organization/owner of the repository. EXAMPLE PLACEHOLDER (set in terraform.tfvars)."
  default     = "gijsmin"
}

variable "github_repo" {
  type        = string
  description = "GitHub repository name permitted to impersonate the deploy SA. EXAMPLE PLACEHOLDER (set in terraform.tfvars)."
  default     = "runsheet"
}

variable "wif_pool_id" {
  type        = string
  description = "Workload Identity Pool ID."
  default     = "github-pool"
}

variable "wif_provider_id" {
  type        = string
  description = "Workload Identity Pool Provider ID."
  default     = "github-oidc"
}

variable "deploy_service_account_id" {
  type        = string
  description = "Account ID (local part) for the GitHub Actions deploy service account."
  default     = "github-deploy"
}

variable "deploy_allowed_branch" {
  type        = string
  description = "If set (e.g. \"main\"), only that branch may impersonate the deploy SA. Null allows any ref in the repository (still gated to this repo)."
  default     = null
}

# --- SOPS KMS ---

variable "kms_location" {
  type        = string
  description = "Location for the SOPS KMS key ring."
  default     = "europe-west4"
}

variable "kms_keyring_name" {
  type        = string
  description = "SOPS KMS key ring name."
  default     = "sops"
}

variable "kms_key_name" {
  type        = string
  description = "SOPS KMS crypto key name."
  default     = "sops"
}

variable "kms_rotation_period" {
  type        = string
  description = "Crypto key rotation period for the SOPS key. Defaults to 90 days (\"7776000s\"). Set to null to disable automatic rotation."
  default     = "7776000s"
}

variable "sops_kms_encrypter_decrypter_members" {
  type        = list(string)
  description = "Optional members (e.g. an operator group) granted encrypt+decrypt on the SOPS key. The CI deploy SA gets decrypt-only automatically. EXAMPLE: [\"group:platform@example.com\"]."
  default     = []
}

# --- CI deploy-SA foundation roles on the per-environment projects (see ci-foundation-iam.tf) ---

variable "ci_foundation_env_project_ids" {
  type        = list(string)
  description = "Per-environment GCP project IDs whose FOUNDATION stacks the CI deploy SA applies via infra-apply.yml. The deploy SA is granted ci_foundation_roles on each (operator-run; see iam.md §3)."
  default     = ["ado-dev", "ado-prd"]
}

variable "ci_foundation_roles" {
  type        = list(string)
  description = "Roles granted to the CI deploy SA on each ci_foundation_env_project_ids project so infra-apply can manage the foundation stacks (project-services, network, cloud-sql, iam, secrets, pubsub). Least-broad set that works; tighten if a stack's needs shrink."
  default = [
    "roles/serviceusage.serviceUsageAdmin",
    "roles/compute.networkAdmin",
    "roles/servicenetworking.networksAdmin",
    "roles/cloudsql.admin",
    "roles/secretmanager.admin",
    "roles/pubsub.admin",
    "roles/iam.serviceAccountAdmin",
    "roles/resourcemanager.projectIamAdmin",
  ]
}

variable "ci_deploy_roles" {
  type        = list(string)
  description = "Roles granted to the CI deploy SA on each ci_foundation_env_project_ids project so deploy.yml can apply the cloud-run-{api,worker} stacks: roles/run.admin (manage the Cloud Run service) and roles/iam.serviceAccountUser (deploy revisions that run AS the api/worker runtime SAs). Separate from ci_foundation_roles (which cover the foundation stacks); both are operator-granted from bootstrap."
  default = [
    "roles/run.admin",
    "roles/iam.serviceAccountUser",
  ]
}

variable "ci_image_pull_env_project_ids" {
  type        = list(string)
  description = "Env projects whose Cloud Run service agent (service-<number>@serverless-robot-prod) is granted artifactregistry.reader on the shared repo so Cloud Run can pull images. List a project here ONLY once it has enabled/used run.googleapis.com — the agent must already exist, or Artifact Registry setIamPolicy rejects the binding ('does not exist'). Add ado-prd when its foundation + first deploy land. Subset of ci_foundation_env_project_ids."
  default     = ["ado-dev"]
}
