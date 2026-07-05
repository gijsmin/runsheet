# GCP VM module

Generic GCE VM for Runsheet-owned hosts.

Current use:

- monitoring VM for the Grafana LGTM stack (Grafana, Loki, Tempo, Prometheus, Alloy gateway)

Safety defaults:

- static external IP
- separate persistent data disk with `prevent_destroy`
- optional snapshot schedule enabled by default
- VM `deletion_protection`
- SSH only from `admin_cidrs`
- HTTPS only from `https_cidrs`
- no public `8080`, `4317`, or `4318`

`https_cidrs` defaults to `0.0.0.0/0` to match the current public-HTTPS style. It can later be narrowed to Cloudflare IP ranges when the reverse proxy and Origin CA path are proven.
