# Cloudflare Pages roots

These roots are plain OpenTofu equivalents of the previous Pages stacks, using the same state keys:

- `prd/cloudflare-pages-web/default.tfstate`
- `prd/cloudflare-pages-dashboard/default.tfstate`
- `prd/cloudflare-pages-external/default.tfstate`

CI/CD still builds and deploys the static assets through Wrangler direct upload. Pages is not deployed through Kamal.

Before any import or apply, confirm the Cloudflare dashboard project settings for build config, Git source, preview behavior, plain env vars, secret env vars, and custom domains. If secret Pages environment variables are present and provider management would remove or expose them, leave that project dashboard-managed and document the exception.
