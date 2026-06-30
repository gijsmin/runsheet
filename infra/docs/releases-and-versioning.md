# Releases & versioning

**Changesets** drives versions, changelogs, and release PRs ([ADR 0007](../adr/0007-use-changesets-for-release-prs.md)).
The apps stay `private: true` — nothing is published to a registry; this is release **metadata**. The deploy artifact is
the **GHCR image tagged by Git SHA**.

## 1. Versioned packages

`@runsheet/api`, `@runsheet/web`, `@runsheet/dashboard`, `@runsheet/external`, `@runsheet/worker` — each versioned via
Changesets; the `package.json` version is the release version. Feature PRs include a **changeset** for any releasable
change.

## 2. Image tags (Decided)

| Stage | Tag | Purpose |
| --- | --- | --- |
| Every dev deploy | `ghcr.io/gijsmin/runsheet-<app>:<git-sha>` | immutable, traceable to a commit — the deploy artifact |
| Release (optional) | a version pointer on the same image | human-readable; metadata only |

**No `latest`, ever.** Deploy is always by **Git SHA**.

## 3. Promote, don't rebuild (Decided)

A dev deploy builds and pushes the `:<git-sha>` image. Promoting to prd deploys the **same** image (`build: false`) — no
rebuild — gated by the `prd` GitHub Environment approval ([ci-cd.md](ci-cd.md)). Rollback is just deploying a previous
SHA (`infra/bin/rollback-api` / `rollback-worker`, i.e. `kamal rollback`).

## 4. Release flow (Decided)

```mermaid
flowchart LR
  pr[Feature PR + changeset] --> main[Merge to main]
  main --> devdeploy[Auto dev deploy\nbuilds + pushes SHA image]
  main --> verpr[version-packages.yml\nVersion Packages PR]
  verpr --> relmerge[Merge Version Packages PR\nrelease signal]
  relmerge --> dispatch[Manual deploy-prd-* by SHA]
  dispatch --> approve{prd Environment approval}
  approve -->|approved| prddeploy[Promote same SHA to prd VM]
```

A migration the release needs runs first via `migrate-prd.yml` (also approval-gated), before the API is promoted.

## 5. Sources of truth (each for one thing)

- **package.json + Changesets** → released versions + changelogs.
- **GHCR `:<git-sha>`** → the deploy artifact (one image, promoted dev → prd).
- **Git SHA** → the single deploy coordinate (dev automatic, prd promoted by dispatch).

There is no separate deployment manifest — the SHA plus the GHCR image is the record.
