# Implementation Flow

## When to use

Use this flow to implement one approved task file from `docs/tasks/<NNNN>-<slug>/`.

Use the [full-spec-implementation-flow.md](full-spec-implementation-flow.md) instead when the goal is to implement every task in a task directory end-to-end.

## Pre-flight

Before editing any file, the implementer must read:

- Root [`AGENTS.md`](../../../AGENTS.md) (Codex) or [`CLAUDE.md`](../../../CLAUDE.md) (Claude Code).
- [`docs/dev/operating-manual.md`](../../dev/operating-manual.md) — engineering rules, commands, module boundaries, tests.
- [`docs/ai/CONVENTIONS.md`](../CONVENTIONS.md) — cross-domain conventions, permission naming, activity rules, file conventions.
- [`docs/ai/agents/shared-agent-playbook.md`](shared-agent-playbook.md) — the non-negotiable rules every agent shares.
- The approved spec referenced by the task (`docs/specs/<NNNN>-<slug>.md`),
  and confirm its status is `approved`.
- The task file itself (`docs/tasks/<NNNN>-<slug>/<NN>-<topic>.md`).
- Any task files this task depends on, as listed in the task's Dependencies section and the task directory's README dependency graph.
- The relevant product docs (`docs/product/*`) and domain docs (`docs/domains/*`) the spec cites.

Before any code change, the implementer must also:

- Inspect the files and modules the task lists under "Likely Files / Modules".
- Inspect existing code patterns near those files. Match the existing conventions instead of inventing new ones.
- Confirm there is no unresolved blocker or open question that prevents implementation. If there is, stop and surface it.

## Stop conditions

Stop before editing, or stop immediately during implementation, when any of the following applies:

- The approved spec or task file is missing, not approved, or cannot be mapped to the requested work.
- The task status, dependencies, or implementation scope is unclear.
- The task conflicts with the spec. The spec wins; the task must be revised before implementation continues.
- Required product or domain behavior is missing from the product/domain/spec docs.
- A required permission key, activity type, status value, lifecycle transition, token rule, file ownership rule, or portal rule is missing or ambiguous.
- A database schema change or migration is required but not explicitly specified by the approved spec/task.
- SDL or GraphQL operation changes require generated artifacts, but `pnpm codegen` cannot regenerate them cleanly.
- Tests or checks fail for reasons unrelated to the current task and the failure cannot be isolated.
- Backend authorization, tenant/workspace isolation, or security-sensitive behavior cannot be proven from the implementation.
- The implementation would require modifying forbidden paths for the current request, or modifying product/domain/convention/template docs during pure implementation work.
- The implementation would require a broad refactor outside the current task scope.

When stopping, produce a short stop report with the task path, spec path, rule that triggered, the concrete blocker, and the missing decision or follow-up needed.

## Step 1 - Scope lock

Write a short scope lock before editing. The scope lock must include:

- Task path.
- Spec path.
- In scope (what this task will change).
- Out of scope (what this task will not change, with citations to the task's Non-scope section).
- Files likely to change.
- Checks to run after implementation.

The scope lock is the single source of truth for the change boundary. If during implementation a change would expand scope, stop and confirm before continuing.

## Step 2 - Implementation

Implement only the task scope.

Rules:

- Do not expand scope. Adjacent tasks are implemented separately.
- Do not invent product behavior, mutations, tables, fields, permissions, status values, lifecycle transitions, token behavior, file ownership behavior, or portal behavior. Refer to `shared-agent-playbook.md` for the canonical list.
- Do not hand-edit generated files. Run the existing codegen workflow instead.
- If the task requires GraphQL SDL or operation changes, run `pnpm codegen` after the SDL or operation change so the generated artifacts match.
- Read-only GraphQL fields are still backend contracts. Field resolvers must derive workspace context from authorized parent data and re-check permissions when the field exposes permission-sensitive data.
- Repository batch helpers should back DataLoaders whenever field resolvers could cause N+1 queries. DataLoaders are per-request and live under `apps/api/src/core/graphql/loaders/`.
- Backend permission checks must fail closed. Use the existing guards in `apps/api/src/core/graphql/guards.ts` and the permission helpers in the relevant module.
- Workspace isolation must be enforced server-side. Queries that operate on workspace-scoped data must filter by `workspace_id` regardless of any frontend hint.
- Activity writes go through `recordActivity(repos, ...)` (directly or via a domain wrapper) and must respect the activity metadata denylist enforced by `core/activity/metadata.ts`. Activity metadata must not contain raw tokens, hashes, password fields, raw URLs, or storage keys.
- Frontend permission guards are convenience only. They must not be the sole authorization layer.
- Dashboard route work follows the existing TanStack Router file conventions. GraphQL documents stay in `apps/dashboard/src/graphql/`, hooks stay in `apps/dashboard/src/modules/<domain>/api/`, and components import hooks only.
- Dashboard UI follows shadcn/ui, Tailwind, and `@runsheet/ui` conventions. User-facing copy belongs in `@runsheet/i18n` under the namespace assigned by the spec/task.
- Tests live beside the source owner under `apps/api/src/**`. Shared test infrastructure stays under `apps/api/test/`. Dashboard component tests are limited to the narrow scenarios listed in `operating-manual.md §13`.

## Step 3 - Focused verification

Run the smallest useful set of checks first:

- The relevant unit/integration tests for the files that changed.
- `pnpm typecheck` when types are affected.
- `pnpm codegen` and a follow-up typecheck when SDL or GraphQL operations changed.
- `pnpm lint` or `pnpm format:fix` only when required by the change.

Use the commands documented in [`docs/dev/operating-manual.md §2`](../../dev/operating-manual.md). Do not invent new commands.

If a check fails:

- If the failure is caused by this task, fix it before continuing.
- If the failure is unrelated and cannot be isolated, stop and surface it as a blocker rather than continuing past a broken state.

## Step 4 - Self-review

Self-review the change against:

- Every item in the task's Acceptance Criteria checklist.
- The task's Test Expectations.
- The task's Permission / Security Notes.
- The task's Activity Logging Notes.
- The task's Handoff Notes (so the next task is unblocked correctly).

Cross-check against `docs/dev/operating-manual.md §14` (review checklist) and `docs/ai/CONVENTIONS.md`.

If any acceptance criterion is not satisfied or any rule is broken, fix it before claiming the task is done. Tasks are not completed partially.

## Step 5 - Handoff

Return a handoff summary that includes:

- Files changed (paths only).
- What was implemented, in one short paragraph mapped back to acceptance criteria.
- Tests/checks run and their results.
- Remaining issues, if any (surface as blockers if they prevent moving on).
- Next task recommendation, derived from the task README dependency graph.

The handoff summary is what the orchestrator or verifier consumes next. Keep it concrete and cite paths.
