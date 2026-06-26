# 0011. Keep `dev` / `prd` environment naming

## Status

Accepted — 2026-06-26

## Context

An external infrastructure brief proposed renaming the shared environments to `test` / `production`. This repo already
uses `dev` / `prd` (plus `shared`) throughout: GCP project ids (`ado-dev`, `ado-prd`, `ado-shared`), GCS state prefixes,
domains, Cloudflare Pages project names, GitHub Environments, Terragrunt live stacks, and the docs/ADRs.

Crucially, `dev` here is **not** a developer's local machine — it is the shared **cloud integration/test** environment.
Local development runs locally (local Postgres + in-memory Pub/Sub) and is separate from any shared environment.

## Decision

Keep `dev` and `prd` as the environment names. Do not rename to `test` / `production`, and do not create
`ado-test` / `ado-production` projects.

Term mapping for external briefs that use `test` / `production`:

| Brief term | This repo | Meaning |
| --- | --- | --- |
| (local) | local dev | Developer machine; not a shared environment |
| `test` | `dev` | Shared cloud integration/test environment |
| `production` | `prd` | Customer-facing production |

## Consequences

- Zero churn across project ids, remote state, domains, Pages projects, GitHub Environments, and CI/CD.
- Documentation and CI/CD use `dev` / `prd` consistently; briefs referring to `test` / `production` are mapped via the
  table above.
- The `dev` name is mildly ambiguous (shared env vs. local). The local-vs-shared distinction is documented in
  [environments.md](../docs/environments.md) and here.

## Alternatives considered

- **Rename to `test` / `production`** — aligns with a generic brief, but GCP project ids are immutable (new projects
  would be required), and it churns state prefixes, domains, Pages projects, GitHub Environments, 19 docs, and 10 ADRs
  for little practical benefit. Rejected.
