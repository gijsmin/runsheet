variable "project_id" {
  type        = string
  description = "Shared GCP project that owns the SOPS KMS keyring and key."
}

variable "location" {
  type        = string
  description = "KMS location for the keyring (e.g. europe-west4)."
  default     = "europe-west4"
}

variable "keyring_name" {
  type        = string
  description = "KMS key ring name."
  default     = "sops"
}

variable "key_name" {
  type        = string
  description = "KMS crypto key name used by SOPS."
  default     = "sops"
}

variable "rotation_period" {
  type        = string
  description = "Automatic rotation period for the crypto key. Defaults to 90 days (\"7776000s\"). Set to null to disable automatic rotation."
  default     = "7776000s"
}

variable "decrypter_members" {
  type        = list(string)
  description = "Members granted roles/cloudkms.cryptoKeyDecrypter (e.g. the CI deploy SA that decrypts SOPS at deploy/sync time)."
  default     = []
}

variable "encrypter_decrypter_members" {
  type        = list(string)
  description = "Members granted roles/cloudkms.cryptoKeyEncrypterDecrypter (e.g. operators who re-encrypt SOPS payloads with KMS). Empty by default — CI needs decrypt only."
  default     = []
}
