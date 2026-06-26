#!/usr/bin/env bash
# Roll a NEW Cloud Run revision for an EXISTING service by reusing its current image digest and
# bumping a revision annotation — makes a secret-only (or config-only) change take effect WITHOUT
# a rebuild. No-op (exit 0) if the service is not deployed yet.
#
# Usage:  infra/scripts/roll-cloud-run.sh <dev|prd> <api|worker> <revision-id>
# Env:    GCP_PROJECT_ID, GCP_REGION (required); TG_TF_PATH=tofu (engine).
#
# NOTE: the current-image -> digest resolution here mirrors deploy.yml; PR5 factors it into a
# shared infra/scripts/resolve-image-digest.sh used by deploy / release / this script.
set -euo pipefail

env="${1:?usage: roll-cloud-run.sh <dev|prd> <api|worker> <revision-id>}"
svc="${2:?service: api|worker}"
rev="${3:?revision id (e.g. <git-sha>-<run-id>)}"
case "$env" in dev | prd) ;; *) echo "error: env must be dev|prd" >&2; exit 2 ;; esac
case "$svc" in api | worker) ;; *) echo "error: service must be api|worker" >&2; exit 2 ;; esac

root="$(cd "$(dirname "$0")/../.." && pwd)"
PROJECT="${GCP_PROJECT_ID:?GCP_PROJECT_ID is required}"
REGION="${GCP_REGION:?GCP_REGION is required}"
name="${env}-${svc}"

cur="$(gcloud run services describe "$name" --project "$PROJECT" --region "$REGION" \
  --format='value(spec.template.spec.containers[0].image)' 2>/dev/null || true)"
if [ -z "$cur" ]; then
  echo "skip: $name is not deployed yet (nothing to roll)"
  exit 0
fi

# The cloud-run module requires a digest; resolve a tag to its digest if necessary.
case "$cur" in
  *@sha256:*) image="$cur" ;;
  *)
    digest="$(gcloud artifacts docker images describe "$cur" --format='value(image_summary.digest)')"
    image="${cur%%:*}@${digest}"
    ;;
esac

echo "rolling $name with current image (digest ${image##*@}); secrets-revision=$rev"
RUNSHEET_SECRETS_REVISION="$rev" TF_VAR_image="$image" \
  terragrunt apply -auto-approve --working-dir "$root/infra/live/$env/cloud-run-$svc"
