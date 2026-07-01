# Cloudflare Pages

Pages hosts:

| App | Dev project | Prd project | Dev domain | Prd domain |
| --- | --- | --- | --- | --- |
| `web` | `runsheet-web-dev` | `runsheet-web-prd` | `dev.runsheet.events` | `runsheet.events` |
| `dashboard` | `runsheet-dashboard-dev` | `runsheet-dashboard-prd` | `app.dev.runsheet.events` | `app.runsheet.events` |
| `external` | `runsheet-external-dev` | `runsheet-external-prd` | `external.dev.runsheet.events` | `external.runsheet.events` |

CI/CD still builds and uploads static assets with Wrangler. Kamal does not deploy Pages apps.

## Repo-known inventory

The current workflows use direct upload with `wrangler pages deploy ... --branch=main`.

| App | Root | Build command | Output | Public env vars |
| --- | --- | --- | --- | --- |
| `web` | `apps/web` | `pnpm --filter @runsheet/i18n2 build && pnpm --filter @runsheet/web build` | `apps/web/dist/client` | `PUBLIC_SITE_ENV`, `PUBLIC_SITE_URL`, `PUBLIC_APP_URL`, `PUBLIC_API_URL`, `PUBLIC_GTM_ID` |
| `dashboard` | `apps/dashboard` | `pnpm --filter @runsheet/dashboard exec vite build` | `apps/dashboard/dist` | `VITE_API_URL` |
| `external` | `apps/external` | `pnpm --filter @runsheet/external build` | `apps/external/dist` | `VITE_API_URL` |

Known from repo:

- Production branch: `main`.
- Source mode: Wrangler direct upload from GitHub Actions, not Pages-side builds.
- Git source connection: no repo-managed Pages Git integration is configured in code.
- Preview settings and Pages dashboard environment variables must be verified in Cloudflare before import.
- Secret Pages environment variables are not declared in repo workflows; if any exist in Cloudflare, do not import/manage that project until an approved migration path exists.

OpenTofu roots exist under `infra/tofu/envs/<env>/cloudflare/pages/*` with the same former state keys. Import/apply is gated until the current Cloudflare dashboard setup is fully inventoried:

- project name,
- production branch,
- Git source or direct-upload mode,
- build command,
- output directory,
- root directory,
- plain environment variables,
- secret environment variables,
- custom domains,
- preview settings.

If a Pages project has secret environment variables that OpenTofu would delete or expose, leave that project dashboard-managed until an approved migration path exists.

## Import commands

Only run these after the inventory above is complete and the project is safe to manage.

Example for dev web:

```bash
cd infra/tofu/envs/dev/cloudflare/pages/web
tofu init -migrate-state=false
tofu import -var-file="../../../env.tfvars" module.pages_web.cloudflare_pages_project.this 1bfee1daa398cd0d6f9a8f09ed4e4de5/runsheet-web-dev
tofu import -var-file="../../../env.tfvars" module.pages_web.cloudflare_pages_domain.custom 1bfee1daa398cd0d6f9a8f09ed4e4de5/runsheet-web-dev/dev.runsheet.events
```

Use the same pattern for:

- `runsheet-dashboard-dev` / `app.dev.runsheet.events`
- `runsheet-external-dev` / `external.dev.runsheet.events`
- `runsheet-web-prd` / `runsheet.events`
- `runsheet-dashboard-prd` / `app.runsheet.events`
- `runsheet-external-prd` / `external.runsheet.events`

DNS record imports require existing Cloudflare record IDs. Use `cf-terraforming` or the Cloudflare API to list IDs, then import into the DNS root before any apply.
