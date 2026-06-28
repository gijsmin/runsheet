# Cloud Run API custom domain (domain mapping)

Maps the API Cloud Run service to a stable custom host so the Cloudflare Pages apps can call
`VITE_API_URL=https://api.<domain>`:

| Env | Domain | Service | Project / region |
| --- | --- | --- | --- |
| dev | `api.dev.runsheet.events` | `dev-api` | `ado-dev` / `europe-west4` |
| prd | `api.runsheet.events`     | `prd-api` | `ado-prd` / `europe-west4` |

## Why domain mapping (not a raw Cloudflare CNAME to `*.run.app`)

Cloud Run **domain mapping** makes Cloud Run explicitly accept the custom host, provisions and serves
a Google-managed TLS certificate, and handles the Host header correctly. `europe-west4` supports
mappings. A bare proxied Cloudflare CNAME to the `*.run.app` URL would not handle the custom Host/TLS
the way we need, so we do not use it.

## Components

- Module [`infra/modules/cloud-run-domain-mapping`](../modules/cloud-run-domain-mapping) — a
  `google_cloud_run_domain_mapping` plus the single Cloudflare DNS record it requires.
- Stacks `infra/live/{dev,prd}/cloud-run-api-domain` — wire env values (project, region,
  `service_name = "<env>-api"`, `domain = "api.<domain>"`, `zone_id`). Applied by `infra-apply`
  (foundation): **dev** auto on push to `main`, **prd** by manual dispatch (Environment-gated).

## DNS behavior

The mapping reports the records to add (`status.resource_records`). For a subdomain that is a single
**CNAME → `ghs.googlehosted.com`**, which the module mirrors into Cloudflare **DNS-only (not
proxied)** — Google terminates TLS and validates the managed certificate over this record, so
Cloudflare must not proxy it. The record content is read from the mapping output (not hardcoded).

## Prerequisite — domain verification (REQUIRED before apply)

Cloud Run only maps a domain that is a **verified "authorized domain"** for the project. As of
2026-06-28 `ado-dev`/`ado-prd` authorize only `87w.nl`, `attendoor.com`, `guestlist.events` —
`runsheet.events` is **not** verified, so the apply will fail (`...is not verified...`) until it is.

Check:

```sh
curl -s -H "Authorization: Bearer $(gcloud auth print-access-token)" \
  https://run.googleapis.com/v1/projects/ado-dev/authorizeddomains   # repeat for ado-prd
```

Satisfy (one-time — same flow already used for the other three domains):

1. Google Search Console (<https://search.google.com/search-console>) → add property `runsheet.events`
   and verify via **DNS TXT** (add the TXT record it gives you to the Cloudflare zone).
2. Search Console → Settings → **Users and permissions** → add the CI deploy service account
   `github-deploy@ado-shared.iam.gserviceaccount.com` as an **Owner** (so the CI apply can map).
3. Re-run the check above; `runsheet.events` should now appear for both projects.

Verifying the parent `runsheet.events` covers the `api.dev.runsheet.events` / `api.runsheet.events`
subdomains.

## Apply & verify

The `<env>-api` service must already be deployed (it is referenced by name). Then:

1. **dev**: merge → `infra-apply` (push) applies the dev stack. Confirm the mapping + the
   DNS-only CNAME, wait for the managed cert, then check the API health endpoint over
   `https://api.dev.runsheet.events` (and CORS from `app.dev`/`external.dev`).
2. **prd**: only after dev is verified, dispatch `infra-apply` for prd; verify `https://api.runsheet.events`.

Initial certificate provisioning can take several minutes (occasionally longer) after the DNS record
exists. Mapping/cert status:

```sh
gcloud beta run domain-mappings describe --domain api.dev.runsheet.events \
  --region europe-west4 --project ado-dev
```
