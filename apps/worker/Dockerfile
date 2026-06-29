# syntax=docker/dockerfile:1.7
#
# Production image for @runsheet/worker.
# Build from the REPO ROOT (context must include the whole pnpm workspace):
#   docker build -f apps/worker/Dockerfile -t worker:sha-<git-sha> .
#
# Final image: Distroless Node 24 (nonroot). No shell, package manager, or source.

FROM node:24-bookworm-slim@sha256:242549cd46785b480c832479a730f4f2a20865d61ea2e404fdb2a5c3d3b73ecf AS base
ENV PNPM_HOME=/pnpm \
    PATH=/pnpm:$PATH \
    CI=1
RUN corepack enable
WORKDIR /repo

# ---- Pruner: isolate @runsheet/worker + its workspace deps ----
FROM base AS pruner
COPY . .
RUN pnpm dlx turbo@2.9.15 prune @runsheet/worker --docker

# ---- Builder: install pruned deps, bundle the app, resolve prod node_modules ----
FROM base AS builder

COPY --from=pruner /repo/out/json/ ./
COPY --from=pruner /repo/out/pnpm-lock.yaml ./pnpm-lock.yaml
COPY --from=pruner /repo/out/pnpm-workspace.yaml ./pnpm-workspace.yaml
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
    pnpm install --frozen-lockfile

# Shared builder -> dist/run.js. worker has no direct npm deps; all external
# runtime deps come transitively from the bundled @runsheet/* packages
# (pino, drizzle-orm, postgres, fastify, ...).
COPY --from=pruner /repo/out/full/ ./
# Sentry source map upload runs inside `build` (via @sentry/esbuild-plugin) only
# when SENTRY_AUTH_TOKEN is set; org/project/release come from the env. No-op
# for local/tokenless builds. SENTRY_RELEASE must match the runtime ENV below.
ARG SENTRY_AUTH_TOKEN
ARG SENTRY_ORG
ARG SENTRY_PROJECT
ARG SENTRY_RELEASE
RUN pnpm --filter @runsheet/worker build

#   --legacy: pnpm v10+ refuses to deploy non-injected workspace deps without it.
#   --config.node-linker=hoisted: hoist transitive externals so the bundle resolves them
#     from dist/run.js (pnpm's isolated layout otherwise hides them).
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
    pnpm --filter @runsheet/worker deploy --prod --legacy --config.node-linker=hoisted /prod/worker

# ---- Runtime: Distroless Node 24 (nonroot, uid 65532) ----
FROM gcr.io/distroless/nodejs24-debian12:nonroot@sha256:14d42e2511532589a7c7e01a753667a74fcc96266e137e8125006b87b0c32d0a AS runtime
WORKDIR /app
ENV NODE_ENV=production
# Sentry release the running service reports; must equal the SENTRY_RELEASE used
# at build time so uploaded source maps resolve. Falls back to K_REVISION when unset.
ARG SENTRY_RELEASE
ENV SENTRY_RELEASE=${SENTRY_RELEASE}
# Build version (CalVer injected by CI). Consumed here so the shared api/worker
# build passes APP_VERSION cleanly; baked in for parity even though the worker
# exposes no public endpoint.
ARG APP_VERSION
ENV APP_VERSION=${APP_VERSION}

COPY --from=builder /repo/apps/worker/package.json ./package.json
COPY --from=builder /prod/worker/node_modules ./node_modules
COPY --from=builder /repo/apps/worker/dist ./dist

# Documentation only — the worker health server uses WORKER_HEALTH_PORT (default 3001);
# Cloud Run port wiring is handled in the Cloud Run phase. No secrets baked in.
EXPOSE 3001

# Short start-period/interval so the container reports healthy well within Kamal's
# 30s deploy timeout (the worker's health server is up in ~1s).
HEALTHCHECK --interval=5s --timeout=5s --retries=3 --start-period=5s \
    CMD ["/nodejs/bin/node", "dist/healthcheck.js"]

# Distroless nodejs ENTRYPOINT is `node`; equivalent to `node --enable-source-maps dist/run.js`.
CMD ["--enable-source-maps", "dist/run.js"]
