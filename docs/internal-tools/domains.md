# Internal tooling stack — domains, DNS & TLS

## Subdomains

All tool hostnames are **single-level** (one label under the `runsheet.events` apex) in BOTH
environments. That is deliberate: free Cloudflare Universal SSL covers the apex + `*.runsheet.events`,
so single-level hosts need **no Advanced Certificate Manager (ACM) and no Total TLS**. (The dev
hosts use a `-dev` suffix — `logs-dev.runsheet.events` — rather than `logs.dev.runsheet.events`,
which would be a two-level host Universal SSL does NOT cover.)

| Host (prd / dev) | Tool | Cloud | Access |
|---|---|---|---|
| `logs.runsheet.events` / `logs-dev.runsheet.events` | Dozzle | orange (proxied) | Cloudflare Access |
| `monitor.runsheet.events` / `monitor-dev.runsheet.events` | Beszel hub | orange (proxied) | Cloudflare Access |
| `uptime.runsheet.events` / `uptime-dev.runsheet.events` | Uptime Kuma dashboard | orange (proxied) | Cloudflare Access |
| `status.runsheet.events` / `status-dev.runsheet.events` | Uptime Kuma status page | orange (proxied) | **Public** (no Access) |

Contrast with the api (`api.<domain>`), which is **grey-cloud** (DNS-only) so kamal-proxy can
use Let's Encrypt HTTP-01. The tools are **orange-cloud** so Cloudflare Access can gate them.

## DNS records

Managed in `infra/live/<env>/cloudflare-dns/terragrunt.hcl` (module `infra/modules/cloudflare-dns`).
Each tool host is a **proxied A record to the VM IP**, gated on `local.vm_ip` (set in
`infra/live/<env>/env.hcl`). The hostnames are explicit FQDNs on the apex (the dev ones use a
`-dev` suffix, NOT `local.domain`, which for dev is `dev.runsheet.events`):

```hcl
# infra/live/dev/cloudflare-dns/terragrunt.hcl
tool_records = local.vm_ip == "" ? {} : {
  tools_logs    = { name = "logs-dev.runsheet.events",    type = "A", content = local.vm_ip, proxied = true }
  tools_monitor = { name = "monitor-dev.runsheet.events", type = "A", content = local.vm_ip, proxied = true }
  tools_uptime  = { name = "uptime-dev.runsheet.events",  type = "A", content = local.vm_ip, proxied = true }
  tools_status  = { name = "status-dev.runsheet.events",  type = "A", content = local.vm_ip, proxied = true }
}
# prd uses logs/monitor/uptime/status.runsheet.events.
```

- **dev** `vm_ip = "18.193.145.21"` (use the Elastic IP once attached).
- **prd** `vm_ip = ""` → **no records created** until the prd VM exists. Set it to roll out prd.

Apply: `cd infra/live/dev/cloudflare-dns && terragrunt apply` (needs `CLOUDFLARE_API_TOKEN` and
the R2 state creds `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY`).

## TLS — two legs, no ACM

Orange-cloud means two TLS legs: browser↔Cloudflare (edge) and Cloudflare↔origin.

### Edge certificate (browser ↔ Cloudflare) — free Universal SSL, nothing to do

Cloudflare **Universal SSL** (free) covers the apex and **first-level** subdomains
(`*.runsheet.events`). Every tool host is single-level, so they are all covered out of the box:
`logs/monitor/uptime/status.runsheet.events` and `logs-dev/monitor-dev/uptime-dev/status-dev.runsheet.events`.
**No Advanced Certificate Manager, no Total TLS, no per-hostname cert pack.** This is the whole
reason for the single-level naming.

### Origin certificate (Cloudflare ↔ origin) — free Origin CA on kamal-proxy

Set the zone **SSL/TLS mode to Full (strict)** and present a Cloudflare **Origin CA certificate**
(free — this is NOT ACM) on kamal-proxy. The api is unaffected (grey-cloud; zone SSL mode only
applies to proxied traffic).

1. Cloudflare dashboard → SSL/TLS → **Origin Server → Create Certificate**. A single wildcard
   **`*.runsheet.events`** Origin CA cert covers every tool host in both envs. Save cert + key.
2. Put them in `infra/secrets/<env>/tools-shared.env.enc` as `TOOLS_ORIGIN_CERT_PEM` /
   `TOOLS_ORIGIN_KEY_PEM`. dotenv has no multi-line values, so store each PEM on **one line with
   `\n` escapes inside double quotes** (Kamal's dotenv loader un-escapes them):
   ```bash
   awk 'BEGIN{ORS="\\n"} {print}' origin-cert.pem   # wrap the output in "..."
   ```
   See `infra/secrets/<env>/tools-shared.env.enc.example`. Each tool's `proxy.ssl` references
   these secret names:
   ```yaml
   proxy:
     ssl:
       certificate_pem: TOOLS_ORIGIN_CERT_PEM
       private_key_pem: TOOLS_ORIGIN_KEY_PEM
   ```

> **Verify during the first rollout (spike):** confirm the pinned kamal-proxy presents the custom
> Origin cert correctly alongside the api's Let's Encrypt cert. If it cannot mix them, fall back
> to SSL **Full (non-strict)** with a self-signed origin cert. (No ACM is involved either way.)

## Cloudflare Access

`infra/modules/cloudflare-access` + `infra/live/<env>/cloudflare-access`:

- One `cloudflare_zero_trust_access_application` (type `self_hosted`) per **private** tool host
  (`logs` / `monitor` / `uptime`).
- One shared allow `cloudflare_zero_trust_access_policy` (`gijsmin@gmail.com` + `@runsheet.events`).
  Identity is verified by Cloudflare **One-time PIN** (email) by default — no IdP secret to store.
  A Google Workspace IdP can be added later for SSO.
- The `status` host gets **no** Access app and stays public.

Manual prerequisite: a **Cloudflare Zero Trust team** must exist on the account (one-time setup).

Apply: `cd infra/live/dev/cloudflare-access && terragrunt apply` (dev), then prd.

## End-to-end checklist for one private tool host

1. Origin CA cert (`*.runsheet.events`) in `tools-shared.env.enc`; zone SSL mode = Full (strict).
2. DNS proxied A record applied (cloudflare-dns stack) — edge cert is already covered by Universal SSL.
3. Access app + policy applied (cloudflare-access stack).
4. Tool deployed (`infra/bin/deploy-tool …`).
5. Hit the host → Cloudflare Access challenges → after auth, the tool loads. `status.*` /
   `status-dev.*` loads without a challenge.
