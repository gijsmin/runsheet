# CI deploy-SA FOUNDATION roles on the per-environment projects (dev/prd).
#
# infra-apply.yml runs `terragrunt run --all apply` for the foundation stacks (project-services,
# network, cloud-sql, iam, secrets, pubsub) as the github-deploy SA. Those roles must be granted by a
# privileged identity — a per-env stack can't grant the deploy SA the rights it needs to run that very
# stack (chicken-and-egg) — so they live in bootstrap, which the operator runs with owner on dev/prd.
# See iam.md §3. Additive `_iam_member` (never `_iam_binding`, which would drop other members).
locals {
  ci_foundation_bindings = {
    for pair in setproduct(var.ci_foundation_env_project_ids, var.ci_foundation_roles) :
    "${pair[0]}|${pair[1]}" => { project = pair[0], role = pair[1] }
  }
}

resource "google_project_iam_member" "deploy_foundation" {
  for_each = local.ci_foundation_bindings

  project = each.value.project
  role    = each.value.role
  member  = module.github_oidc.deploy_service_account_member
}

# CI deploy-SA APP-DEPLOY roles on dev/prd. deploy.yml has the deploy SA `terragrunt apply` the
# cloud-run-{api,worker} stacks: that needs run.admin (manage the Cloud Run service) and
# serviceAccountUser (a deployed revision RUNS AS the api/worker runtime SAs — actAs, which
# serviceAccountAdmin does NOT include). Same chicken-and-egg as the foundation roles — a stack
# can't grant the rights needed to apply itself — so granted here (operator-run), project-level.
resource "google_project_iam_member" "deploy_app" {
  for_each = {
    for pair in setproduct(var.ci_foundation_env_project_ids, var.ci_deploy_roles) :
    "${pair[0]}|${pair[1]}" => { project = pair[0], role = pair[1] }
  }

  project = each.value.project
  role    = each.value.role
  member  = module.github_oidc.deploy_service_account_member
}

# Cloud Run pulls images from the SHARED Artifact Registry repo as each env's per-project service
# agent — service-<PROJECT_NUMBER>@serverless-robot-prod.iam.gserviceaccount.com, NOT the runtime
# SA — so that agent needs repo-scoped artifactregistry.reader (granted via the artifact_registry
# module's reader_members in main.tf). It is granted from bootstrap, which owns the shared repo: a
# per-env stack can't, since the deploy SA holds only AR *writer* there, not admin. The agent must
# ALREADY EXIST: Artifact Registry setIamPolicy rejects a binding to a not-yet-created service agent
# ("does not exist"), so ci_image_pull_env_project_ids lists only deployed envs (the agent is
# created when an env first enables/uses run.googleapis.com). Add prd here once it is deployed.
data "google_project" "image_pull_env" {
  for_each = toset(var.ci_image_pull_env_project_ids)

  project_id = each.value
}

locals {
  cloud_run_image_pull_agents = [
    for proj in data.google_project.image_pull_env :
    "serviceAccount:service-${proj.number}@serverless-robot-prod.iam.gserviceaccount.com"
  ]
}
