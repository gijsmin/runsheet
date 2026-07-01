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

Production promotion is manual through `.github/workflows/deploy-prd.yml` with:

- `version`: Git SHA or release tag already pushed to GHCR.
- `services`: `api`, `worker`, or both.
- `run_migrations`: optional explicit migrator run before app promotion.

## Pages apps

`web`, `dashboard`, and `external` deploy through their existing Wrangler workflows:

- `.github/workflows/deploy-web.yml`
- `.github/workflows/deploy-dashboard.yml`
- `.github/workflows/deploy-external.yml`

OpenTofu may manage Pages projects/custom domains after import, but Pages assets are never deployed by Kamal.

## Internal tools

Manual rollout:

```bash
task infra:deploy-tools ENV=dev MODE=--check
task infra:deploy-tools ENV=dev
```

Dozzle remains last in the rollout. Cloudflare Access plus each tool's fallback authentication remain in place.
