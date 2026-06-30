# Object storage bucket. jurisdiction = "eu" is the data-residency / legal boundary;
# location is a best-effort physical placement hint, honored only at first creation
# (it cannot move existing data later — get it right on the first apply).
#
# This module creates ONLY the bucket. S3-compatible R2 access keys (S3_ACCESS_KEY_ID,
# S3_SECRET_ACCESS_KEY) are delivered to the runtime via the existing SOPS -> Secret
# Manager pipeline (the `secrets` stack), never created here.
resource "cloudflare_r2_bucket" "this" {
  account_id    = var.account_id
  name          = var.bucket_name
  jurisdiction  = var.jurisdiction
  location      = var.location
  storage_class = var.storage_class
}

# Public custom domain for the bucket (e.g. files.<domain>). Connecting it makes Cloudflare serve
# the bucket's objects over HTTPS at this hostname and manage the proxied DNS record automatically.
#
# A bucket with a custom domain is fully PUBLIC-READ by object key: only public-safe assets
# (template/email images, event images, logos, avatars) belong here. Private/sensitive files
# (documents, exports, attachments, anything with personal data) must go in a SEPARATE bucket
# instance created with custom_domain = "" (no public domain) and their own access mechanism.
resource "cloudflare_r2_custom_domain" "this" {
  count = var.custom_domain == "" ? 0 : 1

  account_id   = var.account_id
  bucket_name  = cloudflare_r2_bucket.this.name
  jurisdiction = var.jurisdiction
  zone_id      = var.zone_id
  domain       = var.custom_domain
  enabled      = true
  min_tls      = "1.2"
}
