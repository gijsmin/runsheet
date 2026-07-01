variable "account_id" {
  type        = string
  description = "Cloudflare account ID that owns the Zero Trust organization."
}

variable "apps" {
  type = map(object({
    name   = string
    domain = string # full single-level hostname, e.g. logs.runsheet.events or logs-dev.runsheet.events
  }))
  description = "Logical key => Access application. One self-hosted app per PRIVATE tool hostname (logs/monitor/uptime). The public status page must NOT be listed here."
}

variable "allowed_emails" {
  type        = list(string)
  description = "Individual emails allowed through Access (verified by Cloudflare One-time PIN unless a richer IdP is configured)."
  default     = []
}

variable "allowed_email_domains" {
  type        = list(string)
  description = "Email domains allowed through Access (e.g. the Google Workspace domain runsheet.events)."
  default     = []
}

variable "session_duration" {
  type        = string
  description = "Access session lifetime (Go duration, e.g. 24h)."
  default     = "24h"
}
