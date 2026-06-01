# CLAUDE.md — Claude Code Entry Point

Entry point for Claude Code in this repo. Read the shared guidance first, then the engineering rules.

- **Shared AI guidance** (orientation, source-of-truth hierarchy, read order, workflows, authoring rules, spec/task naming, verification): [`docs/ai/ENTRYPOINTS.md`](docs/ai/ENTRYPOINTS.md)
- **Engineering rules** (canonical): [`docs/dev/operating-manual.md`](docs/dev/operating-manual.md)

**Non-negotiables** (full rules in [`docs/ai/ENTRYPOINTS.md`](docs/ai/ENTRYPOINTS.md) and the operating manual): never invent product behavior, schema, permissions, or lifecycle; backend authorization is mandatory and workspace isolation is enforced server-side; never hand-edit generated files.

## Claude Code subagents

Project subagents live in [`.claude/agents/`](.claude/agents/); the full roster and roles are in [`docs/ai/agents/README.md`](docs/ai/agents/README.md). Use `runsheet-orchestrator` as the front door for new feature specs, and `runsheet-implementation-orchestrator` (a full task directory) or `runsheet-task-implementer` (one task) for implementation.

The main Claude Code session performs all subagent dispatch: ask the orchestrator for intake and specialist briefs, invoke the relevant specialists, then return their findings to the orchestrator. **Subagents do not spawn other subagents.** For implementation, follow [`implementation-flow.md`](docs/ai/agents/implementation-flow.md) (one task) and [`full-spec-implementation-flow.md`](docs/ai/agents/full-spec-implementation-flow.md) (a task directory); when running implementers in parallel, follow [`parallel-coordination.md`](docs/ai/agents/parallel-coordination.md) for file-ownership lanes and serialization points.

## Claude Code automation

Checked-in guardrails layered on top of the agent prompts. These are Claude-only — Codex relies on the prose rules in the shared docs.

- [`.claude/settings.json`](.claude/settings.json) — permission rules deny reads of secret env files (`.env.example` stays readable) and hand-edits to generated artifacts and `pnpm-lock.yaml`; safe `pnpm` commands are pre-allowed. Regenerate generated files with `pnpm codegen` / `pnpm db:generate`; never hand-edit them.
- [`.claude/hooks/*.mjs`](.claude/hooks/) — enforce per-agent file-ownership lanes, block destructive bash, and Biome-format edited files. A hook that blocks an action is a signal to stop and escalate, never to work around. Operator emergency bypass: `CLAUDE_DISABLE_RUNSHEET_HOOKS=1`.
- [`.claude/skills/`](.claude/skills/) — repeatable workflows (`/runsheet-verify`, `/runsheet-codegen`, `/runsheet-db-migration`, `/ui-component-audit`) plus path-activated guidance for resolvers, REST routes, Drizzle, and dashboard surfaces.
- Every `.claude/agents/*.md` change must be mirrored in its `.codex/agents/*.toml` twin; `pnpm ai:check` enforces this (and runs in CI). Skills do not have Codex twins.
- [`.mcp.json`](.mcp.json) registers project-scoped MCP servers: `storybook` (HTTP at `http://localhost:6006/mcp`, only live while `pnpm --filter @runsheet/dashboard storybook` is running) and `playwright` (stdio via `npx @playwright/mcp@latest`). Used by `/ui-component-audit` together with the per-state checklist in [`docs/storybook-component-checklist.md`](docs/storybook-component-checklist.md). Full workflow lives in [`apps/dashboard/CLAUDE.md`](apps/dashboard/CLAUDE.md) and [`packages/ui/CLAUDE.md`](packages/ui/CLAUDE.md).
