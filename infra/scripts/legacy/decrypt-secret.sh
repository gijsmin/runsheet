#!/usr/bin/env bash
# Decrypt a SOPS secret file to STDOUT. NEVER writes a plaintext file to disk.
#
# Usage: infra/scripts/decrypt-secret.sh <path-to-.enc.yaml>
# Requires: sops, and gcloud Application Default Credentials with at least
#   roles/cloudkms.cryptoKeyDecrypter on the SOPS key.
#
# To inspect a single value without dumping all of them, pipe to your tool of choice, e.g.:
#   infra/scripts/decrypt-secret.sh infra/secrets/dev/api.enc.yaml | yq '.TOKEN_SECRET'
set -euo pipefail

file="${1:-}"
[ -n "$file" ] || { echo "usage: $0 <path-to-.enc.yaml>" >&2; exit 2; }
[ -f "$file" ] || { echo "error: no such file: $file" >&2; exit 2; }
command -v sops >/dev/null 2>&1 || { echo "error: sops is not installed" >&2; exit 127; }

sops --decrypt "$file"
