# Runsheet AI Agent System

## What this is

This directory contains tool-agnostic process docs used by Codex, Claude Code, and any future agent setup. The shared docs are the durable source of truth so that Codex and Claude Code do not drift.

## File map

| Purpose | Path |
| --- | --- |
| Codex entry point | `../../../AGENTS.md` |
| Claude Code entry point | `../../../CLAUDE.md` |
| Claude Code executable subagents | `../../../.claude/agents/` |
| Codex project custom agents | `../../../.codex/agents/` |
| Shared agent process docs (this directory) | `./` |
| Cross-domain conventions | `../CONVENTIONS.md` |
| Spec template | `../SPEC_TEMPLATE.md` |
| Engineering operating manual | `../../dev/operating-manual.md` |

## Specialist roles

- [orchestrator](shared-agent-playbook.md#orchestrator) — coordinates intake, specialist briefs, synthesis, final review, task-planner handoff
- [product spec](shared-agent-playbook.md#product-spec) — product behavior, flows, MVP boundary, acceptance criteria
- [domain model](shared-agent-playbook.md#domain-model) — entities, relationships, lifecycle, invariants
- [technical architecture](shared-agent-playbook.md#technical-architecture) — backend/DB/GraphQL/dashboard architecture
- [ux ui flow](shared-agent-playbook.md#ux-ui-flow) — routes, states, mobile, accessibility
- [security permissions](shared-agent-playbook.md#security-permissions) — RBAC, isolation, auth, activity safety
- [task planner](shared-agent-playbook.md#task-planner) — accepted spec to ordered task directory
- [qa review](shared-agent-playbook.md#qa-review) — testability, edge cases, broken flows
- [docs consistency](shared-agent-playbook.md#docs-consistency) — naming, terminology, references
- [implementation review](shared-agent-playbook.md#implementation-review) — branch/PR versus spec and tasks

## Implementation roles

- [implementation orchestrator](shared-agent-playbook.md#implementation-orchestrator) — coordinates implementation of an approved spec or task directory, task by task, with verification and review loops
- [task implementer](shared-agent-playbook.md#task-implementer) — implements one task file end-to-end with scope lock and self-review
- [backend implementer](shared-agent-playbook.md#backend-implementer) — API, GraphQL, repositories, loaders, activity wiring, backend authorization and workspace isolation
- [frontend implementer](shared-agent-playbook.md#frontend-implementer) — dashboard routes, pages, forms, hooks, design system, permission-aware UI as convenience only
- [worker async implementer](shared-agent-playbook.md#worker-async-implementer) — `apps/worker` consumers, domain-event relay, and async-package runtimes; enforces the producer/consumer boundary
- [graphql codegen implementer](shared-agent-playbook.md#graphql-codegen-implementer) — SDL and gql.tada operation changes plus the codegen workflow
- [test implementer](shared-agent-playbook.md#test-implementer) — focused unit, integration, and dashboard tests with permission and isolation coverage
- [implementation verifier](shared-agent-playbook.md#implementation-verifier) — read-only verification of an implemented task or spec against acceptance criteria, security, and operating manual
- [refactor cleanup](shared-agent-playbook.md#refactor-cleanup) — small, behavior-preserving cleanup after verification

## Flows

- [spec-generation-flow.md](spec-generation-flow.md)
- [task-generation-flow.md](task-generation-flow.md)
- [implementation-flow.md](implementation-flow.md) — implement one task end-to-end
- [full-spec-implementation-flow.md](full-spec-implementation-flow.md) — implement every task in a spec directory
- [parallel-coordination.md](parallel-coordination.md) — file-ownership lanes, serialization points, and Claude Code hook enforcement for running implementers in parallel
- [review-flow.md](review-flow.md)

## New spec quick path

For a new feature spec, start with the orchestrator role, follow [spec-generation-flow.md](spec-generation-flow.md), run specialist review, then stop after the final spec is written. Only use [task-generation-flow.md](task-generation-flow.md) after the spec is final.

## Implementation quick path

- For one task, use the `runsheet-task-implementer` agent (or a domain-specific implementer when the task is naturally backend, frontend, GraphQL/codegen, or tests) and follow [implementation-flow.md](implementation-flow.md). Run `runsheet-implementation-verifier` after the task and `runsheet-security-permissions` / `runsheet-qa-review` / `runsheet-docs-consistency` only when the change warrants them.
- For a full task directory, use `runsheet-implementation-orchestrator` and follow [full-spec-implementation-flow.md](full-spec-implementation-flow.md). The orchestrator runs the per-task implement→verify loop, runs the final review chain (`runsheet-implementation-review`, `runsheet-security-permissions`, `runsheet-qa-review`, `runsheet-docs-consistency` when applicable), and reports the task graph, selected task order, per-task status, verification summary, and final handoff.
- The main Codex or Claude Code session coordinates any multi-agent dispatch. Agent role files may return handoff briefs, but subagents must not assume they can spawn other subagents directly.
- Every implementation role follows the shared stop conditions in [implementation-flow.md](implementation-flow.md#stop-conditions), including missing approved specs/tasks, unclear scope, missing product/domain decisions, unapproved migrations, codegen failures, unproven authorization/isolation, forbidden paths, broad refactors, and unrelated failing checks.

## Using this with Codex

Codex reads root `AGENTS.md` and can also use project-scoped custom agents from `.codex/agents/*.toml`. The shared docs in this directory define the durable process and quality gates that Codex (with or without custom agents) should follow. If a Codex client does not support `.codex/agents/*.toml` yet, follow the same roles manually through [shared-agent-playbook.md](shared-agent-playbook.md).

## Using this with Claude Code

Claude Code reads root `CLAUDE.md` and can invoke project subagents from `.claude/agents/*.md`. The shared docs in this directory define the durable process and quality gates. Always use `runsheet-orchestrator` as the front door for new feature specs; specialists can also be invoked directly for targeted reviews.

Claude Code also loads guardrails and workflows from `.claude/`:

- `.claude/settings.json` + `.claude/hooks/*.mjs` enforce permission rules, file-ownership lanes, destructive-bash blocking, and Biome auto-format. See [parallel-coordination.md](parallel-coordination.md).
- `.claude/skills/*` provide repeatable workflows: `/runsheet-verify`, `/runsheet-codegen`, `/runsheet-db-migration`, plus path-activated guidance for resolvers, REST routes, Drizzle, and dashboard surfaces.

These are Claude-Code-specific conveniences; the durable rules still live in the shared docs so Codex stays aligned.
