module "pages_external" {
  source = "../../../../../modules/cloudflare-pages"

  account_id        = var.cloudflare_account_id
  project_name      = var.external_pages_project_name
  custom_domain     = "external.${var.domain}"
  production_branch = "main"
}
