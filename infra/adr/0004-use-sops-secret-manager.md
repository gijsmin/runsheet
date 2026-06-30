# 0004. SOPS in Git + Secret Manager at runtime

## Status

Superseded — 2026-06-29 by [ADR 0016](0016-sops-age-ghcr-kamal-by-sha.md).

> Originally accepted 2026-05-28. Secrets are now SOPS-encrypted with **age** (no cloud KMS) and delivered to the
> container at deploy time by Kamal — there is no GCP Secret Manager. The decision below is retained for history.

## Context

We want secrets versioned alongside code, editable by developers, decryptable by CI without long-lived keys, and
delivered to runtime safely — without ever landing secret values in Terraform state.

## Decision

Encrypt secrets in Git with **SOPS** using **GCP KMS** for both local editing and CI decryption (no age keys; offline
age editing is deferred — see [secrets-sops.md](../docs/secrets-sops.md) §7). CI syncs values into
**Secret Manager**; Cloud Run reads them at runtime. **Terraform manages secret containers + IAM only, never payloads.**
See [secrets-sops.md](../docs/secrets-sops.md).

## Consequences

- Secret history lives in Git (encrypted); runtime delivery is GCP-native.
- CI authenticates via **OIDC/WIF** — no JSON service-account keys.
- Local editing and CI use the **same GCP KMS key** (operators get encrypt+decrypt, CI decrypt-only); no age keypairs
  to distribute.
- Dev secret sync is automatic on `main`; prd sync is manual/protected.
- A secret-only change may need a service redeploy to take effect (new revision).

## Alternatives considered

- **Terraform-managed secret values** — rejected: leaks values into TF state.
- **Secret Manager as the only store (no SOPS)** — loses Git-versioned, reviewable secret changes.
- **Vault** — more infrastructure than warranted now.
- **age recipients for offline editing** — deferred; revisit if editing SOPS files without GCP credentials becomes
  necessary. SOPS can add age recipients later without re-keying KMS.
