resource "google_kms_key_ring" "this" {
  project  = var.project_id
  name     = var.keyring_name
  location = var.location
}

# Symmetric ENCRYPT_DECRYPT key — what SOPS uses to wrap/unwrap the data key.
# NOTE: KMS key rings and keys cannot be hard-deleted. Destroying this resource only
# removes it from Terraform state and schedules key-version destruction; the ring remains.
resource "google_kms_crypto_key" "sops" {
  name     = var.key_name
  key_ring = google_kms_key_ring.this.id
  purpose  = "ENCRYPT_DECRYPT"

  rotation_period = var.rotation_period
}

# Key-scoped IAM (least privilege): grants apply to THIS key only.
# CI gets decrypt-only; encrypt is reserved for operators who re-encrypt SOPS payloads.
resource "google_kms_crypto_key_iam_member" "decrypters" {
  for_each = toset(var.decrypter_members)

  crypto_key_id = google_kms_crypto_key.sops.id
  role          = "roles/cloudkms.cryptoKeyDecrypter"
  member        = each.value
}

resource "google_kms_crypto_key_iam_member" "encrypter_decrypters" {
  for_each = toset(var.encrypter_decrypter_members)

  crypto_key_id = google_kms_crypto_key.sops.id
  role          = "roles/cloudkms.cryptoKeyEncrypterDecrypter"
  member        = each.value
}
