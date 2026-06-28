variable "zone_id" {
  type        = string
  description = "Cloudflare zone ID for the managed domain."
}

variable "domain" {
  type        = string
  description = "Apex domain for the zone (e.g. dev.runsheet.events or runsheet.events). Used for the www -> apex redirect target."
}

variable "records" {
  type = map(object({
    name    = string
    type    = optional(string, "CNAME")
    content = string
    proxied = optional(bool, true)
    ttl     = optional(number, 1)
  }))
  description = "Logical key => DNS record. Pass FQDNs for `name` (apex = the domain, e.g. \"app.dev.runsheet.events\"). Proxied records are forced to ttl = 1 (automatic)."
}

variable "enable_www_redirect" {
  type        = bool
  description = "Create a www -> apex 301 dynamic-redirect rule. The records map must still include the www record so Cloudflare answers for it."
  default     = true
}

variable "apex_managed_by_pages" {
  type        = bool
  description = "Set true when var.domain is the zone APEX attached to a Cloudflare Pages project; Pages auto-creates a Workers-managed record at the apex, so this module skips its own record at that host (else apply fails with 400 record managed by Workers already exists on that host). Subdomain envs leave this false."
  default     = false
}
