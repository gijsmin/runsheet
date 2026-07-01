# Deployment

## VM apps

Build/deploy a changed app:

```bash
task infra:deploy APP=api ENV=dev VERSION=<git-sha>
task infra:deploy APP=worker ENV=dev VERSION=<git-sha>
```

Redeploy after only Kamal config or SOPS secrets changed:

```bash
task infra:deploy APP=api ENV=dev
```

With no `VERSION`, the deploy helper resolves the currently running immutable image tag from the host and fails if it cannot resolve a non-`latest` tag.

Production promotion is manual through `.github/workflows/deploy-prd.yml` (immutable image tags only, GitHub Environment approval required):

- `version`: Git SHA or release tag already pushed to GHCR.
- `services`: `api`, `worker`, or both.

Database migrations are **not** run here — run them explicitly first via [Migrations](#migrations).

## Migrations

Database migrations are the only DB-changing path and are separate from app promotion. Run them manually through `.github/workflows/migrations.yml`:

- `environment`: `dev` or `prd` (prd requires GitHub Environment approval).
- `version`: Git SHA whose migrations to apply. `dev` builds and pushes the SHA-tagged migrator image; `prd` reuses the immutable image already in GHCR.

## Pages apps

`web`, `dashboard`, and `external` deploy to Cloudflare Pages (direct Wrangler upload) through the single `.github/workflows/deploy-pages.yml` workflow. Push to `main` deploys the affected app(s) to production; the manual trigger takes `environment` (dev/prd) and `app` (web/dashboard/external/all).

OpenTofu may manage Pages projects/custom domains after import, but Pages assets are never deployed by Kamal.

## Internal tools

Manual rollout:

```bash
task infra:deploy-tools ENV=dev MODE=--check
task infra:deploy-tools ENV=dev
```

Dozzle remains last in the rollout. Cloudflare Access plus each tool's fallback authentication remain in place.
