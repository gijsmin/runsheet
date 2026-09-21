# syntax=docker/dockerfile:1.7
#
# Production image for @runsheet/api.
# Build from the REPO ROOT (context must include the whole pnpm workspace):
#   docker build -f apps/api/Dockerfile -t api:sha-<git-sha> .
#
# Final image: Distroless Node 24 (nonroot). No shell, package manager, or source.

FROM node:25-bookworm-slim@sha256:81db02c4b671288a03915da9534dbd54f96d0e7c24d80ccc54f5b36b2e684370 AS base
ENV PNPM_HOME=/pnpm \
    PATH=/pnpm:$PATH \
    CI=1
RUN corepack enable
WORKDIR /repo

# ---- Pruner: isolate @runsheet/api + its workspace deps for cache-friendly builds ----
FROM base AS pruner
COPY . .
# Pinned Turbo (repo devDep is ^2.9.15). --docker splits manifests (out/json) from source (out/full).
RUN pnpm dlx turbo@2.9.15 prune @runsheet/api --docker

# ---- Builder: install pruned deps, bundle the app, resolve prod node_modules ----
FROM base AS builder

# Manifests + lockfile first so the dependency layer only busts on manifest changes.
COPY --from=pruner /repo/out/json/ ./
COPY --from=pruner /repo/out/pnpm-lock.yaml ./pnpm-lock.yaml
COPY --from=pruner /repo/out/pnpm-workspace.yaml ./pnpm-workspace.yaml
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
    pnpm install --frozen-lockfile

# Pruned source, then bundle (shared builder -> dist/run.js). The @runsheet/*
# workspace packages export TS source and have no build step, so building the app
# alone is sufficient.
COPY --from=pruner /repo/out/full/ ./
RUN pnpm --filter @runsheet/api build

# Production node_modules for the bundle's EXTERNAL deps.
#   --legacy: pnpm v10+ refuses to deploy non-injected workspace deps without it.
#   --config.node-linker=hoisted: the ESM bundle imports transitive externals (e.g. pino,
#     pulled in via @runsheet/observability) at the app root; pnpm's isolated layout hides
#     them, so they must be hoisted to resolve from dist/run.js. Turbo prune does not change this.
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
    pnpm --filter @runsheet/api deploy --prod --legacy --config.node-linker=hoisted /prod/api

# ---- Runtime: Distroless Node 24 (nonroot, uid 65532) ----
FROM gcr.io/distroless/nodejs24-debian12:nonroot@sha256:14d42e2511532589a7c7e01a753667a74fcc96266e137e8125006b87b0c32d0a AS runtime
WORKDIR /app
ENV NODE_ENV=production
# Public build version surfaced by `GET /` (CalVer injected by CI). Unset for
# local builds, so the endpoint omits `version`.
ARG APP_VERSION
ENV APP_VERSION=${APP_VERSION}

# package.json supplies "type":"module" so Node loads the ESM bundle correctly.
COPY --from=builder /repo/apps/api/package.json ./package.json
COPY --from=builder /prod/api/node_modules ./node_modules
COPY --from=builder /repo/apps/api/dist ./dist

# Documentation only — the app binds PORT (set by the deploy env; defaults to 3000).
# No secrets baked in.
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=10s --retries=3 --start-period=30s \
    CMD ["/nodejs/bin/node", "dist/healthcheck.js"]

# Distroless nodejs ENTRYPOINT is `node`; CMD supplies node flags + the script (exec form,
# no shell). `--import ./dist/instrument.js` preloads OpenTelemetry so auto-instrumentation
# (http, Fastify, …) is registered before the app bundle loads those modules.
CMD ["--enable-source-maps", "--import", "./dist/instrument.js", "dist/run.js"]
