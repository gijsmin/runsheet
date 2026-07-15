# AGENTS.md — Codex Entry Point

Entry point for OpenAI Codex in this repo. Read the shared guidance first, then the engineering rules.

- **Shared AI guidance** (orientation, source-of-truth hierarchy, read order, workflows, authoring rules, spec/task naming, verification): [`docs/ai/ENTRYPOINTS.md`](docs/ai/ENTRYPOINTS.md)
- **Engineering rules** (canonical): [`docs/dev/operating-manual.md`](docs/dev/operating-manual.md)

## Codex agents

Project-scoped Codex custom agents live in [`.codex/agents/`](.codex/agents/). Each has a Claude Code twin under [`.claude/agents/`](.claude/agents/); the two sets are kept in sync by [`scripts/check-agent-parity.mjs`](scripts/check-agent-parity.mjs), run via `pnpm ai:check` (and in CI). If a Codex client does not support `.codex/agents/*.toml`, follow the same roles manually through [`docs/ai/agents/shared-agent-playbook.md`](docs/ai/agents/shared-agent-playbook.md).

Codex relies on the **prose rules** in the shared docs and the operating manual. The Claude-only hooks and `.claude/settings.json` guardrails do not apply to Codex, so follow the documented rules directly — never hand-edit generated files (`apps/api/generated/`, API persisted-operation manifests, dashboard/mobile `graphql-env.d.ts`, generated route trees, mobile SQLite migrations, or database migrations); never read or log secrets. Key always-on rules: never invent product behavior, schema, permissions, or lifecycle; record assumptions or open questions instead. Backend authorization is mandatory and workspace isolation is enforced server-side.

## Compatibility note

Older specs and tasks may reference root `AGENTS.md §1`–`§15`. Those engineering rules now live in [`docs/dev/operating-manual.md`](docs/dev/operating-manual.md) under the corresponding sections.
