# cloudflare-r2

Creates one Cloudflare R2 bucket for object storage, with **EU data residency**
(`jurisdiction = "eu"`, `location = "weur"`). One bucket per environment
(`runsheet` for prd / `runsheet-dev` for dev).

**Credentials are out of scope here.** This module creates only the bucket. The S3-compatible
R2 access keys the API uses (`S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`) are delivered as
**SOPS + age** secrets at deploy time (see [secrets-sops.md](../../../docs/secrets-sops.md)) — they
are never created or stored in this module or in Terraform state.

`location` is a best-effort placement hint honored only at first creation; it cannot move
existing data afterwards. Auth: `CLOUDFLARE_API_TOKEN` (scope **Account → Workers R2
Storage: Edit**).
