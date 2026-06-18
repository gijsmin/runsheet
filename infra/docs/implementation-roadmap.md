# Implementation Roadmap

> **📍 Migrated to Linear — historical reference (2026-06-18).** Remaining infra work is tracked in the **[Runsheet Production Readiness](https://linear.app/runsheet/initiative/runsheet-production-readiness-4aeecf7296c4)** initiative (Infrastructure, Deployment & Launch Readiness project: RUN-578/579/580/581/582/583). **The phase table below is stale:** infra Phases 1–4 and 7 are built; only Changesets (Phase 5) and the optional Pub/Sub migration (Phase 6) remain open. See [docs/MIGRATED-TO-LINEAR.md](../../docs/MIGRATED-TO-LINEAR.md).

Phased build order so the docs don't read as "implement everything at once." **Each phase is independently shippable**
and delivers value on its own. We are at **Phase 0**.

## Phases

| Phase | Goal | Key outputs | Confidence |
| --- | --- | --- | --- |
| **0** | Document the direction | This `infra/` directory | **Done (this pass)** |
| **1** | Shared bootstrap | GCP projects; GCS state bucket (+versioning); GitHub OIDC/WIF; Artifact Registry; SOPS KMS key | Decided |
| **2** | Dev infrastructure | VPC + private IP; Cloud SQL dev; Secret Manager containers + sync; Pub/Sub topics; runtime IAM | Decided |
| **3** | Dev deploy pipeline | Dockerfiles; build+push SHA images; resolve digest; Terraform-apply the changed dev service | Decided |
| **4** | Prd infrastructure | Prd project mirror of Phase 2 (prd sizing); approval-gated apply | Decided |
| **5** | Changesets release flow | `.changeset/`; version-packages PR; protected prd release workflow | Tentative |
| **6** | Pub/Sub migration | `@runsheet/pubsub` GCP provider; topics/subscriptions; push handler; per-work classification | Tentative |
| **7** | Frontends on Cloudflare Pages | `apps/web` (marketing, static prerender) + `apps/dashboard` on Cloudflare Pages; Cloudflare DNS/R2/Pages in Terraform; Pages deploy workflows. No SSR `web` ([ADR 0010](../adr/0010-separate-marketing-and-dashboard.md)). | **In progress** |

## Dependencies

```mermaid
flowchart LR
  P0[0 Docs] --> P1[1 Shared bootstrap]
  P1 --> P2[2 Dev infra]
  P2 --> P3[3 Dev pipeline]
  P3 --> P4[4 Prd infra]
  P4 --> P5[5 Changesets release]
  P2 -.optional.-> P6[6 Pub/Sub migration]
  P7[7 Cloudflare Pages frontends — no GCP dependency]
```

Phases 6 and 7 do not block the core path. Phase 7 (Cloudflare Pages frontends) has **no GCP dependency** and can land
any time; Phase 6 (Pub/Sub) lands when scale-to-zero cost pressure appears.

## What each phase explicitly does NOT do

- **Phase 1** creates no runtime app infra (no Cloud Run, no Cloud SQL). It only enables later phases. See the bootstrap
  sequence in [terraform-terragrunt.md](terraform-terragrunt.md).
- **Phase 3** does not touch prd. Dev deploys are automatic on `main`; prd is Phase 4+.
- **Phase 5** does not introduce npm publishing — Changesets is used for versioning/changelogs/release PRs only.
- **Phase 6** does not blindly move all background work to Pub/Sub — work is classified first
  ([pubsub-worker.md](pubsub-worker.md)); the Postgres-backed relay/outbox loops can stay until a migration is warranted.
- **Phase 7** does not put any frontend on Cloud Run — `web` and `dashboard` are static Cloudflare Pages (no SSR service).

## Definition of done per phase (checklist seed)

- [ ] Phase 1 — `terraform apply` of the bootstrap stack succeeds; remote state in GCS; OIDC login works from CI; an
      image can be pushed to Artifact Registry.
- [ ] Phase 2 — dev `api`/`worker` can reach Cloud SQL over private IP; secrets resolve from Secret Manager; a test
      message round-trips a Pub/Sub topic.
- [ ] Phase 3 — a merge to `main` that changes one service builds and deploys only that dev service by digest.
- [ ] Phase 4 — prd mirrors dev; a prd apply requires GitHub Environment approval.
- [ ] Phase 5 — merging a Version Packages PR produces version-tagged images and an approval-gated prd release.
- [ ] Phase 6 — at least one job type runs end-to-end through Pub/Sub push with idempotency verified.
- [ ] Phase 7 — `apps/web` prerenders every marketing route to static HTML and deploys to Cloudflare Pages; the
      dashboard deploys to Pages; DNS resolves apex → web and `app.` → dashboard.
