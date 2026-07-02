# monitoring Cloudflare DNS root

Creates the selected monitoring hostnames only:

- `monitoring.runsheet.events`
- `otel.runsheet.events`

Both records point at `monitoring_static_ip` and are proxied.

`monitoring_static_ip` must come from the GCP root output:

```bash
cd infra/tofu/envs/monitoring/gcp
tofu output -raw monitoring_static_ip
```

Do not use placeholder IPs. While `monitoring_static_ip = ""`, this root validates and plans no DNS records.
