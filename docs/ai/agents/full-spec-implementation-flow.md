# Full Spec Implementation Flow

## When to use

Use this flow to implement every task under `docs/tasks/<NNNN>-<slug>/`, task by task, with verification after each task and final review at the end.

Use [implementation-flow.md](implementation-flow.md) instead when the goal is to implement only one task file.

## Pre-flight

Before starting, the orchestrator (or main session simulating the orchestrator) must read:

- The approved spec at `docs/specs/<NNNN>-<slug>.md`. The spec must have status `approved`.
- The task directory README at `docs/tasks/<NNNN>-<slug>/README.md`.
- Every task file under `docs/tasks/<NNNN>-<slug>/`.
- Cross-spec dependencies listed in the task README (other specs/tasks this batch depends on).
- [`shared-agent-playbook.md`](shared-agent-playbook.md), [`implementation-flow.md`](implementation-flow.md), [`review-flow.md`](review-flow.md).
- [`docs/dev/operating-manual.md`](../../dev/operating-manual.md) and [`docs/ai/CONVENTIONS.md`](../CONVENTIONS.md).

Before the first task is implemented, the orchestrator must:

- Build the dependency graph from the task README and per-task Dependencies sections.
- Identify task batches that can run independently and tasks that must be sequential.
- Confirm no task has an unresolved blocker, unclear status/scope, an open question that affects implementation, or a missing cross-spec dependency.

If any of those conditions fail, stop and surface the blocker. Do not begin implementation from an unstable spec or an incomplete task batch.

## Orchestrator output

The orchestrator must keep a running implementation report with:

- Task graph — dependency graph from the README and per-task Dependencies sections.
- Selected task order — sequential order, or justified parallel batches only when the Parallel work rules below allow them.
- Per-task status — pending, in progress, verified, blocked, or deferred, with the reason for any non-standard state.
- Verification summary — verifier verdict and key findings after each task.
- Final handoff — changed files, checks run, review-chain summary, remaining issues, and recommended next step.

## Execution model

Default to sequential implementation in the task order documented by the task README's "Suggested Implementation Sequence" or, if absent, the numeric order of task files.

For each task:

1. Run [`implementation-flow.md`](implementation-flow.md) end-to-end for that task.
2. Run verification (using `runsheet-implementation-verifier`, or the equivalent checks documented in the task's Test Expectations and the operating manual).
3. Produce a commit-ready handoff summary that maps each Acceptance Criteria item to a file/line or test in the change.
4. Continue to the next task only if the current task has no blocker. A failing relevant test, missing permission check, missing co-located test, or hand-edited generated file is a blocker.

The orchestrator never silently changes the order. If a task is skipped or deferred, that decision is recorded in the final handoff with the reason.

## Parallel work

Parallelize tasks only when every condition holds:

- The tasks touch disjoint files.
- The dependencies between them are explicit and satisfied.
- They do not share generated artifacts. SDL changes, GraphQL operations, and dashboard `gql.tada` documents that trigger codegen serialize through codegen — never parallelize tasks that both edit SDL or both add operations that run through the same codegen step.
- There is no risk of conflicting migrations.
- The task README explicitly allows parallel work, or the parallel slice is small and reviewable.

When parallel work is allowed, each parallel branch still runs [`implementation-flow.md`](implementation-flow.md) and verification independently before merging back into the sequential plan.

For the concrete file-ownership lanes per implementer, the shared-package serialization rules, and how Claude Code hooks enforce them (including `isolation: "worktree"` for true concurrency), see [`parallel-coordination.md`](parallel-coordination.md).

## Final review

After all tasks complete, run the full review chain:

- `runsheet-implementation-review` — confirms every acceptance criterion is met, every new permission key has a backend check, every new resolver has a co-located test, and no generated file was hand-edited.
- `runsheet-security-permissions` — RBAC, workspace isolation, backend checks, activity logging, last-owner protection, self-lockout, invitation security.
- `runsheet-qa-review` — testability, edge cases, broken flows, missing failure states.
- `runsheet-docs-consistency` — only when the implementation also changed docs (specs and tasks should remain unchanged during pure implementation work).
- The repo's recommended final checks per [`operating-manual.md §14`](../../dev/operating-manual.md): `pnpm codegen` (if SDL/operations changed), `pnpm typecheck`, `pnpm test`, `pnpm lint`.

The final handoff is only produced once every review returns without `[blocker]` findings.

After all reviews pass, update the implemented spec's frontmatter `Status` from `approved` to `shipped` as the last step before the handoff. Note the status flip in the handoff summary. Skipping this step is why specs drift between `approved` and shipped code.

## Stop conditions

Stop and surface a blocker if any of the following appear:

- The approved spec or task directory is missing, not approved, or cannot be mapped to the requested work.
- A task's status, dependencies, or implementation scope is unclear.
- A spec/task contradiction. The spec wins; the task must be revised before continuing.
- Required product or domain behavior is missing from the docs. Surface as an open question; do not invent.
- A required permission key, activity type, status value, lifecycle transition, token rule, file ownership rule, or portal rule is missing or ambiguous.
- A database migration is needed but not in the spec or task scope. Migrations are part of an approved spec — never add one ad hoc during implementation.
- Generated files cannot be regenerated cleanly (codegen errors). Diagnose root cause; do not edit generated files by hand.
- Tests fail for reasons unrelated to the current task and cannot be isolated to a prior commit. Do not silence unrelated failures.
- Backend authorization, tenant/workspace isolation, or security-sensitive behavior cannot be proven from the implementation.
- Implementation would require modifying forbidden paths for the current request, or modifying product/domain/convention/template docs during pure implementation work.
- Implementation would require a broad refactor outside the current task scope.

In each case, the orchestrator produces a stop report citing the spec/task, the rule, and the missing decision, and waits for resolution before resuming.
