variable "account_id" {
  type        = string
  description = "Cloudflare account ID that owns the Pages project."
}

variable "project_name" {
  type        = string
  description = "Pages project name (e.g. runsheet-web-dev). MUST match the wrangler --project-name used by CI. Becomes <name>.pages.dev."
}

variable "custom_domain" {
  type        = string
  description = "Custom hostname to attach (e.g. dev.runsheet.events or app.dev.runsheet.events). The matching proxied CNAME is created by the cloudflare-dns stack, not here."
}

variable "production_branch" {
  type        = string
  description = "Branch treated as production for this direct-upload project."
  default     = "main"
}
