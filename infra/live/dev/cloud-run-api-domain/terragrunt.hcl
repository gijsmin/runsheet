include "root" {
  path = find_in_parent_folders("root.hcl")
}

terraform {
  source = "../../../modules/cloud-run-domain-mapping"
}

locals {
  env = read_terragrunt_config(find_in_parent_folders("env.hcl"))
}

# Maps the <env> API Cloud Run service to api.<domain> (Cloud Run managed domain + TLS). The required
# DNS-only CNAME -> ghs.googlehosted.com is mirrored into Cloudflare from the mapping output. The api
# service is owned by deploy.yml; this references it by name, so it must already be deployed.
inputs = {
  project_id   = local.env.locals.project_id
  region       = local.env.locals.region
  service_name = "${local.env.locals.env}-api"
  domain       = "api.${local.env.locals.domain}"
  zone_id      = local.env.locals.cloudflare_zone_id
}
