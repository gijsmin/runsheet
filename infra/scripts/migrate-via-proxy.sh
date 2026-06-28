#!/usr/bin/env bash
# Run DB migrations against Cloud SQL through the Cloud SQL Auth Proxy (the private IP is
# unreachable from a CI runner). Runs ONCE, before any Cloud Run apply — backward-compatible /
# expand-contract migrations only (see docs/operations.md). Shared by deploy.yml and the
# production release workflow.
#
# Env:
#   RUNTIME_DATABASE_URL   the runtime DATABASE_URL (its host is rewritten to the local proxy)
#   INSTANCE_CONNECTION    <project>:<region>:<instance>
# Requires: gcloud auth already set up (OIDC), node + pnpm workspace installed.
set -euo pipefail

: "${RUNTIME_DATABASE_URL:?RUNTIME_DATABASE_URL is required}"
: "${INSTANCE_CONNECTION:?INSTANCE_CONNECTION is required (<project>:<region>:<instance>)}"

CLOUD_SQL_PROXY_VERSION="v2.14.1"
CLOUD_SQL_PROXY_SHA256="e48115261929445f468ae7ae86be199781bafda56837c9f33644892df8d46997"

curl -fsSLo cloud-sql-proxy \
  "https://storage.googleapis.com/cloud-sql-connectors/cloud-sql-proxy/${CLOUD_SQL_PROXY_VERSION}/cloud-sql-proxy.linux.amd64"
echo "${CLOUD_SQL_PROXY_SHA256}  cloud-sql-proxy" | sha256sum -c -
chmod +x cloud-sql-proxy

# --quota-project bills the Cloud SQL Admin API calls to the instance's own (env) project, not the
# deploy SA's home (shared) project — so the shared project need not enable sqladmin. The project is
# the first field of INSTANCE_CONNECTION (<project>:<region>:<instance>); the caller needs
# serviceusage.services.use there (the deploy SA's serviceUsageAdmin covers it).
./cloud-sql-proxy --quota-project "${INSTANCE_CONNECTION%%:*}" --port 5432 "$INSTANCE_CONNECTION" &
PROXY_PID=$!
trap 'kill "$PROXY_PID" 2>/dev/null || true' EXIT

for _ in $(seq 1 30); do
  if (exec 3<>/dev/tcp/127.0.0.1/5432) 2>/dev/null; then break; fi
  sleep 1
done

# Migrate through the local proxy, never the private IP (unreachable from the runner).
MIGRATION_DATABASE_URL=$(node -e "const u=new URL(process.env.RUNTIME_DATABASE_URL); u.host='127.0.0.1:5432'; process.stdout.write(u.toString());")
DATABASE_URL="$MIGRATION_DATABASE_URL" pnpm --filter @runsheet/database db:migrate
