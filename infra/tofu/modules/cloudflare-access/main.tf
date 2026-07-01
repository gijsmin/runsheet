# Cloudflare Access (Zero Trust) for the internal tooling stack. Gates the PRIVATE tool
# hostnames (logs / monitor / uptime) at Cloudflare's edge; the public status page is
# intentionally not an Access app. Provider v5 schema: policies are a separate
# account-scoped resource, referenced from the application via `policies = [{ id, precedence }]`.
#
# NOTE: orange-cloud + Access does NOT, by itself, stop a direct hit on the origin IP with a
# tool Host header (the api shares the public 80/443 as a grey-cloud host). Each tool keeps its
# own login as the backstop — see docs/internal-tools/security.md ("origin-bypass").

# One shared allow-policy. By default Cloudflare verifies identity with One-time PIN (email
# OTP) to the allowed addresses; add a Google Workspace IdP later for SSO without changing this.
resource "cloudflare_zero_trust_access_policy" "admins" {
  account_id = var.account_id
  name       = "runsheet-admins"
  decision   = "allow"

  # OR across the matchers: any listed email, or anyone in a listed email domain.
  include = concat(
    [for e in var.allowed_emails : { email = { email = e } }],
    [for d in var.allowed_email_domains : { email_domain = { domain = d } }],
  )
}

# One self-hosted Access application per private admin hostname.
resource "cloudflare_zero_trust_access_application" "this" {
  for_each = var.apps

  account_id       = var.account_id
  name             = each.value.name
  domain           = each.value.domain
  type             = "self_hosted"
  session_duration = var.session_duration

  policies = [{
    id         = cloudflare_zero_trust_access_policy.admins.id
    precedence = 1
  }]
}

# NOTE: no Total TLS / Advanced Certificate Manager here. All tool hostnames are SINGLE-LEVEL
# (logs/monitor/uptime/status[-dev].runsheet.events), so free Universal SSL (apex + *.runsheet.events)
# already provides the edge certificate. The Cloudflare↔origin leg uses an Origin CA cert on
# kamal-proxy (see infra/secrets/<env>/tools-shared.env.enc + docs/internal-tools/domains.md).
