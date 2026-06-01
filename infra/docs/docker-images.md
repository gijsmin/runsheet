# Docker Images (Phase 3A)

Production container images for the **two deployable Node services** (`api`, `worker`). Built from the **repo root**
(the whole pnpm workspace is the build context). No GitHub Actions / Cloud Run wiring yet — that comes in later phases.

> **Updated by [ADR 0010](../adr/0010-separate-marketing-and-dashboard.md):** the frontends (`web`, `dashboard`) are
> **static Cloudflare Pages** sites — they are **not** containerized and do **not** run on Cloud Run. There is no `web`
> or dashboard Docker image; they deploy via `wrangler pages deploy` (see [cloudflare-pages.md](cloudflare-pages.md)).

| Service | Dockerfile | Future image | Runtime |
| --- | --- | --- | --- |
| API | [`apps/api/Dockerfile`](../../apps/api/Dockerfile) | `api:sha-<git-sha>` | Distroless Node 24 (nonroot) |
| Worker | [`apps/worker/Dockerfile`](../../apps/worker/Dockerfile) | `worker:sha-<git-sha>` | Distroless Node 24 (nonroot) |

## Base images

- **Builder/pruner:** `node:24-bookworm-slim` (official, Debian — ABI-compatible with the runtime for native modules).
- **Runtime:** `gcr.io/distroless/nodejs24-debian12:nonroot` (verified to exist via `docker manifest inspect`).

**Why Distroless:** no shell, no package manager, no source, minimal attack surface; runs as **nonroot** (uid 65532).
Native modules (`argon2`, `sharp`) build on bookworm-slim and run on debian12 distroless (same glibc). Deploy by
**digest, never `latest`** (see [releases-and-versioning.md](releases-and-versioning.md)).

## Build strategy (Turbo prune)

Each Dockerfile is `pruner → builder → runtime`:

1. **Pruner:** `pnpm dlx turbo@2.9.15 prune <pkg> --docker` → `out/json` (manifests) + `out/full` (source) + pruned
   lockfile. This isolates the target package + its workspace deps so a change in one app doesn't bust another's layers.
2. **Builder:** install from `out/json` (cache mount on the pnpm store), copy `out/full`, build.
3. **Runtime:** copy only the minimal artifacts (below). No source, dev deps, or package manager.

## API / Worker specifics

- `@runsheet/builder` bundles `run.ts → dist/run.js` and `healthcheck.ts → dist/healthcheck.js` (ESM), and inlines the
  `@runsheet/*` workspace source (they export TS source, no build step). Third-party npm deps stay **external**, so the
  runtime still needs a production `node_modules`.
- Runtime entrypoint: Distroless `ENTRYPOINT` is `node`; `CMD ["--enable-source-maps","dist/run.js"]` ≡
  `node --enable-source-maps dist/run.js`. Source maps are shipped (`dist/run.js.map`) so stack traces map to source —
  valuable since Distroless has no debugger.
- Final image = `dist/` + prd `node_modules` + `package.json` (for `"type":"module"`).

### `pnpm deploy --legacy --node-linker=hoisted` (kept — required)

The prd `node_modules` is produced with `pnpm --filter <pkg> deploy --prd --legacy --config.node-linker=hoisted`:

- **`--legacy`:** pnpm v10+ refuses to deploy non-injected workspace deps without it.
- **`--node-linker=hoisted`:** the bundle keeps transitive externals (e.g. `pino`, pulled in via
  `@runsheet/observability`) external and imports them **at the app root**. pnpm's default isolated layout hides
  transitive deps from the app root, so `dist/run.js` can't resolve them. Hoisting flattens `node_modules` so they
  resolve. **Turbo prune does not change this** (it prunes the graph, not the linker layout).

### Builder compatibility banner (api + worker — app build change, flagged)

`packages/builder/src/node-bundle.ts` adds a small banner to API and worker bundles:
`import { createRequire as __nodeCreateRequire } from 'node:module'; const require = __nodeCreateRequire(import.meta.url);`

**Why:** the bundle is ESM, while some bundled workspace code or intentionally bundled CommonJS helpers can still expect
`require`/`__dirname` compatibility. Third-party packages normally stay external, but keeping the shim preserves the
previous production-bundle behavior and avoids reintroducing dynamic-require startup failures. This affects **only the
production bundle** (dev/test use `tsx`/source).

### `pino-pretty` is NOT required in production

`@runsheet/observability` only `require("pino-pretty")` when `pretty && environment !== "production"`
(`logger.ts`). In production it logs JSON and never loads `pino-pretty`. It remains in `node_modules` as a transitive
prd dep (harmless), but is never executed in prd.

## Frontends are not containerized

`apps/web` (marketing) and `apps/dashboard` (app) build to **static assets** and deploy to **Cloudflare Pages** via
`wrangler pages deploy` — no Docker image, no Cloud Run, no `server.mjs`. See
[cloudflare-pages.md](cloudflare-pages.md).

- The deploy build runs `vite build` directly (the dashboard's package `build` script also runs `check:gql`, which
  needs apps/api's GraphQL schema — that stays a CI quality-gate concern, not a deploy concern).
- **`VITE_API_URL` / `PUBLIC_*` caveat:** these are public client config (not secrets) but Vite **bakes them into the
  bundle at build time**, so each Pages build is **environment-specific** (dev targets `*.dev.runsheet.events`, prd targets
  `*.runsheet.events`). The deploy workflows set them per environment.

## Docker `HEALTHCHECK`

The API and worker images include Docker `HEALTHCHECK` instructions for local Docker and non-Cloud-Run runtimes:

```Dockerfile
HEALTHCHECK --interval=30s --timeout=10s --retries=3 --start-period=30s \
    CMD ["/nodejs/bin/node", "dist/healthcheck.js"]
```

Distroless has no shell or `curl`, so the probe runs a bundled Node script with the image's Node binary. The API probe
checks `GET /health` on `PORT` (default `3000`); the worker probe checks `GET /health` on `WORKER_HEALTH_PORT` (default
`3001`). Cloud Run still configures its own probes separately (see [cloud-run.md](cloud-run.md)).

## Local build examples

```sh
# from the repo root
docker build -f apps/api/Dockerfile    -t api:sha-local .
docker build -f apps/worker/Dockerfile -t worker:sha-local .
```

CI/prd builds target linux/amd64: add `--platform=linux/amd64` (Cloud Run runs amd64; native modules have amd64
prebuilds). Approx sizes (native arch, validated locally): api ~311MB, worker ~289MB.

## Debugging Distroless images (caveat)

The runtime has **no shell** — `docker run --rm <img> /bin/sh` fails by design. To inspect:

```sh
# the ENTRYPOINT is node, so pass node args directly:
docker run --rm api:sha-local --input-type=module -e "console.log(process.versions)"
# or use the distroless :debug tag (has busybox) for a temporary shell when troubleshooting.
```
