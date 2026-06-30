# 0001. Use GCP + Cloudflare

## Status

Accepted — 2026-05-28

> **Amended 2026-06-29 by [ADR 0013](0013-self-hosted-vm-ansible-kamal.md)** (with
> [0014](0014-native-postgres-and-valkey-on-vm.md)–[0016](0016-sops-age-ghcr-kamal-by-sha.md)): the **GCP** half of this
> decision is retired — compute and data now run on a self-hosted VM, not GCP. **Cloudflare** (DNS, Pages, R2) remains.
> The decision below is retained for history.

## Context

We need a hosting platform for `api`, `web`, and `worker`, plus DB, async, secrets, and object storage. We have GCP
credits now but must not depend on future credits. We want a CDN/WAF and S3-compatible storage without egress fees.

## Decision

Host compute and data on **GCP** (`europe-west4`); put **Cloudflare** in front for DNS, CDN/cache, and WAF; use
Cloudflare **R2** (EU) for object storage. Use **separate GCP projects per environment** — `ado-shared`,
`ado-dev`, `ado-prd` — with shared, cross-environment infrastructure (Terraform state, Artifact Registry,
GitHub OIDC/WIF) in `ado-shared`.

## Consequences

- One cloud to operate for runtime; Cloudflare handles edge.
- R2 avoids S3-style egress fees and keeps data in the EU.
- Cloudflare-in-front doesn't fully block direct Cloud Run access by itself — mitigated initially with an origin-secret
  header, hardening deferred.
- Portability boundaries (Docker/Postgres/S3-compatible) keep an AWS/Hetzner exit open.
- Separate per-environment projects give **cleaner IAM boundaries**, **clearer billing/quota visibility**, and **lower
  blast radius** (a dev mistake cannot touch prd).
- Cost: some **extra cross-project IAM setup** (e.g. dev/prd Cloud Run service agents need read access to the shared
  Artifact Registry).

## Alternatives considered

- **AWS / Hetzner now** — deferred; GCP credits make it cheaper to start here.
- **GCP-native CDN/LB instead of Cloudflare** — more cost and less WAF value at our scale.
