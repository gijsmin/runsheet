# Rollout Plan

[Rec] Roll out dev first, then prd. Do not combine infra apply, provisioning,
and app deploy unless an operator explicitly chooses that window.

## Current Sequence

1. Run local validation: `./infra/scripts/validate-infra`.
2. Bring up local LGTM if Docker is available:
   `task infra:monitoring:up-local && task infra:monitoring:smoke-local`.
3. Apply/provision monitoring only in an approved operator window.
4. Provision `run-dev`, deploy `api` and `worker`, then run
   `infra/scripts/observability-smoke-test dev`.
5. Inspect Grafana: home dashboard, Logs Explorer, Tempo Explore, trace-to-log
   links, and non-empty API/worker/infra dashboards.
6. Repeat separately for `run-prd` after dev is green.
7. Add alert-as-code only after live metric names and notification-channel
   ownership are verified.

## Safety Rules

- No `tofu apply` unless explicitly approved.
- No deploy in code-review implementation work.
- No real secrets in repo.
- No destructive Terraform/OpenTofu state path rename.
- `prd2` is not created yet. Its future stack must default disabled and stay out
  of active Kamal/worker targets until a failover plan enables it.
- Runsheet runtime must not depend on Grafana LGTM availability.
