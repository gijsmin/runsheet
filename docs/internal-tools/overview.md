# Internal Tools

Dozzle, Beszel, and Uptime Kuma were planned/configured in the repo but never
deployed. They were removed before the Grafana LGTM rollout, so there is no live
migration or operational shutdown.

Current target technical observability lives in
[`../observability/README.md`](../observability/README.md).

`docker-socket-proxy` remains as an infra tool because the future local OTel
Collector can use its read-only Docker API on loopback. It is not an
observability UI.
