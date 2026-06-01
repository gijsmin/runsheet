# cloudflare-pages

Creates one Cloudflare Pages project (**direct-upload** mode) and attaches a custom domain.

- **Direct upload, not git integration.** No `source`/`build_config` — CI builds with
  Turbo/Vite and uploads the static output via
  `wrangler pages deploy <dir> --project-name <name>`. The Terraform `project_name` **must
  equal** the wrangler `--project-name`.
- **Custom domain.** `cloudflare_pages_domain` attaches the hostname but does **not** create
  DNS. The proxied CNAME (apex / `app`) is created by the [`cloudflare-dns`](../cloudflare-dns)
  stack, pointing at this project's `*.pages.dev` `subdomain` output.

One project per environment (`runsheet-web-dev` / `runsheet-web-prd`, etc.).

Auth: `CLOUDFLARE_API_TOKEN` env var — scope **Account → Cloudflare Pages: Edit**.
