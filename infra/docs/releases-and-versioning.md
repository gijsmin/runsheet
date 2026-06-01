# Releases & Versioning

**Changesets** drives versions, changelogs, and release PRs ([ADR 0007](../adr/0007-use-changesets-for-release-prs.md)).
Each app is a versioned package; the `package.json` version is the release version.

> **No npm publishing.** Changesets is used for versioning, changelogs, and release PRs **only**. The apps stay
> `private: true`; nothing is published to a registry.

## 1. Versioned packages (Decided)

| Package | Today | Target |
| --- | --- | --- |
| `@runsheet/api` | `0.0.0`, private | versioned via Changesets |
| `@runsheet/web` (today `@runsheet/dashboard`) | `0.0.0`, private | versioned via Changesets |
| `@runsheet/worker` | `0.0.0`, private | versioned via Changesets |

Feature PRs include a **changeset** for any releasable change. Merges to `main` accumulate into a **Version Packages**
PR that lists what will be versioned. Merging that PR creates a **production deploy candidate** — the release workflow
may start automatically but **pauses before any prd plan/apply/deploy** behind **GitHub Environment approval** (see
[ci-cd.md](ci-cd.md) §5). Release-PR merge = *candidate*; approval = *permission to deploy*.

## 2. Release types (Decided — not every prd change is an app release)

Changesets handles **app** releases, but production also changes for config, infra, and secrets. Four types:

| Release type | Trigger example | Changesets? | Terraform applies? | Cloud Run image passed? | Migrations may run? |
| --- | --- | :-: | :-: | :-: | :-: |
| **App release** | Version Packages PR merged after a feature changeset | Yes | Yes (changed service stacks) | Yes — promoted `sha-<git-sha>` digest, version-tagged | Yes, if the release includes them |
| **Config-only** | Change Cloud Run CPU/concurrency/flags via a Terraform var | No | Yes (changed service stack) | Yes — **current deployed digest** reused (no rollback) | No |
| **Infra-only** | Add a Pub/Sub topic; VPC / Cloud SQL / IAM change | No | Yes (network / pubsub / sql / iam stack) | No | Only if the infra change requires a data migration |
| **Secret-only** | Rotate a key; add a secret value | No | No (Secret Manager via sync, not a TF payload) | No | No — but a **redeploy** may be needed for the service to pick up the new version |

All prd-affecting types remain **approval-gated** ([ci-cd.md](ci-cd.md) §5). This keeps Changesets from becoming the
*only* way to change prd.

## 3. Image tags (Decided)

| Stage | Tag | Purpose |
| --- | --- | --- |
| Every build | `api:sha-<git-sha>` (and `web`/`worker`) | Immutable, traceable to a commit. |
| On release | `api:<package-json-version>` on the **same digest** | Human-readable version pointer. |
| **Deploy** | `...@sha256:<digest>` | Terraform deploys by **digest**, not tag. |

- **No `latest`.** Ever.
- If version tags are ever used directly in Terraform, enable **immutable tags** in Artifact Registry.

## 4. Artifact mapping (Decided — the full chain)

```
package.json        @runsheet/api  version 1.2.3
        │
Artifact Registry   api:sha-abc123  ─┐
                    api:1.2.3       ─┴─►  sha256:DEADBEEF…   (one digest, two tags)
        │
Terraform           image = europe-west4-docker.pkg.dev/<shared>/runsheet/api@sha256:DEADBEEF…
        │
Cloud Run labels    service=api  version=1.2.3  git-sha=abc123  environment=prd  release=<id>
```

Sources of truth, each for one thing (no separate manifest — [ADR 0006](../adr/0006-deploy-cloud-run-through-terraform-with-no-deployment-manifest.md)):

- **package.json + Changesets** → released versions.
- **Artifact Registry** → version/sha tag → digest.
- **Terraform state** → infrastructure state.
- **Cloud Run** → currently deployed image (for config-only applies).
- **GitHub releases/changelogs** → release history.

## 5. Image provenance after a release PR (initial rule + open detail)

Subtlety: the release-PR commit changes `package.json`/`CHANGELOG`, but the app image was built from the **earlier
feature commit**. Which image gets the version tag?

**Initial rule (Decided — promote, don't rebuild; not built yet):**

- Prefer **promotion, not rebuild**.
- Resolve the **source commit before the Version Packages commit**.
- For each released service, a `sha-<git-sha>` image **must already exist** in Artifact Registry.
- Tag that existing **digest** with the package version and deploy that digest.
- If the required SHA image is **missing, fail** the workflow (no silent rebuild).
- Rebuild-on-release only behind an **explicit future escape hatch**, never by default.

**Open detail (see [open-questions.md](open-questions.md)):** exactly how the workflow resolves and verifies the right
source commit/image. Candidate mechanisms — all promotion-based:

| Option | How it finds the source image | Trade-off |
| --- | --- | --- |
| **A** | Use the release PR's base commit (the `main` commit before the Version Packages merge). | Simple; relies on that commit's build existing. |
| **B** | Record commit→image metadata at build time and look it up at release. | Precise; a little machinery. |
| **C** | Label every `main` build by sha + service; resolve via Changesets metadata. | Robust; most machinery. |

Rebuilding a fresh image at release time is the explicit **escape hatch**, not the default.

## 6. Prd release flow (Decided)

```mermaid
flowchart LR
  relmerge[Version Packages PR merged] --> detect[Detect released apps\nby changed package.json]
  detect --> tag[Tag digests with versions]
  tag --> plan[terraform plan affected prd stacks]
  plan --> approve{Approval}
  approve -->|approved| migrate[Run migrations if needed]
  migrate --> apply[terraform apply prd stacks]
  apply --> smoke[Smoke check]
```

Prefer **promoting an already built/tested image** over rebuilding for prd. Deploy ordering and migration rules:
[operations.md](operations.md).
