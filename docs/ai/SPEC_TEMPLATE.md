# Spec Template

Copy this template when writing a new feature spec or Linear issue. Keep sections short and concrete. Link to docs rather than duplicating them.

## Title

A short, action-oriented title.

## Status

One of: draft, in review, approved, in progress, shipped, deferred, archived.

`deferred` is used when an approved spec is intentionally not in the active implementation queue — the spec stays in `docs/specs/` and its task directory in `docs/tasks/`, but the implementation flow should not pick it up. Promote back to `approved` (or `in progress`) when it returns to the queue.

## Context

The problem this spec solves, the operational situation, and any background relevant to reviewers.

## Goals

What the spec aims to deliver, in product terms.

## Non-Goals / Out of Scope

What is intentionally not included. Helps prevent scope creep.

## Product Docs Consulted

List the product docs that informed this spec (for example `docs/product/mvp.md`, `docs/product/core-flows.md`).

## Domain Docs Consulted

List the domain docs that informed this spec (for example `docs/domains/orders.md`, `docs/domains/items.md`).

## Decisions Applied

Specific rules from the docs that drive this spec, with citations to file paths and section headings.

## Data Model Changes

New tables, new fields, indexes, migrations. Use snake_case names. Reference conventions from `docs/ai/CONVENTIONS.md`.

## API or Handler Changes

GraphQL mutations and queries, REST routes, resolver behavior. Include input validation and authorization sequence.

## Permissions

Permission keys checked. Note whether each is workspace-scoped or event-scoped. Reference the relevant domain doc's permission list.

## Activity Log

Activity types recorded by this spec. Use canonical strings from `docs/domains/activity.md`.

## File Handling, If Relevant

File kinds touched, ownership scope, linking foreign keys, derived URL behavior.

## Token/Code Handling, If Relevant

Raw versus hashed values, rotation behavior, where the raw value is shown or sent.

## Validation Rules

Input validation, required fields, format checks, allocation checks, deadline checks.

## State Transitions

Allowed transitions and required actor or permission per transition.

## UI Notes

Surfaces affected, important UX rules, error states, empty states.

## Test Plan

Unit tests, integration tests, manual verification steps. For API work, name pure/lightweight co-located tests `*.test.ts`, name DB/app-backed tests `*.integration.test.ts`, and keep shared helpers in `apps/api/test/**`.

## Open Questions

Anything still unresolved. Each open question should either be tagged for follow-up or blocked on a product decision.

## Rollout/Migration Notes

Data backfill, feature flag, gating, sequencing with other work.
