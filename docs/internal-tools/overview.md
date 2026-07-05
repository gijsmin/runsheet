# Internal Tools

Technical observability lives in
[`../observability/README.md`](../observability/README.md).

`docker-socket-proxy` remains as an infra tool because the local Alloy agent uses
its read-only Docker API on loopback for container logs and metrics. It is not an
observability UI.
