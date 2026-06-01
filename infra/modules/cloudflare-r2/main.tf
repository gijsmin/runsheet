# Object storage bucket. jurisdiction = "eu" is the data-residency / legal boundary;
# location is a best-effort physical placement hint, honored only at first creation
# (it cannot move existing data later — get it right on the first apply).
#
# This module creates ONLY the bucket. R2 access keys (R2_ACCESS_KEY_ID,
# R2_SECRET_ACCESS_KEY, R2_ENDPOINT, R2_BUCKET) are delivered to the runtime via the
# existing SOPS -> Secret Manager pipeline (the `secrets` stack), never created here.
resource "cloudflare_r2_bucket" "this" {
  account_id    = var.account_id
  name          = var.bucket_name
  jurisdiction  = var.jurisdiction
  location      = var.location
  storage_class = var.storage_class
}
