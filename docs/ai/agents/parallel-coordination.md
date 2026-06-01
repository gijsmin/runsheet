# Parallel Agent Coordination

## When to use

Read this before running more than one implementer agent at the same time, or before letting an
implementer touch a shared package. It defines the **file-ownership lanes**, the **serialization
points** for shared contracts, and how Claude Code **hooks enforce** the lanes deterministically.

The general rule from [full-spec-implementation-flow.md](full-spec-implementation-flow.md) still
holds: **default to sequential**; parallelize only when tasks touch disjoint files, dependencies are
satisfied, and no generated artifact or migration is shared.

## File-ownership lanes

Each lane-restricted implementer may write only inside its lane. Read-only specialists and reviewers
have no Edit/Write tools and are always parallel-safe.

| Agent | Allowed write lane |
| --- | --- |
| `runsheet-backend-implementer` | `apps/api/**` (not `apps/api/generated/**`), `packages/database/src/{schema,enums,repositories}/**`, `packages/validation/src/**` |
| `runsheet-frontend-implementer` | `apps/dashboard/src/**` (not generated), `packages/ui/**`, `packages/i18n/**` |
| `runsheet-worker-async-implementer` | `apps/worker/**`, `packages/pubsub/**`, `packages/events/**`, `packages/billing/src/outbox/**`, `packages/billing/src/over-limit/**`, `packages/email/src/outbox/**`, `packages/email/src/provider/**` |
| `runsheet-graphql-codegen-implementer` | `apps/api/schema/**`, `apps/dashboard/src/graphql/**` (then regenerates artifacts via `pnpm codegen`) |
| `runsheet-test-implementer` | `**/*.test.ts`, `**/*.integration.test.ts`, `apps/*/test/**` |
| `runsheet-task-planner` | `docs/tasks/**` |
| `runsheet-orchestrator` | `docs/specs/**` |
| `runsheet-refactor-cleanup` | the working diff and its immediate neighbors (not lane-restricted by hook; relies on review) |

## Shared packages

Some packages are used by both the producer (`apps/api`) and the consumer (`apps/worker`). To avoid
two agents writing the same files in parallel, each has a **primary owner**; anything else is a
**serialization point** — edited by the main session or a single serialized handoff, never two
implementers concurrently.

| Package | Primary owner | Rule |
| --- | --- | --- |
| `packages/database` | backend-implementer (`schema/`, `enums/`, `repositories/`) | `migrations/**` is generated — never hand-edit; regenerate via `pnpm db:generate`. A repo method the worker needs is a serialized handoff to backend. |
| `packages/events` | shared contract (no implementer lane) | New event kind/schema in `schemas.ts` / `types.ts` / `constants.ts` is a serialization point: one writer adds it, then producer (api) and consumer (worker) implement against it. |
| `packages/pubsub` | worker-async owns the consumer/provider runtime; contracts shared | A new topic name/payload in `registry.ts` is a serialization point (producer + consumer). |
| `packages/billing` | worker-async (`outbox/**`, `over-limit/**`) | `stripe-client*`, `actions.ts`, `plan-catalog.ts`, `constants.ts` are shared — edited by the main session or a serialized handoff. |
| `packages/email` | worker-async (`outbox/**`, `provider/**`) | `render.ts`, `registry.ts`, `definitions.ts`, `layout/**`, `theme.ts`, `template-key.ts`, `build-url.ts` are shared template content — serialized handoff. |
| `packages/validation` | backend-implementer | Portable schemas shared with the dashboard; the frontend escalates / serializes when both sides need a schema. |
| `packages/i18n` | frontend-implementer | Runtime engine; low-frequency; serialize if email/worker copy is involved. |
| `packages/ui` | frontend-implementer | — |
| `packages/observability`, `packages/tsconfig` | main session (shared infra/config) | Rare; not in any implementer lane. |

## Serialization points

Never run these concurrently with anything that consumes the same contract:

- **GraphQL SDL + codegen** — shared artifacts `apps/api/generated/**`, `apps/dashboard/graphql-env.d.ts`. Change SDL → run `pnpm codegen` → then backend/frontend consume.
- **DB schema + migrations** — `pnpm db:generate` writes `packages/database/migrations/**`; one writer at a time.
- **Async contracts** — new `@runsheet/pubsub` topics, `@runsheet/events` event kinds, outbox schemas.
- **Route trees** — adding dashboard or web routes regenerates the app's `routeTree.gen.ts`; regenerate after, never
  hand-edit.
- **Agent files** — any `.claude/agents/*.md` edit serializes with its `.codex/agents/*.toml` twin.

## Running implementers concurrently

When two implementers in different lanes must run at the same time, spawn them with
`isolation: "worktree"` (Agent tool parameter or subagent frontmatter) so each writes to its own git
worktree and the results merge cleanly. For a fully manual workflow, `git worktree add` a scratch
checkout per branch instead.

## How the lanes are enforced (Claude Code)

`.claude/settings.json` and `.claude/hooks/*.mjs` make the rules above deterministic:

- **`permissions.deny`** blocks reads of secret env files and hand-edits to generated artifacts and the lockfile — for every agent and the main session.
- **`enforce-agent-scope.mjs`** (PreToolUse on `Edit|Write`) reads the active `agent_type` and blocks edits outside that agent's lane. It is a no-op for the main session, unknown agents, and `runsheet-refactor-cleanup`.
- **`block-dangerous-bash.mjs`** (PreToolUse on `Bash`) blocks destructive commands (`rm -rf` of source/config trees, `git clean -f*`, `find … -delete`, recursive `chmod/chown`, force-push) while allowing build-artifact cleanup and `pnpm` scripts.
- **`biome-format.mjs`** (PostToolUse on `Edit|Write`) formats edited files.

**A blocked action is a signal to stop and escalate — never to work around.** If a lane block is
wrong, fix the lane map in `enforce-agent-scope.mjs` (and this doc), don't bypass it.

Operator-only emergency bypass (disables the script hooks for the session): export
`CLAUDE_DISABLE_RUNSHEET_HOOKS=1`. The `permissions.deny` rules still apply.
