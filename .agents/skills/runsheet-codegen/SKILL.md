---
name: runsheet-codegen
description: Regenerate Runsheet GraphQL/codegen artifacts and verify they are committed. Use after changing GraphQL SDL, gql.tada documents, or routes, or when codegen:check fails in CI.
disable-model-invocation: true
allowed-tools: Bash(pnpm codegen) Bash(pnpm codegen:check)
---

Regenerate generated artifacts and confirm they are up to date.

1. Run `pnpm codegen` — regenerates `apps/api/generated/*`, `apps/dashboard/graphql-env.d.ts`, and `apps/dashboard/src/routeTree.gen.ts`.
2. Run `pnpm codegen:check` — confirms there is no uncommitted drift.

Never hand-edit generated files. If codegen fails, report the root cause (usually an SDL or gql.tada document error) and stop — do not edit generated output.
