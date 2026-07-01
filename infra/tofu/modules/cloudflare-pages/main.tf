# A Cloudflare Pages project in DIRECT-UPLOAD mode. CI uploads the built static assets via
# `wrangler pages deploy`, so there is intentionally no `source` (git integration) or
# `build_config` here — Terraform owns the project + custom domain, the pipeline owns builds.
resource "cloudflare_pages_project" "this" {
  account_id        = var.account_id
  name              = var.project_name
  production_branch = var.production_branch
}

# Attaches the custom domain to the project. NOTE (provider v5): this does NOT create the
# DNS record — the cloudflare-dns stack creates the proxied CNAME pointing the hostname at
# this project's *.pages.dev subdomain.
resource "cloudflare_pages_domain" "custom" {
  account_id   = var.account_id
  project_name = cloudflare_pages_project.this.name
  name         = var.custom_domain
}
