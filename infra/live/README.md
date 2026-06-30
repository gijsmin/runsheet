# Live (Terragrunt stacks)

Per-environment **Cloudflare** stacks driven by **Terragrunt** (engine: OpenTofu). Each leaf directory with a
`terragrunt.hcl` is one stack with its **own state object** in Cloudflare R2. The application runtime (`api` + `worker`)
is **not** here — it runs on the self-hosted VM via Kamal ([ADR 0013](../adr/0013-self-hosted-vm-ansible-kamal.md)).
Layout and state model: [terraform-terragrunt.md](../docs/terraform-terragrunt.md).

```
live/
  root.hcl              # included by every stack: R2 remote-state backend + Cloudflare provider generation
  dev/  prd/
    env.hcl             # account/zone IDs, domain, Pages project names
    cloudflare-pages-web
    cloudflare-pages-dashboard
    cloudflare-pages-external
    cloudflare-dns      # depends on the cloudflare-pages-* stacks
    cloudflare-r2
```

## State

Remote state lives in **Cloudflare R2** (S3-compatible), one object per stack at `<env>/<stack>/default.tfstate` — see
[`root.hcl`](root.hcl). Export an R2 S3 API token as `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY` and set
`CLOUDFLARE_API_TOKEN` before running Terragrunt.

## Apply

Apply the `cloudflare-pages-*` stacks **before** `cloudflare-dns` (DNS points proxied CNAMEs at each Pages project's
`*.pages.dev`); `cloudflare-r2` is independent.

```sh
cd infra/live/dev/cloudflare-r2   # or any stack
terragrunt init
terragrunt plan
terragrunt apply
```

Per-environment detail: [`dev/README.md`](dev/README.md).
