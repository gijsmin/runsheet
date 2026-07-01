# Internal Tool Domains

Internal tool DNS and Access are managed by OpenTofu:

- DNS: `infra/tofu/envs/<env>/cloudflare/dns`
- Access: `infra/tofu/envs/<env>/cloudflare/access`

Development hostnames:

- `logs-dev.runsheet.events`
- `monitor-dev.runsheet.events`
- `uptime-dev.runsheet.events`
- `status-dev.runsheet.events`

Production hostnames:

- `logs.runsheet.events`
- `monitor.runsheet.events`
- `uptime.runsheet.events`
- `status.runsheet.events`

The private hostnames are Cloudflare-proxied and gated by Cloudflare Access. `status*` is public and must not have an Access app.

Apply changes manually:

```bash
task infra:plan ENV=dev STACK=dns
task infra:plan ENV=dev STACK=access
task infra:apply ENV=dev STACK=dns
task infra:apply ENV=dev STACK=access
```

Do not add admin-subdomain wildcard hostnames or dev-as-second-label tool hostnames.
