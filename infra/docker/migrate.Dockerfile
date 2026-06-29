# syntax=docker/dockerfile:1.7
#
# Migration runner image for @runsheet/database (drizzle-kit migrate).
#
# NOT distroless — drizzle-kit is a dev dependency and the migrator is a short-lived
# one-off, not a long-running service. Build from the REPO ROOT (the whole pnpm
# workspace is the context):
#   docker build -f infra/docker/migrate.Dockerfile -t ghcr.io/gijsmin/runsheet-migrator:<git-sha> .
#
# Run ON the VM via SSH against the local Postgres (host networking so 127.0.0.1 is
# the host; nothing is installed on the host itself):
#   docker run --rm --network=host -e DATABASE_URL=postgres://...@127.0.0.1:5432/runsheet \
#     ghcr.io/gijsmin/runsheet-migrator:<git-sha>

FROM node:24-bookworm-slim@sha256:242549cd46785b480c832479a730f4f2a20865d61ea2e404fdb2a5c3d3b73ecf AS base
ENV PNPM_HOME=/pnpm \
    PATH=/pnpm:$PATH \
    CI=1
RUN corepack enable
WORKDIR /repo

# ---- Pruner: isolate @runsheet/database + its workspace deps (cache-friendly) ----
FROM base AS pruner
COPY . .
RUN pnpm dlx turbo@2.9.15 prune @runsheet/database --docker

# ---- Build: install deps (incl. dev → drizzle-kit), copy migrations + schema ----
FROM base AS build
COPY --from=pruner /repo/out/json/ ./
COPY --from=pruner /repo/out/pnpm-lock.yaml ./pnpm-lock.yaml
COPY --from=pruner /repo/out/pnpm-workspace.yaml ./pnpm-workspace.yaml
# Full install (no --prod): drizzle-kit is a devDependency and is required to migrate.
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
    pnpm install --frozen-lockfile
COPY --from=pruner /repo/out/full/ ./

# drizzle-kit reads drizzle.config.ts (schema + ./migrations) and DATABASE_URL from
# the environment. The migrations journal + SQL ship in the pruned package source.
WORKDIR /repo/packages/database
CMD ["pnpm", "exec", "drizzle-kit", "migrate"]
