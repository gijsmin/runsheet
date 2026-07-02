# cloudflare-dns

Manages the proxied DNS records that front the public surface, plus an optional
`www -> apex` 301 redirect. The record set is supplied by the caller via the
`records` input; each environment root passes:

| host                                 | type  | target                          | proxied |
| ------------------------------------ | ----- | ------------------------------- | ------- |
| `runsheet.<tld>`                     | CNAME | web `<project>.pages.dev`       | yes     |
| `app.runsheet.<tld>`                 | CNAME | dashboard `<project>.pages.dev` | yes     |
| `external.runsheet.<tld>`            | CNAME | external `<project>.pages.dev`  | yes     |
| `www.runsheet.<tld>`                 | CNAME | web `<project>.pages.dev`       | yes     |
| `{logs,monitor,uptime,status}.<tld>` | A     | VM IP (only when `vm_ip` set)   | yes     |

`api.runsheet.<tld>` is intentionally **not** created here — it is a DNS-only
(grey-cloud) A record to the VM's Elastic IP (where `kamal-proxy` terminates
TLS), managed outside this stack.

CNAME targets are deterministic `<project>.pages.dev` hostnames built from the
`*_pages_project_name` inputs; this stack does not read the `cloudflare-pages`
module outputs.

Provider v5 notes: resource is `cloudflare_dns_record` (not `cloudflare_record`); proxied
records require `ttl = 1`. Auth: `CLOUDFLARE_API_TOKEN` (scope **Zone → DNS: Edit**, plus
**Zone → Zone: Read**; the `www` redirect rule uses a zone ruleset).
