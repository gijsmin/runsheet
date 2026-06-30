# Prd environment inputs shared by all prd (Cloudflare) stacks.

locals {
  env = "prd"

  cloudflare_account_id = "1bfee1daa398cd0d6f9a8f09ed4e4de5"
  cloudflare_zone_id    = "9a07eb4d90a7e5ae6f87f5ce5a8f1409"

  domain                       = "runsheet.events"
  web_pages_project_name       = "runsheet-web-prd"
  dashboard_pages_project_name = "runsheet-dashboard-prd"
  external_pages_project_name  = "runsheet-external-prd"

  # The prd VM (kamal-proxy host). NOT provisioned yet — leave empty until the prd Elastic IP
  # exists. While empty, the cloudflare-dns stack creates NO internal-tools records (gated on
  # this value), so prd plan/apply stays inert for the tooling stack. Set it to roll out prd.
  vm_ip = ""
}
