#!/usr/bin/env bash
# Sync SOPS-encrypted secret VALUES into GCP Secret Manager as new versions.
#
# Usage:  infra/scripts/sync-secrets.sh <dev|prd>
# Env:
#   GCP_PROJECT_ID   target project (required unless DRY_RUN=1)
#   SYNC_FILES       optional space/newline list of *.enc.yaml to sync; default: all in secrets/<env>
#   DRY_RUN=1        do not call gcloud; log intended actions (values are never printed)
#
# Safety (ADR 0004 / docs/secrets-sops.md): values live only in shell variables, are passed to
# gcloud via STDIN (never argv), are masked in GitHub Actions, and are never echoed. Best-effort
# dedup: if the identity can read the latest version, an identical value is skipped; otherwise a
# new version is added. Full dedup needs secretAccessor on each secret — see secrets-sops.md §3.
set -euo pipefail

env="${1:-}"
case "$env" in
  dev | prd) ;;
  *) echo "usage: $0 <dev|prd>" >&2; exit 2 ;;
esac

root="$(cd "$(dirname "$0")/../.." && pwd)"
secdir="$root/infra/secrets/$env"
[ -d "$secdir" ] || { echo "error: $secdir not found" >&2; exit 2; }
command -v sops >/dev/null 2>&1 || { echo "error: sops is not installed" >&2; exit 127; }
command -v jq >/dev/null 2>&1 || { echo "error: jq is not installed" >&2; exit 127; }

DRY_RUN="${DRY_RUN:-}"
PROJECT="${GCP_PROJECT_ID:-}"
[ -n "$PROJECT" ] || [ -n "$DRY_RUN" ] || { echo "error: GCP_PROJECT_ID is required" >&2; exit 2; }

sha256() { if command -v sha256sum >/dev/null 2>&1; then sha256sum | cut -d' ' -f1; else shasum -a 256 | cut -d' ' -f1; fi; }
# Register a value to be masked in GitHub Actions logs. Mask EACH line separately (a multi-line
# secret like a PEM key would not match as one blob) and escape the workflow-command metacharacters
# `%` and `\r` so the value can't break or inject the `::add-mask::` command.
mask() {
  [ -n "${GITHUB_ACTIONS:-}" ] || return 0
  printf '%s' "$1" | while IFS= read -r line || [ -n "$line" ]; do
    [ -n "$line" ] || continue
    line=${line//'%'/'%25'}
    line=${line//$'\r'/'%0D'}
    printf '::add-mask::%s\n' "$line"
  done
}

# Files to sync: explicit SYNC_FILES (filtered to *.enc.yaml), else every *.enc.yaml in the env dir.
files=()
if [ -n "${SYNC_FILES:-}" ]; then
  for f in $SYNC_FILES; do case "$f" in *.enc.yaml) [ -f "$f" ] && files+=("$f") ;; esac; done
else
  while IFS= read -r f; do files+=("$f"); done < <(find "$secdir" -maxdepth 1 -name '*.enc.yaml' | sort)
fi
if [ "${#files[@]}" -eq 0 ]; then echo "no *.enc.yaml to sync in $secdir (nothing to do)"; exit 0; fi

total=0
added=0
skipped=0
for file in "${files[@]}"; do
  echo "::group::sync $(basename "$file")"
  json="$(sops --decrypt --output-type json "$file")" # in-memory; never printed
  # Guard against a malformed/binary-encrypted file decrypting to a non-object: such a file would
  # otherwise yield zero keys and "succeed" silently.
  if ! printf '%s' "$json" | jq -e 'type == "object" and (length > 0)' >/dev/null 2>&1; then
    echo "::error::$(basename "$file") did not decrypt to a non-empty YAML mapping"
    exit 1
  fi
  while IFS= read -r key; do
    total=$((total + 1))
    # Keys must be UPPER_SNAKE env-var names (= Secret Manager container ids). Also rejects a
    # binary-encrypted file, which decrypts to a single lowercase `data` key.
    if ! printf '%s' "$key" | grep -qE '^[A-Z][A-Z0-9_]*$'; then
      echo "::error::invalid secret key '$key' in $(basename "$file") — expected UPPER_SNAKE_CASE matching a Secret Manager container id"
      exit 1
    fi
    val="$(printf '%s' "$json" | jq -r --arg k "$key" '.[$k]')"
    mask "$val"
    if [ -z "$val" ] || [ "$val" = "REPLACE_ME" ]; then
      echo "::error::$key is empty/placeholder in $(basename "$file") — fill it before syncing"
      exit 1
    fi
    newhash="$(printf '%s' "$val" | sha256)"
    # Best-effort dedup: skip if the current version already holds this value (needs read access).
    if [ -z "$DRY_RUN" ] && cur="$(gcloud secrets versions access latest --secret="$key" --project="$PROJECT" 2>/dev/null)"; then
      if [ "$(printf '%s' "$cur" | sha256)" = "$newhash" ]; then
        echo "unchanged: $key"
        skipped=$((skipped + 1))
        continue
      fi
    fi
    if [ -n "$DRY_RUN" ]; then
      echo "DRY_RUN add version: $key (sha256=${newhash:0:12})"
    else
      if ! printf '%s' "$val" | gcloud secrets versions add "$key" --project="$PROJECT" --data-file=- >/dev/null 2>&1; then
        echo "::error::failed to add a version for $key — does the container exist? apply live/$env/secrets first"
        exit 1
      fi
      echo "synced: $key (sha256=${newhash:0:12})"
    fi
    added=$((added + 1))
  done < <(printf '%s' "$json" | jq -r 'keys[]')
  echo "::endgroup::"
done
echo "secrets sync complete: env=$env files=${#files[@]} keys=$total added=$added unchanged=$skipped"
