output "keyring_id" {
  description = "Full KMS key ring resource ID."
  value       = google_kms_key_ring.this.id
}

output "crypto_key_id" {
  description = "Full crypto key resource ID. Use as the `gcp_kms` value in .sops.yaml."
  value       = google_kms_crypto_key.sops.id
}

output "crypto_key_name" {
  description = "Crypto key short name."
  value       = google_kms_crypto_key.sops.name
}
