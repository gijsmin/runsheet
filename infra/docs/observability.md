# Observability

Current operational observability is:

- API and worker health checks through deployment scripts.
- Host logs through journald/Docker.

Target technical observability is documented in:

- [../../docs/observability/README.md](../../docs/observability/README.md)

Dozzle, Beszel, and Uptime Kuma were planned/configured but never deployed. They are not part of the target stack. SigNoz and OpenTelemetry replace them for in-repo technical observability in later phases.
