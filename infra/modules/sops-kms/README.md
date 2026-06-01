# Module: sops-kms

Creates a KMS key ring and a symmetric `ENCRYPT_DECRYPT` crypto key for **SOPS**, and grants key-scoped IAM. CI gets
**decrypt-only**; encrypt is reserved for operators. See [ADR 0004](../../adr/0004-use-sops-secret-manager.md) and
[secrets-sops.md](../../docs/secrets-sops.md).

> Terraform creates the **key**, not any secret payloads. SOPS-encrypted files live in Git; CI decrypts them and syncs
> values into Secret Manager (in the dev/prd stacks, not here).

The `crypto_key_id` output is the value you put under `gcp_kms` in `.sops.yaml`:

```yaml
# .sops.yaml (illustrative — created later, not by this module)
# creation_rules:
#   - gcp_kms: projects/<project>/locations/europe-west4/keyRings/sops/cryptoKeys/sops
```

## Usage

```hcl
module "sops_kms" {
  source = "../modules/sops-kms"

  project_id        = "runsheet-shared" # example placeholder
  location          = "europe-west4"
  decrypter_members = ["serviceAccount:github-deploy@runsheet-shared.iam.gserviceaccount.com"] # example
}
```

## Inputs

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `project_id` | string | — | Owning (shared) project. |
| `location` | string | `europe-west4` | Key ring location. |
| `keyring_name` | string | `sops` | Key ring name. |
| `key_name` | string | `sops` | Crypto key name. |
| `rotation_period` | string | `"7776000s"` (90d) | Automatic rotation period; set to null to disable. |
| `decrypter_members` | list(string) | `[]` | Key-scoped `cryptoKeyDecrypter` (CI). |
| `encrypter_decrypter_members` | list(string) | `[]` | Key-scoped `cryptoKeyEncrypterDecrypter` (operators). |

## Outputs

| Name | Description |
| --- | --- |
| `keyring_id` | Key ring resource ID. |
| `crypto_key_id` | Crypto key resource ID — use in `.sops.yaml`. |
| `crypto_key_name` | Crypto key short name. |

> **Rotation & SOPS.** The key rotates automatically (default 90 days, `rotation_period = "7776000s"`). SOPS references
> the **key resource** in `.sops.yaml` — not a specific version — so it seals new files with the key's current primary
> version but can unseal with **any enabled** version. **Keep old key versions enabled** for as long as any
> SOPS-encrypted file in Git was sealed with them: disabling or destroying an old version makes files encrypted under it
> undecryptable. Rotation only adds new primary versions — it never disables old ones.

> **Note:** KMS key rings and keys cannot be hard-deleted. `terraform destroy` removes them from state and schedules
> key-version destruction; the ring persists in the project.
