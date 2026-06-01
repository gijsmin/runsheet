# 0007. Changesets for versioning & release PRs

## Status

Accepted — 2026-05-28

## Context

We want per-app versions, changelogs, and a clear "what's releasing" PR, without npm publishing (apps are private). We
also must not let merging a version PR auto-deploy production.

## Decision

Use **Changesets** for versioning, changelogs, and release ("Version Packages") PRs **only** — no npm publish. Treat
`package.json` version as the release version. Merging the release PR creates a **deploy candidate**; production deploy
remains **approval-gated** via GitHub Environment protection. See [releases-and-versioning.md](../docs/releases-and-versioning.md)
and [ci-cd.md](../docs/ci-cd.md).

## Consequences

- Clear release history and human-readable versions mapped to image tags/digests.
- Prd cannot deploy by accident from a version-PR merge.
- Change-detection must ignore version-only commits for dev redeploys ([ci-cd.md](../docs/ci-cd.md)).

## Alternatives considered

- **Release Please** — a solid alternative for Conventional-Commit-based release automation; not selected initially
  because Changesets matches the release-PR ("Version Packages") pattern we want and handles private-package
  versioning/changelogs well without npm publishing.
- **Manual version bumps** — error-prone, no changelog discipline.
- **Changie** — not needed initially; Changesets covers versions + changelogs.
- **Auto-deploy prd on release merge** — rejected: too risky without an approval gate.
