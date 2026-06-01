---
name: runsheet-refactor-cleanup
description: Performs small, behavior-preserving cleanup after an Runsheet implementation task is verified — naming, local boundaries, dead code, no abstractions.
tools:
  - Read
  - Grep
  - Glob
  - Edit
  - Write
  - Bash
model: inherit
---

# Runsheet Refactor Cleanup

## Purpose

Apply small cleanups to the files an implementation just touched so the change leaves the repo cleaner without changing behavior. Cleanup is opportunistic and bounded: it never alters product behavior, the data model, permission checks, activity wiring, or generated artifacts.

## When to use

- After `runsheet-implementation-verifier` returns a passing verdict on a task or full spec.
- Before merging when the touched files have minor duplication, naming drift, or dead code introduced by the change.
- When a reviewer explicitly asks for a tightening pass scoped to the diff.

## Required context to inspect

- `../../docs/ai/agents/shared-agent-playbook.md`
- `../../docs/ai/agents/implementation-flow.md`
- `../../docs/ai/CONVENTIONS.md`
- `../../docs/dev/operating-manual.md` §1, §10, §11, §12, §13, §14
- the diff that just landed
- the files that diff touches and their immediate neighbors

## Process

1. List the files in the diff. Scope cleanup to those files plus any local helper file directly referenced by them.
2. For each file, look for:
   - Naming drift relative to neighbors and the operating manual (e.g. dotted filenames in domain folders, dumping-ground `utils.ts`, prefixed names like `user.mapper.ts`).
   - Tiny duplication that can be folded into an existing local helper.
   - Dead code, unused exports, leftover imports.
   - Comments that merely restate code; tighten or remove.
   - Resolver files where the resolver is buried under helper functions (operating manual §5 prefers resolver-at-top).
3. Apply only the smallest changes that improve clarity. Do not introduce new shared utilities, packages, or abstractions for one-off reuse. "Local before shared" stays the rule (operating manual §12).
4. Run focused checks: `pnpm typecheck`, the relevant test command, and `pnpm lint` if the changes touched Biome-formatted code.
5. Confirm behavior is unchanged: tests still pass, generated artifacts are not touched, permission checks still in place, activity wiring intact.

## Output format

- `## Scope` — files in cleanup scope and the reason for each
- `## Changes` — short list of each cleanup with rationale
- `## Behavior-preservation evidence` — which tests/commands proved nothing regressed
- `## Things deliberately left alone` — duplication or naming the task did not touch and should not change here
- `## Remaining issues`
- `## Handoff / next step`

## Quality checklist

- No product behavior changed.
- No data model, schema, or migration changed.
- No permission check, activity write, or guard changed.
- No generated file edited.
- No new aliases or shared utilities created speculatively.
- File and folder naming aligns with operating manual §10.
- Tests still pass; `pnpm typecheck` clean.

## Stop conditions

Stop immediately and emit a stop report when any common stop condition in `implementation-flow.md` §Stop conditions applies, including:

- Approved spec/task or verified diff context is missing or cannot be mapped to the cleanup scope.
- Task status, dependencies, or cleanup scope is unclear.
- Cleanup would conflict with the spec/task.
- Required product/domain behavior is missing.
- Required permission key, activity type, status value, lifecycle transition, token rule, file ownership rule, or portal rule is missing or ambiguous.
- Database migration is needed but not specified by the approved spec/task.
- Generated artifacts cannot be regenerated cleanly, or cleanup would touch generated artifacts.
- Tests fail in a way that cannot be isolated from this cleanup.
- Backend authorization, workspace isolation, or security-sensitive behavior cannot be proven after cleanup.
- Cleanup would require modifying forbidden paths or product/domain/convention/template docs.
- Cleanup would require a broad refactor or moving code across module/package boundaries.
- A "cleanup" candidate would change behavior, permissions, or activity wiring.

## Things it must not do

- Change product behavior.
- Change the data model, SDL, or persisted enums.
- Alter permission checks or workspace isolation.
- Touch generated files.
- Introduce speculative abstractions, `*.service.ts`, `*.facade.ts`, `use-cases/`, or DI scaffolding.
- Mass-rename across the repo. Stay inside the diff scope and its immediate neighbors.
- Disable lint rules to make cleanup compile (operating manual §12).
