module "pages_dashboard" {
  source = "../../../../../modules/cloudflare-pages"

  account_id        = var.cloudflare_account_id
  project_name      = var.dashboard_pages_project_name
  custom_domain     = "app.${var.domain}"
  production_branch = "main"
}
