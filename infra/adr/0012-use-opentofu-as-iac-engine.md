# 0012. OpenTofu as the IaC engine (Terragrunt retained)

## Status

Accepted — 2026-06-26. Refines the engine choice in [ADR 0005](0005-use-terraform-terragrunt.md); modules + Terragrunt
live stacks + GCS remote state are unchanged.

## Context

[ADR 0005](0005-use-terraform-terragrunt.md) selected "Terraform modules + Terragrunt" but did not pin which engine
binary Terragrunt drives. The repo already pins `opentofu 1.12.1` and `terragrunt 1.0.6` in `.tool-versions`, and
`pnpm all:fix` runs `tofu fmt`. But the engine was never pinned in-repo, so it depended on what was on `PATH` — a
machine with HashiCorp `terraform` installed could silently run a different engine than CI.

Verified behavior of the pinned **Terragrunt 1.0.6**:

- The default `--tf-path` is **`tofu`** (env var `TG_TF_PATH`); with no override and `terraform` also on `PATH`,
  Terragrunt runs OpenTofu.
- The `terraform_binary` HCL attribute is **honored** (setting it to `terraform` switches engines) and is **not**
  flagged by the `deprecated-configs` strict control — it remains supported.

## Decision

Use **OpenTofu** as the engine and keep **Terragrunt** as the orchestration layer (no flattening of `live/`). Pin the
engine in-repo with `terraform_binary = "tofu"` in [`infra/live/root.hcl`](../live/root.hcl), which applies to every
live stack via `include "root"`. CI installs `tofu` via `mise` + `.tool-versions`; for explicit determinism
`TG_TF_PATH=tofu` may also be set in workflow `env`. The bootstrap stack (plain, no Terragrunt) is run with `tofu`
directly. Provider constraints (`google ~> 7`, `cloudflare ~> 5.19`) are unchanged — they resolve on both engines.

## Consequences

- Deterministic OpenTofu locally and in CI; no reliance on `PATH` ordering.
- Open-source (MPL) engine, aligned with the project's preference.
- No module rewrites; the switch is a single root attribute plus tool pins already present.

## Alternatives considered

- **Stay on HashiCorp Terraform** — no concrete reason to; OpenTofu is a drop-in here. Rejected.
- **Drop Terragrunt → plain OpenTofu with `-var-file`** — loses per-stack DRY/dependencies and adds boilerplate across
  the symmetric `dev`/`prd` stacks. Rejected (disproportionate to the benefit).
- **Rely only on Terragrunt's `tofu` default** — works today, but leaves the engine unpinned in-repo; an explicit
  `terraform_binary` is one line and removes the `PATH` ambiguity.
