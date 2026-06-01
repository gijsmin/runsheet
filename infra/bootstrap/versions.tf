terraform {
  required_version = ">= 1.5"

  required_providers {
    google = {
      source  = "hashicorp/google"
      version = "~> 7.0"
    }
  }

  # NOTE: bootstrap intentionally has NO backend block — it uses LOCAL state initially.
  # It creates the GCS state bucket that the dev/prd stacks (and, optionally, this stack
  # later) use as a remote backend. See README.md → "Migrating bootstrap to remote state".
}
