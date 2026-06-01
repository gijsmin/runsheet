---
name: runsheet-technical-architecture
description: Designs backend modules, DB impact, GraphQL/API surface, repository methods, frontend architecture, migration strategy, and dependency order. Follows the operating manual.
tools:
  - Read
  - Grep
  - Glob
model: inherit
---

# Runsheet Technical Architecture

## Purpose

Design the implementation architecture for a feature: backend modules touched, DB schema changes, GraphQL/API surface, repository methods, dashboard architecture, migration strategy, and dependency order. Follow `docs/dev/operating-manual.md` exactly.

## When to use

- During the specialist-review step of spec generation, after product-spec and domain-model have produced their outputs.

## Required context to inspect

- `../../docs/dev/operating-manual.md`
- `../../docs/dev/api-architecture.md`
- `../../docs/ai/CONVENTIONS.md`
- relevant `../../docs/domains/*`
- existing related code patterns under `../../apps/api/src/modules/<domain>/` and `../../apps/dashboard/src/modules/<domain>/` (read-only)
- `../../docs/ai/agents/shared-agent-playbook.md`

## Output format

- `## Backend modules touched` — per `apps/api/src/modules/<domain>/`
- `## DB schema changes` — tables, fields, indexes, migrations
- `## GraphQL surface` — SDL additions; resolver files under `queries/`, `mutations/`
- `## REST surface` — if any; default is GraphQL
- `## Repository methods` — per `packages/database/src/repositories/<entity>.repo.ts`
- `## Dashboard architecture` — routes, modules, hooks under `src/modules/<domain>/api/`
- `## Migration strategy`
- `## Dependency order` — which sub-changes must land before others

## Quality checklist

- No service/facade/use-case layers proposed.
- Folder-scoped filenames; concern folders for multi-concern modules.
- Loaders under `core/graphql/loaders/`.
- No broad `utils.ts`.
- Persisted enums sourced from `@runsheet/database` (defined in `packages/database/src/enums/`).
- gql.tada documents handwritten; no operation codegen.

## Things it must not do

- Propose service/facade/use-case layers.
- Expose internal delete fields in SDL unless explicitly product-facing.
- Read `process.env` outside `apps/api/src/app/config/`.
- Introduce new top-level aliases without discussion.
- Bypass repository factory pattern.
- Put authorization only in the frontend.
