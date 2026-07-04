#!/usr/bin/env bash
# Shared helpers for infra/scripts/* (source, do not execute). Fail-fast everywhere.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../.." && pwd)"

# Validate the environment argument; echoes it back.
require_env() {
  case "${1:-}" in
    dev | prd) printf '%s' "$1" ;;
    *)
      echo "error: environment must be 'dev' or 'prd' (got '${1:-}')" >&2
      exit 2
      ;;
  esac
}

require_arg() { # <value> <name>
  [ -n "${1:-}" ] || {
    echo "error: missing required argument: $2" >&2
    exit 2
  }
  printf '%s' "$1"
}

need() { command -v "$1" >/dev/null 2>&1 || { echo "error: '$1' is not installed" >&2; exit 127; }; }

# Minimal reader for the fixed-format infra/ansible/inventory/<env>.yml files.
host_value() { # <env> <key>
  local file="$ROOT/infra/ansible/inventory/$1.yml"
  local field
  [ -f "$file" ] || {
    echo "error: missing $file (copy inventory/$1.yml.example and set ansible_host)" >&2
    exit 2
  }
  case "$2" in
    ssh_user) field="ansible_user" ;;
    api) field="api_domain" ;;
    *) field="$2" ;;
  esac
  awk -v k="$field:" '$1==k {print $2; exit}' "$file"
}

ssh_target() { printf '%s@%s' "$(host_value "$1" ssh_user)" "$(host_value "$1" api)"; }

# Decrypt a SOPS dotenv secret to stdout (never writes plaintext to disk).
decrypt_env() { # <env> <name>
  local file="$ROOT/infra/secrets/$1/$2.env.enc"
  [ -f "$file" ] || {
    echo "error: missing $file — create it from $2.env.enc.example and encrypt with infra/scripts/encrypt-secret" >&2
    exit 2
  }
  need sops
  sops --decrypt --input-type dotenv --output-type dotenv "$file"
}

# Read one KEY's value from decrypted dotenv text on stdin.
dotenv_value() { awk -F= -v k="$1" '$1==k {sub(/^[^=]*=/, ""); print; exit}'; }
