#!/usr/bin/env bash
# Edit a SOPS secret in place via $EDITOR. sops decrypts in memory and re-encrypts on save —
# no plaintext is ever written to disk.
#
# Usage: infra/scripts/edit-secret.sh <path-to-.enc.yaml>
# Requires: sops, and gcloud Application Default Credentials with
#   roles/cloudkms.cryptoKeyEncrypterDecrypter on the SOPS key.
set -euo pipefail

file="${1:-}"
[ -n "$file" ] || { echo "usage: $0 <path-to-.enc.yaml>" >&2; exit 2; }
command -v sops >/dev/null 2>&1 || { echo "error: sops is not installed" >&2; exit 127; }

# `sops <file>` opens the decrypted content in $EDITOR and re-encrypts on save.
exec sops "$file"
