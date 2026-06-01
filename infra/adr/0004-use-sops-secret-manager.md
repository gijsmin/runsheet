# 0004. SOPS in Git + Secret Manager at runtime

## Status

Accepted — 2026-05-28

## Context

We want secrets versioned alongside code, editable by developers, decryptable by CI without long-lived keys, and
delivered to runtime safely — without ever landing secret values in Terraform state.

## Decision

Encrypt secrets in Git with **SOPS** (age for local editing, **GCP KMS** for CI decryption). CI syncs values into
**Secret Manager**; Cloud Run reads them at runtime. **Terraform manages secret containers + IAM only, never payloads.**
See [secrets-sops.md](../docs/secrets-sops.md).

## Consequences

- Secret history lives in Git (encrypted); runtime delivery is GCP-native.
- CI authenticates via **OIDC/WIF** — no JSON service-account keys.
- Dev secret sync is automatic on `main`; prd sync is manual/protected.
- A secret-only change may need a service redeploy to take effect (new revision).

## Alternatives considered

- **Terraform-managed secret values** — rejected: leaks values into TF state.
- **Secret Manager as the only store (no SOPS)** — loses Git-versioned, reviewable secret changes.
- **Vault** — more infrastructure than warranted now.
