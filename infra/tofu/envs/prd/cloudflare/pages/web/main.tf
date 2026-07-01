module "pages_web" {
  source = "../../../../../modules/cloudflare-pages"

  account_id        = var.cloudflare_account_id
  project_name      = var.web_pages_project_name
  custom_domain     = var.domain
  production_branch = "main"
}
