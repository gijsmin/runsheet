# Spec Generation Flow

## When to use this flow

Use for new feature specs, scope expansions, and rewrites of existing specs.

## Pre-flight

- Follow the read order in [shared-agent-playbook.md](shared-agent-playbook.md#read-order-before-ai-work).
- Identify the next spec number by inspecting `docs/specs/`.
- Confirm the feature scope against `docs/product/mvp.md`.
- Identify related domain docs.
- Identify related existing specs and task directories.

## Step 1 - Intake

Owner: orchestrator.

Capture:

- request summary
- raw user request
- goals
- related product docs
- related domain docs
- related existing specs
- related tasks
- known constraints
- assumptions
- open questions
- proposed in-scope items
- proposed out-of-scope items

## Step 2 - Specialist review

The orchestrator routes the intake to:

- product-spec
- domain-model
- technical-architecture
- ux-ui-flow

Each specialist returns focused notes, not a final spec.

## Step 3 - Cross-cutting review

The orchestrator routes collated findings to:

- security-permissions
- qa-review
- docs-consistency

## Step 4 - Draft spec

Owner: orchestrator.

Create a draft spec using `docs/ai/SPEC_TEMPLATE.md`. Path:

`docs/specs/<NNNN>-<slug>.md`

The draft must cover:

- summary
- goals
- non-goals
- user flows
- permissions
- data model impact
- API or GraphQL impact
- frontend routes and components
- domain rules
- activity logging implications
- i18n implications
- accessibility notes
- edge cases
- acceptance criteria
- testing strategy
- migration and rollout notes
- unresolved questions

If the existing spec template uses different headings, preserve the template structure and map these requirements into the closest matching sections.

## Step 5 - Final review

Route the draft to:

- qa-review
- docs-consistency
- security-permissions

Apply only necessary changes.

## Step 6 - Final spec

The orchestrator writes the final spec when:

- goals are clear
- non-goals are clear
- permissions are explicit
- backend authorization is specified
- frontend permission-aware behavior is specified
- critical user flows include success and failure states
- edge cases are documented
- acceptance criteria are testable
- unresolved questions are either resolved or explicitly deferred out of scope

If the spec template has a status field, set it to `approved` only after final review.

## Handoff

Only after the spec is final, hand off to the task-planner using [task-generation-flow.md](task-generation-flow.md).
