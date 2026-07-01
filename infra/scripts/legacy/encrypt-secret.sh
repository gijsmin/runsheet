#!/usr/bin/env bash
# Encrypt a SOPS secret file IN PLACE using the rules in infra/secrets/.sops.yaml (GCP KMS).
#
# Usage: infra/scripts/encrypt-secret.sh <path-to-.enc.yaml>
# Requires: sops, and gcloud Application Default Credentials with
#   roles/cloudkms.cryptoKeyEncrypterDecrypter on the SOPS key (gcloud auth application-default login).
# Refuses *.example templates and files that are already encrypted (use edit-secret.sh for those).
set -euo pipefail

file="${1:-}"
[ -n "$file" ] || { echo "usage: $0 <path-to-.enc.yaml>" >&2; exit 2; }
[ -f "$file" ] || { echo "error: no such file: $file" >&2; exit 2; }

case "$file" in
  *.example) echo "error: refusing to encrypt a template ($file). Copy it to a real *.enc.yaml first." >&2; exit 2 ;;
  *.enc.yaml | *.enc.yml) : ;;
  *) echo "error: expected a *.enc.yaml file, got: $file" >&2; exit 2 ;;
esac

command -v sops >/dev/null 2>&1 || { echo "error: sops is not installed" >&2; exit 127; }

# Already encrypted? `sops -d` succeeds on an encrypted file; bail to avoid double-encryption.
if sops --decrypt "$file" >/dev/null 2>&1; then
  echo "error: $file is already SOPS-encrypted. Use infra/scripts/edit-secret.sh to change it." >&2
  exit 1
fi

sops --encrypt --in-place "$file"
echo "encrypted in place: $file"
