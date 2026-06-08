# Phase 4 Security Hardening Decisions

Source priority: `claude-prioritized-roadmap.md` Phase 4, then the Claude
review, missed-opportunities, validation matrix, and remaining area docs.

## Completed

- Pinned third-party GitHub Actions to full commit SHAs.
- Added Dependabot for GitHub Actions, pnpm/npm workspace dependencies, and the
  API/worker Dockerfiles so pins can be maintained through reviewable PRs.
- Pinned API and worker Docker base image tags to observed digests while keeping
  the readable tags.
- Added SHA-256 verification for the Cloud SQL Auth Proxy binary downloaded by
  the deploy migration job.
- Expanded the push-only Pub/Sub recovery runbook with per-flow discovery and
  replay steps that use placeholders only.

## Deferred Rollouts

These Phase 4 items intentionally did not change runtime behavior in this pass:

- Cloud Run API origin protection.
- Rate-limit `trustProxy` and forwarded-client-IP keying.
- CSRF enforce mode.
- Production-required worker Pub/Sub push token.

All four are security improvements, but each changes live request routing,
auth/session/security behavior, or deployment secret requirements. They should
ship as one or more coordinated rollout specs with staging proof, not as
incidental refactor cleanup.

## Deferred Policy Decisions

- `minimumReleaseAge` remains `0`. A nonzero value changes dependency-update
  policy and can block urgent upgrades. Decide the delay and exception process
  before changing `pnpm-workspace.yaml`.
- CodeQL was not added. The roadmap marks it optional; enabling it should be a
  separate decision once the desired language/query coverage and alert ownership
  are agreed.
