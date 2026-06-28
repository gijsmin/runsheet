# Phase 1 bootstrap: the shared-project foundation that everything else builds on.
# Local state only (no backend) — this stack CREATES the remote-state bucket.
# It must NOT contain any dev/prd runtime infrastructure.

# Enable the shared-project APIs first; other modules depend on this.
module "project_services" {
  source = "../modules/project-services"

  project_id = var.project_id
  services   = var.enabled_services
}

# Keyless CI identity (WIF) + the deploy service account that CI impersonates.
# Created before the resource modules so their IAM grants can reference the SA member.
module "github_oidc" {
  source = "../modules/github-oidc"

  project_id         = var.project_id
  pool_id            = var.wif_pool_id
  provider_id        = var.wif_provider_id
  github_org         = var.github_org
  github_repo        = var.github_repo
  service_account_id = var.deploy_service_account_id
  allowed_branch     = var.deploy_allowed_branch

  depends_on = [module.project_services]
}

# GCS bucket for Terraform remote state (versioned, UBLA, public access prevented).
module "tfstate_bucket" {
  source = "../modules/tfstate"

  project_id        = var.project_id
  name              = var.state_bucket_name
  location          = var.state_bucket_location
  enable_versioning = true

  # The CI deploy SA needs read/write access to remote state for the dev/prd stacks.
  # Scoped to THIS bucket only. (One bucket holds all stack states by prefix, so this
  # is broader than a single stack — narrow with per-stack buckets/conditions later if needed.)
  object_admin_members = [module.github_oidc.deploy_service_account_member]

  # The read-only plan SA can READ state for PR-preview plans, but never write it.
  object_viewer_members = [module.github_oidc.plan_service_account_member]

  depends_on = [module.project_services]
}

# Shared Artifact Registry Docker repository.
module "artifact_registry" {
  source = "../modules/artifact-registry"

  project_id     = var.project_id
  location       = var.region
  repository_id  = var.artifact_registry_repository_id
  description    = "Runsheet container images (api/web/worker)."
  immutable_tags = var.artifact_registry_immutable_tags

  # CI pushes images (deploy by digest, no :latest). Scoped to THIS repository only.
  writer_members = [module.github_oidc.deploy_service_account_member]

  # dev/prd Cloud Run service agents pull images from here (cross-project). The agent identities
  # are derived from the env project numbers in ci-foundation-iam.tf.
  reader_members = local.cloud_run_image_pull_agents

  depends_on = [module.project_services]
}

# SOPS KMS key for CI decryption of SOPS-encrypted secrets.
module "sops_kms" {
  source = "../modules/sops-kms"

  project_id      = var.project_id
  location        = var.kms_location
  keyring_name    = var.kms_keyring_name
  key_name        = var.kms_key_name
  rotation_period = var.kms_rotation_period

  # CI decrypts SOPS at deploy/sync time → decrypt-only (least privilege).
  decrypter_members = [module.github_oidc.deploy_service_account_member]

  # Optional operators who re-encrypt SOPS payloads with KMS (empty by default).
  encrypter_decrypter_members = var.sops_kms_encrypter_decrypter_members

  depends_on = [module.project_services]
}

# IAM SCOPE NOTE (least privilege):
# In the SHARED project the deploy SA gets ONLY what bootstrap needs — Artifact Registry writer
# (repo-scoped), Terraform state objectAdmin (bucket-scoped), and SOPS KMS decrypt (key-scoped); no
# project-wide owner/editor. Its dev/prd FOUNDATION-apply roles are granted here too — operator-run,
# owner on dev/prd — in ci-foundation-iam.tf, because a per-env stack can't grant the deploy SA the
# rights it needs to run that very stack (chicken-and-egg). Cloud Run RUNTIME SAs and their grants
# still come from the per-env stacks. Revisit and tighten as stacks land.
