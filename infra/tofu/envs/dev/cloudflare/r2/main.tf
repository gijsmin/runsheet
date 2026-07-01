module "r2" {
  source = "../../../../modules/cloudflare-r2"

  account_id    = var.cloudflare_account_id
  bucket_name   = "runsheet-dev"
  jurisdiction  = "eu"
  location      = "weur"
  custom_domain = "files.${var.domain}"
  zone_id       = var.cloudflare_zone_id
}
