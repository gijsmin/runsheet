# Open Questions

Decisions that are deliberately **not** locked yet. Each should become an ADR or a doc update when resolved. Nothing
here blocks Phase 0–4 of the [roadmap](implementation-roadmap.md).

| # | Question | Options / leaning | Resolve by |
| --- | --- | --- | --- |
| 1 | **Image provenance after release PR** — exactly how to locate/verify the right source image. | First implementation **leans to strict `sha-<git-sha>` promotion** (no rebuild; fail if the SHA image is missing). Open detail: how to resolve the pre-Version-Packages source commit and verify its image. See [releases-and-versioning.md](releases-and-versioning.md) §5. | Before Phase 5 (Changesets release). |
| 2 | **R2 env var naming** — `S3_*` vs `R2_*`? | Code uses `S3_*` today (R2 is S3-compatible). Lean: keep `S3_*`, point at R2. | When wiring runtime secrets (Phase 2). |
| 3 | **`worker` min instances** — 0 vs 1 in prd? | **Current beta: min `1`** while always-on relay/outbox/reconciliation loops exist; **target min `0`** only after Pub/Sub push + Scheduler replace them. See [cloud-run.md](cloud-run.md), [pubsub-worker.md](pubsub-worker.md). | When prd sizing is set (Phase 4). |
| 4 | ~~SSR `web` migration strategy~~ | **Resolved** by [ADR 0010](../adr/0010-separate-marketing-and-dashboard.md): marketing (`apps/web`) and dashboard (`apps/dashboard`) are separate **static Cloudflare Pages** apps; no SSR `web` on Cloud Run. | Resolved 2026-05-29. |
| 5 | **Internal auth** — keep `X-Internal-Token`, or move to Cloud Run service-to-service IAM? | Token now (portable); IAM later (GCP-native). See [internal-api-and-ssr.md](internal-api-and-ssr.md). | When internal endpoints land. |
| 6 | **api split** — single `api`, or split `api-public` / `api-internal`? | Single for now; split only if route-level auth gets awkward. | When/if internal surface grows. |
| 7 | **Hard Cloudflare-only ingress** — when to add LB + Cloud Armor / disable `run.app`? | Origin-header control now; LB hardening before serious paid events. See [networking.md](networking.md). | Before event-critical prd. |
| 8 | **Pub/Sub migration timing** — when to move the always-on relay/outbox loops onto Pub/Sub push + Cloud Scheduler? | Driven by scale-to-zero cost pressure; the Postgres-backed loops are fine indefinitely otherwise. See [ADR 0008](../adr/0008-adopt-pubsub-push-as-async-target.md). | When cost/scale demands it. |
| 9 | **Cloud NAT** — needed for static egress IPs? | Avoid unless a provider requires IP allowlisting. | If a provider demands it. |
| 10 | **Deployment ledger** — add a GCS manifest / version DB later? | Skipped initially ([ADR 0006](../adr/0006-deploy-cloud-run-through-terraform-with-no-deployment-manifest.md)); add only if a formal ledger is wanted. | If/when needed. |

## How to close an item

1. Decide.
2. Update the relevant doc(s) and, if it's a structural decision, add/replace an ADR.
3. Remove the row here (or mark it resolved with a link to the ADR).
