#!/usr/bin/env bash
# Resolve an Artifact Registry image to its immutable digest ref (…/<svc>@sha256:<digest>).
# NEVER builds — promotion/roll reuse existing images only.
#
# Modes:
#   tag      resolve-image-digest.sh tag <service> <tag>       # e.g. api sha-<gitsha>; FAILS if absent
#            (retained for explicit pin/rollback; no workflow uses it now — release-production promotes
#             via `current dev`. deploy.yml + roll-cloud-run.sh use `current`.)
#   current  resolve-image-digest.sh current <env> <service>   # the currently-deployed <env>-<svc> image
#
# Env:
#   tag mode:      GCP_ARTIFACT_REGISTRY (…/<project>/runsheet)
#   current mode:  GCP_PROJECT_ID|PROJECT  and  GCP_REGION|REGION
# Prints the full digest ref to stdout.
set -euo pipefail

mode="${1:-}"
case "$mode" in
  tag)
    svc="${2:?service (api|worker)}"
    tag="${3:?tag (e.g. sha-<gitsha>)}"
    AR="${GCP_ARTIFACT_REGISTRY:?GCP_ARTIFACT_REGISTRY is required}"
    ref="${AR}/${svc}:${tag}"
    digest="$(gcloud artifacts docker images describe "$ref" --format='value(image_summary.digest)' 2>/dev/null || true)"
    [ -n "$digest" ] || {
      echo "error: image not found in Artifact Registry: $ref" >&2
      echo "       promotion never rebuilds — build it on the dev deploy first." >&2
      exit 1
    }
    echo "${AR}/${svc}@${digest}"
    ;;
  current)
    env="${2:?env (dev|prd)}"
    svc="${3:?service (api|worker)}"
    project="${GCP_PROJECT_ID:-${PROJECT:-}}"
    region="${GCP_REGION:-${REGION:-}}"
    [ -n "$project" ] && [ -n "$region" ] || { echo "error: GCP_PROJECT_ID/GCP_REGION (or PROJECT/REGION) required" >&2; exit 2; }
    # Bill the run.googleapis.com quota to the service's own (env) project, not the deploy SA's home
    # (shared) project, so shared need not enable run. The `gcloud artifacts` call below deliberately
    # keeps the default quota (shared), where the registry lives.
    cur="$(CLOUDSDK_BILLING_QUOTA_PROJECT="$project" gcloud run services describe "${env}-${svc}" --project "$project" --region "$region" \
      --format='value(spec.template.spec.containers[0].image)' 2>/dev/null || true)"
    [ -n "$cur" ] || { echo "error: ${env}-${svc} is not deployed" >&2; exit 1; }
    case "$cur" in
      *@sha256:*) echo "$cur" ;;
      *)
        d="$(gcloud artifacts docker images describe "$cur" --format='value(image_summary.digest)')"
        echo "${cur%%:*}@${d}"
        ;;
    esac
    ;;
  *)
    echo "usage: $0 tag <service> <tag> | current <env> <service>" >&2
    exit 2
    ;;
esac
