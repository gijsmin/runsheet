# Maps a custom domain to an existing Cloud Run (fully managed) service. Google provisions and serves
# a managed TLS certificate; europe-west4 supports domain mappings. The service is owned elsewhere
# (deploy.yml) and only referenced by name here, so it MUST already be deployed before this applies.
resource "google_cloud_run_domain_mapping" "this" {
  location = var.region
  name     = var.domain
  project  = var.project_id

  metadata {
    namespace = var.project_id
    labels    = var.labels
  }

  spec {
    route_name = var.service_name
  }
}

# Mirror the DNS record Cloud Run requires, exactly as the mapping reports it. A subdomain mapping
# returns a single CNAME -> ghs.googlehosted.com (resource_records[0]); we read it from the mapping
# output rather than hardcoding. DNS-only (NOT proxied): Google terminates TLS and validates the
# managed certificate over this record, so Cloudflare must not proxy it.
#
# NOTE: this assumes a single required record (true for subdomains). An apex mapping returns several
# A/AAAA records and would need a for_each — which cannot depend on this computed output in one apply.
resource "cloudflare_dns_record" "this" {
  zone_id = var.zone_id
  name    = var.domain
  type    = google_cloud_run_domain_mapping.this.status[0].resource_records[0].type
  content = trimsuffix(google_cloud_run_domain_mapping.this.status[0].resource_records[0].rrdata, ".")
  proxied = false
  ttl     = 300
  comment = "managed_by=terraform (cloud-run-domain-mapping)"
}
