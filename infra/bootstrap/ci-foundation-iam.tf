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
