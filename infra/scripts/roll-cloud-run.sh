#!/usr/bin/env bash
# Roll a NEW Cloud Run revision for an EXISTING service by reusing its current image digest and
# bumping a revision annotation — makes a secret-only (or config-only) change take effect WITHOUT
# a rebuild. No-op (exit 0) if the service is not deployed yet.
#
# Usage:  infra/scripts/roll-cloud-run.sh <dev|prd> <api|worker> <revision-id> [secret|config|manual]
# Env:    GCP_PROJECT_ID, GCP_REGION (required); TG_TF_PATH=tofu (engine).
#
# The optional 4th arg is the roll KIND; omit it for the legacy secret roll (sync-secrets.yml):
#   (omitted) secrets-revision only, no deploy-kind — byte-compatible with sync-secrets.yml.
#   secret    deploy-kind=secret, secrets-revision=<rev>  (break-glass: pick up a manual SM edit).
#   config    deploy-kind=config, config-revision=<rev>   (config-only roll).
#   manual    deploy-kind=manual, config-revision=<rev>   (operator-forced redeploy, no semantics).
#
# Resolves the current image via the shared infra/scripts/resolve-image-digest.sh (also used by
# deploy.yml and release-production.yml).
set -euo pipefail

env="${1:?usage: roll-cloud-run.sh <dev|prd> <api|worker> <revision-id> [secret|config|manual]}"
svc="${2:?service: api|worker}"
rev="${3:?revision id (e.g. <git-sha>-<run-id>)}"
kind="${4:-}" # optional: secret|config|manual. Omitted = legacy secret roll (sync-secrets.yml).
case "$env" in dev | prd) ;; *) echo "error: env must be dev|prd" >&2; exit 2 ;; esac
case "$svc" in api | worker) ;; *) echo "error: service must be api|worker" >&2; exit 2 ;; esac
case "$kind" in secret | config | manual | "") ;; *) echo "error: kind must be secret|config|manual" >&2; exit 2 ;; esac

root="$(cd "$(dirname "$0")/../.." && pwd)"
: "${GCP_PROJECT_ID:?GCP_PROJECT_ID is required}"
: "${GCP_REGION:?GCP_REGION is required}"
name="${env}-${svc}"

# Reuse the current image by digest via the shared resolver. Skip gracefully if not deployed yet.
image="$("$root/infra/scripts/resolve-image-digest.sh" current "$env" "$svc" 2>/dev/null || true)"
if [ -z "$image" ]; then
  echo "skip: $name is not deployed yet (nothing to roll)"
  exit 0
fi

# Export ONLY the annotation env vars the chosen kind needs; the service terragrunt.hcl filters out
# any that are empty (`if v != ""`), so unrelated annotations stay off the revision template.
unset RUNSHEET_DEPLOY_KIND RUNSHEET_SECRETS_REVISION RUNSHEET_CONFIG_REVISION
case "$kind" in
  "") export RUNSHEET_SECRETS_REVISION="$rev" ;; # legacy secret roll (sync-secrets.yml)
  secret) export RUNSHEET_DEPLOY_KIND="$kind" RUNSHEET_SECRETS_REVISION="$rev" ;;
  config | manual) export RUNSHEET_DEPLOY_KIND="$kind" RUNSHEET_CONFIG_REVISION="$rev" ;;
esac

echo "rolling $name with current image (digest ${image##*@}); deploy-kind=${kind:-\"(omitted legacy secret roll)\"} revision=$rev"
TF_VAR_image="$image" \
  terragrunt apply -auto-approve --working-dir "$root/infra/live/$env/cloud-run-$svc"
