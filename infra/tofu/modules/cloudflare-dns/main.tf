# Proxied DNS records for the zone. Marketing (apex), dashboard (app), and www all point
# at the relevant Pages project's *.pages.dev subdomain (passed in as record content).
# Proxied (orange-cloud) records get Cloudflare's CDN/WAF/TLS and must use ttl = 1 (auto).
resource "cloudflare_dns_record" "this" {
  # When var.domain (the apex) is itself a Pages custom domain, Cloudflare already manages a
  # Workers record at that host — skip our own apex record to avoid a 400. See variables.tf.
  for_each = var.apex_managed_by_pages ? { for k, r in var.records : k => r if r.name != var.domain } : var.records

  zone_id = var.zone_id
  name    = each.value.name
  type    = each.value.type
  content = each.value.content
  proxied = each.value.proxied
  ttl     = each.value.proxied ? 1 : each.value.ttl
  comment = "managed_by=terraform"
}

# www -> apex 301. www still needs a (proxied) DNS record above so Cloudflare answers for it;
# this dynamic-redirect rule rewrites the host to the apex before the Pages project serves.
# Canonical URLs in the marketing site already point at the apex, so this just removes the
# duplicate host. Toggle off (and rely on canonical tags alone) if the rule is undesired.
resource "cloudflare_ruleset" "www_redirect" {
  count = var.enable_www_redirect ? 1 : 0

  zone_id = var.zone_id
  name    = "www-to-apex"
  kind    = "zone"
  phase   = "http_request_dynamic_redirect"

  rules = [{
    ref         = "www_to_apex_301"
    description = "Redirect www.${var.domain} to the apex (301)."
    expression  = "(http.host eq \"www.${var.domain}\")"
    action      = "redirect"
    action_parameters = {
      from_value = {
        status_code           = 301
        preserve_query_string = true
        target_url = {
          expression = "concat(\"https://${var.domain}\", http.request.uri.path)"
        }
      }
    }
  }]
}
