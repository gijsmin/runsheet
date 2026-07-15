# AI Agent Entrypoints (shared)

Shared orientation for any AI tool working in this repo. The tool-specific entry
points — [`CLAUDE.md`](../../CLAUDE.md) (Claude Code) and [`AGENTS.md`](../../AGENTS.md)
(OpenAI Codex) — link here instead of duplicating this content. Substantive rules
live in the linked canonical docs, not here.

## Project orientation

- pnpm monorepo: `apps/api`, `apps/dashboard`, `apps/web`, `apps/external`, `apps/mobile`, `apps/worker`, and shared `packages/*`.
- `apps/api` is producer-only; `apps/worker` consumes Valkey stream deliveries for email/billing outbox rows and runs over-limit reconciliation. Domain-event relay code is present but dormant.
- See [`README.md`](../../README.md) for the stack, repository layout, and environment variables.

## Source-of-truth hierarchy

When sources disagree, flag the conflict rather than guessing.

- **Code** is the source of truth for already-implemented behavior.
- For intent and rules, **domain docs** ([`docs/domains/*`](../domains/)) win over **product docs** ([`docs/product/*`](../product/)); [`docs/product/glossary.md`](../product/glossary.md) is canonical for terminology.
- [`docs/specs/*`](../specs/) and [`docs/tasks/*`](../tasks/) describe current implementation slices; completed specs/tasks are historical baselines, not current truth when they conflict with code.
- Canonical engineering rules: [`docs/dev/operating-manual.md`](../dev/operating-manual.md). Cross-domain conventions: [`CONVENTIONS.md`](CONVENTIONS.md). Spec template: [`SPEC_TEMPLATE.md`](SPEC_TEMPLATE.md).

## Recommended read order

1. [`docs/README.md`](../README.md)
2. Relevant [`docs/product/*`](../product/)
3. Relevant [`docs/domains/*`](../domains/)
4. [`CONVENTIONS.md`](CONVENTIONS.md)
5. Relevant `docs/specs/*`, if one exists
6. Relevant `docs/tasks/*`, if one exists
7. [`docs/dev/operating-manual.md`](../dev/operating-manual.md)

## Authoring rules

- Do not invent product behavior, tables, fields, permissions, activity types, status values, lifecycle transitions, token behavior, file ownership behavior, or portal behavior.
- For specs and tasks, record missing details as explicit assumptions or open questions.
- For implementation work, ask before creating behavior not grounded in existing docs.
- Backend authorization is mandatory for permissions-sensitive features; frontend permission guards are convenience only; workspace isolation is enforced server-side.

Full non-negotiables and the complete "Do not invent" rule live in [`docs/dev/operating-manual.md`](../dev/operating-manual.md) §1 and [`agents/shared-agent-playbook.md`](agents/shared-agent-playbook.md).

## Spec and task naming

- Specs: `docs/specs/<NNNN>-<slug>.md`
- Tasks: `docs/tasks/<NNNN>-<slug>/<NN>-<topic>.md`
- The task directory `NNNN` prefix must match the spec number; the slug may be a shortened form of the spec slug, and the task README must link the spec explicitly.

## Agent workflows

Tool-agnostic process docs live in [`agents/`](agents/) — start at the [agent index](agents/README.md):

- Spec generation, task generation, one-task and full-spec implementation, and reviews are each documented as flows under `agents/`.
- [`agents/shared-agent-playbook.md`](agents/shared-agent-playbook.md) holds the shared roles, quality standards, and non-negotiable rules.
- [`agents/parallel-coordination.md`](agents/parallel-coordination.md) defines file-ownership lanes for running implementers in parallel.

Executable agents live in [`.claude/agents/`](../../.claude/agents/) (Claude Code) and [`.codex/agents/`](../../.codex/agents/) (Codex). The two sets are kept in sync by [`scripts/check-agent-parity.mjs`](../../scripts/check-agent-parity.mjs) (`pnpm ai:check`).

## Verification commands

Commands are documented in [`docs/dev/operating-manual.md`](../dev/operating-manual.md) §2 and the script table in [`README.md`](../../README.md). Common gates:

- `pnpm verify:fast` — typecheck + lint, no DB/network; the default gate for most changes.
- `pnpm codegen:check` — after GraphQL SDL / dashboard route changes.
- `pnpm db:check` — after Drizzle schema changes.
- `pnpm ai:check` — after editing `.claude`/`.codex` agents or `.claude/hooks`.
- `pnpm verify` — full gate (codegen, typecheck, lint, tests, build); needs Postgres.
