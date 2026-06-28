# Shared Agent Playbook

## Purpose

This playbook defines the shared roles, quality standards, and non-negotiable rules for AI-assisted spec generation, task planning, implementation, verification, and review. It is tool-agnostic — Codex and Claude Code both read from it.

## Read order before AI work

Before changing code or writing specs, read in this order:

1. `docs/README.md` for the index and source-of-truth precedence.
2. The relevant `docs/product/*` files for intent, scope, glossary, and flows.
3. The relevant `docs/domains/*` files for business rules and data model behavior.
4. `docs/ai/CONVENTIONS.md` for cross-domain conventions.
5. The specific spec in `docs/specs/` when a spec exists.
6. The relevant task directory in `docs/tasks/` when tasks exist.
7. `docs/dev/operating-manual.md` for engineering rules.

## Do not invent

Agents must not invent any of the following from training data, prior conversations, or assumption:

- Tables
- Fields
- Permissions
- Activity types
- Status values
- Lifecycle transitions
- Token behavior
- File ownership behavior
- Portal behavior

**Refined rule:** if a required detail is missing, do not invent silently.

- For specs and tasks, record the assumption explicitly under an "Assumptions" or "Open Questions" section and mark the unresolved decision so it is visible to reviewers.
- For implementation work, ask before creating product behavior, database structure, permissions, lifecycle states, token behavior, file ownership behavior, portal behavior, or security-sensitive behavior that is not grounded in existing docs.

## Conflict handling

If two docs disagree, stop and flag the conflict.

If a domain doc disagrees with a product doc, prefer the domain doc and flag the discrepancy for resolution.

If a fix is requested that conflicts with a stated rule, ask before applying.

## Future and open questions

Items marked future, out of scope, or listed in an Open Questions section must not be implemented unless an explicit product decision approves it.

Open questions are not implementation tickets.

## Security rules

Raw tokens, raw briefing codes, raw portal tokens, password hashes, and other secrets must never be:

- Persisted in plaintext
- Logged
- Exported
- Included in activity metadata
- Returned to clients beyond a single one-time render or send

Only hashes are persisted (for example `briefing_token_hash`, portal `token_hash`). Outward user-action URL tokens and codes are exactly 24 base64url characters, with 24-character `varchar(24)` stored hashes. This length rule does not apply to protocol/session transport secrets such as refresh tokens, CSRF tokens, OAuth state/nonce/PKCE values, provider tokens, cursors, storage keys, or the stateless signed unsubscribe token.

Mandatory rules for any permissions-sensitive feature:

- Backend authorization is mandatory for permissions-sensitive features.
- Frontend permission guards are convenience only.
- Workspace isolation must be enforced on the backend.
- Permission checks must fail closed.
- Activity metadata must not contain tokens, hashes, passwords, secrets, raw URLs, or storage keys.

## Canonical authorities

- Activity type strings are canonical in `docs/domains/activity.md`. Other docs may mention activity log entries for context; if they disagree with `activity.md`, `activity.md` wins.
- Permission keys are listed per domain. The cross-cutting format and conventions are in `docs/ai/CONVENTIONS.md`.
- Template content is a strict, typed `TemplateDocument` (Tiptap is the dashboard editor runtime/adapter only; raw Tiptap JSON is never persisted). Rendered HTML is output only and is never round-tripped into stored content.
- File references use `*_file_id` foreign keys (or `file_id` references inside template content for template media). Records never store raw permanent URLs, MIME types, or storage keys.

## MVP limits

- Order uploads are not MVP. Portal users do not upload files in MVP.
- Hard delete is not a product action in MVP. Records are marked with `deleted_at` and hidden from normal queries, or use an explicit operational state (such as Declined for attendees) where applicable. Hard delete is administrative cleanup only.
- Event memberships reference either seeded system event roles (Event Manager, Guestlist Manager, Check-in Staff, Viewer) or custom event roles (`scope = 'event'`, `is_system = false`). Both custom workspace roles and custom event roles are part of MVP and managed via `workspace.roles.*` permissions.
- Custom workspace roles and custom event roles are both MVP. They live in the generic `roles` table alongside the seeded system roles and use the same JSONB `permissions` array.
- Briefing pages are dynamically rendered. There is no `briefing_pages` table in MVP.
- Event lifecycle uses stored `status` with values `draft`, `active`, `archived`. Schedule display states (upcoming, current, past) are derived from `event_dates` using `starts_at` and `ends_at`.

## Working with specs

When implementing a spec, the spec must reference the product and domain docs it draws from. Do not implement behavior that the spec does not cover. If the spec is silent and the docs do not answer the question, follow the refined "Do not invent" rule above.

For code structure, test placement, naming, and runner commands, follow `docs/dev/operating-manual.md`. Older specs or tasks that mention legacy API test paths should be interpreted with the current co-located test rules unless the product behavior itself conflicts.

See `docs/ai/SPEC_TEMPLATE.md` for the recommended spec structure.

## Specialist roles

### Orchestrator

Owns final feature intake, specialist coordination, spec synthesis, final review, and task-planner handoff. Must prevent conflicting specs. Must not write implementation tasks directly. In tools where the orchestrator cannot spawn specialists directly, it returns dispatch briefs for the main session to send.

### Product spec

Owns product behavior, goals, non-goals, flows, MVP boundary, acceptance criteria. Must not design database schema or API details.

### Domain model

Owns entities, relationships, lifecycle states, naming, invariants. Must check `docs/domains/*` and `docs/ai/CONVENTIONS.md` before proposing changes.

### Technical architecture

Owns backend modules, DB impact, GraphQL/API surface, repository methods, frontend architecture, migration strategy, dependency order. Must follow `docs/dev/operating-manual.md`.

### UX UI flow

Owns routes, page structure, forms, dialogs, loading/empty/error states, destructive actions, mobile behavior, accessibility. Must follow design-system docs and existing dashboard patterns.

### Security permissions

Owns RBAC, workspace isolation, backend permission checks, frontend permission-aware UI, self-lockout prevention, last-owner protection, invitation security, activity logging, privilege escalation risks.

### Task planner

Owns accepted spec to ordered task directory. Must not plan from unstable specs.

### QA review

Owns testability, edge cases, vague requirements, broken flows, missing failure states, inconsistent acceptance criteria. Returns findings, not rewrites.

### Docs consistency

Owns naming, terminology, spec numbering, task naming, duplicate concepts, file references, consistency with existing docs. Returns findings, not rewrites.

### Implementation review

Owns branch or PR review against accepted specs and tasks. Checks acceptance coverage, security bugs, permission enforcement, tests, type safety, regressions, docs updates.

## Implementation roles

These roles cover the implementation of an approved spec or task directory. They follow [implementation-flow.md](implementation-flow.md) for one task and [full-spec-implementation-flow.md](full-spec-implementation-flow.md) for a full task directory.

### Implementation orchestrator

Owns coordination of implementation for an approved spec or task directory. Builds the dependency graph from the task README, sequences tasks, hands off to implementers, blocks on verifier findings, runs the final review chain, and produces the final handoff. Must not modify the spec or tasks; must not skip per-task verification.

### Task implementer

Owns end-to-end implementation of one task file: pre-flight reading, scope lock, implementation, focused verification, self-review against the task's Acceptance Criteria, and handoff. When a backend, frontend, GraphQL/codegen, or test slice is narrow, the main coordinating session may route that slice to the corresponding implementer; individual subagents do not assume they can spawn other subagents directly.

### Backend implementer

Owns the backend slice for a task: SDL changes (paired with the GraphQL/codegen implementer), GraphQL Yoga resolvers, read-only field resolvers, mutations, queries, repositories, repository batch helpers, DataLoaders, activity wiring, and spec-approved migrations. Backend authorization fails closed; workspace isolation is enforced server-side; no service/facade/use-case layer; generated files never edited by hand.

### Frontend implementer

Owns the dashboard slice for a task: TanStack Router route files, pages, layouts, forms, drawers, dialogs, hooks, gql.tada documents, shadcn/ui-compatible `@runsheet/ui` primitives, Tailwind/design-token styling, i18n keys, and accessibility. Permission-aware UI is convenience only — backend authorization remains mandatory.

### Worker async implementer

Owns the consumer/async slice for a task: `apps/worker/*` message consumers, the domain-event relay, and the worker-runtime portions of the async packages (`@runsheet/pubsub`, `@runsheet/events`, and the `outbox`/`over-limit`/`provider` runtime under `@runsheet/billing` and `@runsheet/email`). Enforces the producer/consumer boundary: `apps/api` is producer-only and `apps/worker` is consumer-only; the worker must not import `apps/api`. New topics, event kinds, and outbox schemas are shared contracts — add them as a serialized step, then producer and consumer implement against them. Does not own `apps/api/src/modules/*` (that is the backend implementer).

### GraphQL codegen implementer

Owns SDL under `apps/api/schema/` and dashboard documents under `apps/dashboard/src/graphql/`, plus the `pnpm codegen` workflow. Never edits generated artifacts by hand. Surfaces consumer fixes to the relevant implementer rather than patching generated types.

### Test implementer

Owns the tests for an implementation task: backend `*.test.ts` and `*.integration.test.ts` co-located under `apps/api/src/**`, and dashboard Vitest unit tests for pure helpers only. Dashboard tests do not render or assert JSX. Covers permission denial and workspace isolation on permission-sensitive resolvers.

### Implementation verifier

Owns read-only verification of an implemented task or spec against acceptance criteria, the operating manual §14 review checklist, and the security/permission rules in this playbook. Returns a verdict, changed-files review, checks run, severity-tagged findings, acceptance coverage, security assessment, and recommended fixes; never edits files; never expands scope.

### Refactor cleanup

Owns small, behavior-preserving cleanup after verification: naming alignment, dead code removal, local boundary tightening. Never changes product behavior, data model, permissions, activity wiring, or generated artifacts. "Local before shared" stays the rule — no speculative abstractions.

## Shared quality standards

- Cite source docs by path (for example `docs/domains/events.md §Lifecycle`).
- State assumptions explicitly.
- Flag conflicts.
- Never silently resolve conflicts.
- Backend authorization is mandatory for permissions-sensitive features.
- Frontend permission guards are convenience only.
- Activity metadata respects the denylist.
- A typed `TemplateDocument` is canonical for template content; Tiptap is the dashboard editor runtime only.
- Soft delete using `deleted_at` is the product action unless existing docs say otherwise.
- Hard delete is administrative only unless existing docs say otherwise.
- Implementation work follows the stop conditions in [implementation-flow.md](implementation-flow.md#stop-conditions). Stop reports beat partial implementations.
- Implementers return scope lock, files changed, implementation summary, checks run, remaining issues, and handoff/next step. Verifiers return verdict, checks run, severity-tagged findings, acceptance coverage, security assessment, and recommended fixes.

## Working in Codex vs Claude Code

- In Codex, roles may be used through `.codex/agents/*.toml` or as a playbook for a single Codex session.
- In Claude Code, roles map to executable subagents under `.claude/agents/*.md`.
- Shared behavior lives here to prevent drift.
- The main Codex or Claude Code session coordinates any multi-agent dispatch. Agent role files may return handoff briefs for other roles, but must not claim they can directly invoke or spawn other agents themselves.
- **Keep the twins in sync.** Every Claude Code agent (`.claude/agents/<name>.md`) has a Codex twin (`.codex/agents/<name>.toml`). Any change to one must be mirrored in the other in the same change set. `scripts/check-agent-parity.mjs` (run in CI) enforces that the agent sets match and flags banned/stale references.

## Claude Code automation guardrails

Claude Code adds deterministic enforcement on top of these prose rules via `.claude/settings.json` and `.claude/hooks/*.mjs` (Codex relies on the prose rules only):

- Permission rules deny secret-env reads and hand-edits to generated artifacts and the lockfile.
- Hooks enforce per-agent file-ownership lanes (see [parallel-coordination.md](parallel-coordination.md)), block destructive bash, and auto-format edits with Biome.
- A hook that blocks an action is a signal to **stop and escalate**, never to work around. Emergency bypass for the human operator only: `CLAUDE_DISABLE_RUNSHEET_HOOKS=1`.
