# cloudflare-dns

Manages the proxied DNS records that front the public surface, plus an optional
`www -> apex` 301 redirect.

Records (created from the `records` input):

| host                | type  | target                         | proxied |
| ------------------- | ----- | ------------------------------ | ------- |
| `runsheet.<tld>`   | CNAME | web Pages `*.pages.dev`        | yes     |
| `app.runsheet.<tld>` | CNAME | dashboard Pages `*.pages.dev` | yes     |
| `external.runsheet.<tld>` | CNAME | external Pages `*.pages.dev` | yes   |
| `www.runsheet.<tld>` | CNAME | web Pages `*.pages.dev`        | yes     |

`api.runsheet.<tld>` is intentionally **not** created here — it is a **DNS-only (grey-cloud)
A record** to the VM's Elastic IP (where `kamal-proxy` terminates TLS), managed outside this stack.

The proxied CNAME targets come from the `cloudflare-pages` stacks' `subdomain` outputs
The plain OpenTofu roots pass deterministic Pages `*.pages.dev` hostnames and preserve the previous state keys.

Provider v5 notes: resource is `cloudflare_dns_record` (not `cloudflare_record`); proxied
records require `ttl = 1`. Auth: `CLOUDFLARE_API_TOKEN` (scope **Zone → DNS: Edit**, plus
**Zone → Zone: Read**; the `www` redirect rule uses a zone ruleset).
