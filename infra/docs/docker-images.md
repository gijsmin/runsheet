# Docker images

Production container images for the deployable Node services — **`api`**, **`worker`**, and the **migrator** (a
short-lived image that runs `drizzle-kit migrate`). Built from the **repo root** (the whole pnpm workspace is the build
context), pushed to **GHCR**, tagged by immutable **Git SHA**, and deployed by **Kamal** over SSH
([ADR 0016](../adr/0016-sops-age-ghcr-kamal-by-sha.md)).

> The frontends (`web`, `dashboard`, `external`) are **static Cloudflare Pages** sites — not containerized, no image.
> They deploy via `wrangler pages deploy` (see [cloudflare-pages.md](cloudflare-pages.md)).

| Image | Dockerfile | GHCR repo | Runtime |
| --- | --- | --- | --- |
| api | [`apps/api/Dockerfile`](../../apps/api/Dockerfile) | `ghcr.io/gijsmin/runsheet-api:<git-sha>` | Distroless Node 24 (nonroot) |
| worker | [`apps/worker/Dockerfile`](../../apps/worker/Dockerfile) | `ghcr.io/gijsmin/runsheet-worker:<git-sha>` | Distroless Node 24 (nonroot) |
| migrator | [`infra/docker/migrate.Dockerfile`](../docker/migrate.Dockerfile) | `ghcr.io/gijsmin/runsheet-migrator:<git-sha>` | runs `drizzle-kit migrate`, then exits |

Images are built `linux/amd64` (the VM is amd64). Deploy by **immutable Git SHA, never `latest`**. CI builds + pushes
on the dev deploy and the same SHA-tagged image is promoted to prd without a rebuild — see
[releases-and-versioning.md](releases-and-versioning.md) and [ci-cd.md](ci-cd.md).

## Base images

- **Builder/pruner:** `node:24-bookworm-slim` (official, Debian — ABI-compatible with the runtime for native modules).
- **Runtime:** `gcr.io/distroless/nodejs24-debian12:nonroot`.

**Why Distroless:** no shell, no package manager, no source, minimal attack surface; runs as **nonroot** (uid 65532).
Native modules (`argon2`, `sharp`) build on bookworm-slim and run on debian12 distroless (same glibc).

## Build strategy (Turbo prune)

Each `api`/`worker` Dockerfile is `pruner → builder → runtime`:

1. **Pruner:** `pnpm dlx turbo prune <pkg> --docker` → `out/json` (manifests) + `out/full` (source) + pruned lockfile.
   This isolates the target package + its workspace deps so a change in one app doesn't bust another's layers.
2. **Builder:** install from `out/json` (cache mount on the pnpm store), copy `out/full`, build.
3. **Runtime:** copy only the minimal artifacts (below). No source, dev deps, or package manager.

## API / Worker specifics

- `@runsheet/builder` bundles `run.ts → dist/run.js` and `healthcheck.ts → dist/healthcheck.js` (ESM), and inlines the
  `@runsheet/*` workspace source (they export TS source, no build step). Third-party npm deps stay **external**, so the
  runtime still needs a production `node_modules`.
- Runtime entrypoint: Distroless `ENTRYPOINT` is `node`; `CMD ["--enable-source-maps","dist/run.js"]`. Source maps are
  shipped (`dist/run.js.map`) so stack traces map to source — valuable since Distroless has no debugger.
- Final image = `dist/` + prd `node_modules` + `package.json` (for `"type":"module"`).

### `pnpm deploy --legacy --node-linker=hoisted` (required)

The prd `node_modules` is produced with `pnpm --filter <pkg> deploy --prod --legacy --config.node-linker=hoisted`:

- **`--legacy`:** pnpm v10+ refuses to deploy non-injected workspace deps without it.
- **`--node-linker=hoisted`:** the bundle keeps transitive externals (e.g. `pino`, via `@runsheet/observability`)
  external and imports them **at the app root**. pnpm's default isolated layout hides transitive deps from the app
  root, so `dist/run.js` can't resolve them. Hoisting flattens `node_modules` so they resolve. (Turbo prune prunes the
  graph, not the linker layout.)

### Builder compatibility banner (api + worker)

`packages/builder/src/node-bundle.ts` adds a small banner to API and worker bundles:
`import { createRequire as __nodeCreateRequire } from 'node:module'; const require = __nodeCreateRequire(import.meta.url);`

**Why:** the bundle is ESM, while some bundled workspace code or intentionally bundled CommonJS helpers can still expect
`require`/`__dirname` compatibility. This affects **only the production bundle** (dev/test use `tsx`/source).

### `pino-pretty` is NOT required in production

`@runsheet/observability` only `require("pino-pretty")` when `pretty && environment !== "production"` (`logger.ts`). In
production it logs JSON and never loads `pino-pretty`. It remains a transitive prd dep (harmless), never executed in prd.

## Docker `HEALTHCHECK`

The API and worker images include Docker `HEALTHCHECK` instructions; `kamal-proxy` also runs its own HTTP health checks
against the `api` container:

```Dockerfile
HEALTHCHECK --interval=30s --timeout=10s --retries=3 --start-period=30s \
    CMD ["/nodejs/bin/node", "dist/healthcheck.js"]
```

Distroless has no shell or `curl`, so the probe runs a bundled Node script with the image's Node binary. The API probe
checks `GET /health` on `PORT` (default `3000`); the worker probe checks `GET /health` on `WORKER_HEALTH_PORT`
(default `3001`).

## Local build examples

```sh
# from the repo root
docker build -f apps/api/Dockerfile    -t runsheet-api:local    .
docker build -f apps/worker/Dockerfile -t runsheet-worker:local .
```

CI/prd builds target `linux/amd64` (the VM runs amd64; native modules have amd64 prebuilds): add
`--platform=linux/amd64`.

## Debugging Distroless images (caveat)

The runtime has **no shell** — `docker run --rm <img> /bin/sh` fails by design. To inspect:

```sh
# the ENTRYPOINT is node, so pass node args directly:
docker run --rm runsheet-api:local --input-type=module -e "console.log(process.versions)"
# or use the distroless :debug tag (has busybox) for a temporary shell when troubleshooting.
```
