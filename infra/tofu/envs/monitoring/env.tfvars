environment           = "monitoring"
cloudflare_account_id = "1bfee1daa398cd0d6f9a8f09ed4e4de5"
cloudflare_zone_id    = "9a07eb4d90a7e5ae6f87f5ce5a8f1409"
domain                = "runsheet.events"

# Fill from `tofu output -raw monitoring_static_ip` in `envs/monitoring/gcp` after a future approved apply.
# Empty means the DNS stack validates but creates no monitoring/otel records.
monitoring_static_ip = ""
