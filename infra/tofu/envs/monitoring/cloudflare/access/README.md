# monitoring Cloudflare Access root

Creates Cloudflare Access for `monitoring.runsheet.events` only.

Do not add Access for `otel.runsheet.events`; ingestion must stay machine/browser reachable over HTTPS with separate WAF/rate-limit/CORS controls in later PRs.
