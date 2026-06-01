output "project_name" {
  description = "Pages project name (pass as the wrangler --project-name)."
  value       = cloudflare_pages_project.this.name
}

output "subdomain" {
  description = "The project's *.pages.dev hostname — used as the CNAME target in cloudflare-dns."
  value       = cloudflare_pages_project.this.subdomain
}

output "custom_domain" {
  description = "Custom domain attached to the project."
  value       = cloudflare_pages_domain.custom.name
}
