terraform {
  backend "s3" {
    bucket = "runsheet-tfstate"
    key    = "dev/cloudflare-pages-dashboard/default.tfstate"
    region = "auto"

    endpoints = { s3 = "https://1bfee1daa398cd0d6f9a8f09ed4e4de5.eu.r2.cloudflarestorage.com" }

    skip_credentials_validation = true
    skip_region_validation      = true
    skip_requesting_account_id  = true
    skip_metadata_api_check     = true
    skip_s3_checksum            = true
    use_path_style              = false
  }
}
