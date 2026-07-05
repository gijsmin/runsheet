# Rollout Plan

[Rec] Work stays in small, reviewable phases.

## PR Sequence

1. PR1: docs and ADRs.
2. PR2: remove legacy backend error tracking.
3. PR3: backend observability hardening in `packages/observability`.
4. PR4: Terraform/OpenTofu monitoring VM and Cloudflare; document future
   disabled `prd2` shape.
5. Cleanup before PR5: remove planned/configured repo assets that are not part of
   the target stack, before rollout.
6. PR5: Grafana LGTM deployment and Alloy config; no deploy.
7. PR6: backend env wiring to `http://host.docker.internal:4318`, custom
   metrics, Postgres monitor-user decision, and worker job spans.
8. PR7: observability smoke-test tooling, runbook updates, and dashboard docs.
9. PR8: Grafana alerting strategy, thresholds, and runbook updates; no
   alert-as-code.
10. PR9: deployment readiness review, final rollout checklist, and small
    consistency fixes; no deploy.
11. Later: frontend OTel after backend observability is deployed and
    smoke-tested.
12. Later: alert-as-code only after live metric names and notification-channel
    ownership are verified. (Dashboards and datasources are already provisioned
    as code from git by the `grafana-lgtm` role.)

## PR1 Stop Point

[Rec] Stop after PR1 for review. Do not start PR2 without explicit instruction.

## Later Safety Rules

- No `tofu apply` unless explicitly approved.
- No deploy in code-review implementation work.
- No real secrets in repo.
- No destructive Terraform/OpenTofu state path rename.
- `prd2` is not created yet. Its future stack must default disabled and stay out
  of active Kamal/worker targets until a failover plan enables it.
- Runsheet runtime must not depend on Grafana LGTM availability.
