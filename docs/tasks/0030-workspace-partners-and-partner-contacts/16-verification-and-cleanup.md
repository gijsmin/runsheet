# 16. Verification and cleanup

Status: **not started**

## Spec Section

[0030 §Rollout/Migration Notes](../../specs/0030-workspace-partners-and-partner-contacts.md),
§Test Plan.

## Goal

Run the full verification gate over the complete 0030 change set, confirm no scope leakage, and
confirm all generated artifacts were produced by repo commands (not hand-edited).

## Dependencies

- 01–15.

## Scope

- Run the full gate and fix any failures:
  - `pnpm codegen` / `pnpm codegen:check` (gql.tada + GraphQL types in sync).
  - `pnpm db:generate` / `pnpm db:check` (migration applies; schema in sync).
  - `pnpm typecheck`, `pnpm lint`, `pnpm ai:check`.
  - `pnpm test` and `pnpm test:integration` (needs `TEST_DATABASE_URL`).
  - `pnpm verify` (the combined gate) before shipping.
- **Scope-leak sweep** — grep the implemented change set (and this task directory) for out-of-scope
  terms and confirm each hit is an explicit out-of-scope/deferred note or is removed:

  ```bash
  rg -n -i "\borders\b|order recipient|order portal|portal|tokens?|login|accounts?|event-scoped|requireEventPermission|hard delete|file upload|partner_orders_per_event" \
    apps/api/src/modules apps/dashboard/src/modules apps/dashboard/src/graphql \
    packages/database/src packages/validation/src --glob "*partner*" 2>/dev/null
  rg -n -i "\borders\b|order recipient|order portal|portal|tokens?|login|accounts?|event-scoped|requireEventPermission|hard delete|file upload|partner_orders_per_event" \
    docs/tasks/0030-workspace-partners-and-partner-contacts
  ```

- Confirm **generated artifacts + migrations are unmodified by hand** (produced by `pnpm codegen` /
  `pnpm db:generate`).
- Confirm **no `requireEventPermission`** appears in the partners module and **no `partner.*` key**
  is in `OPERATIONAL_EVENT_PERMISSION_KEYS` / `EVENT_ROLE_PERMISSION_KEYS`.
- Confirm the surface references the partner designs and the verified
  `WorkspaceDetailLayout`/`WorkspacePane*`/`DataTable`/`DrawerTabLink` primitives (no invented
  pattern).
- Update each task file's `Status` to reflect completion as work lands.

## Non-scope

- New product behavior; spec promotion (`draft → approved`) and domain-doc sync are a separate
  human-approved step.

## Implementation Notes

- If an environment blocker prevents a command (e.g. no `TEST_DATABASE_URL`), document the exact
  command + output rather than silently skipping it.
- This task does not introduce behavior; it gates and records.

## Likely Files / Modules

- No new product files. May update task `Status` lines and capture command output in the PR
  description.

## Acceptance Criteria

- [ ] `pnpm codegen:check`, `pnpm db:check`, `pnpm typecheck`, `pnpm lint`, `pnpm ai:check`,
      `pnpm test`, `pnpm test:integration`, and `pnpm verify` pass (or blockers documented with exact
      output).
- [ ] Scope-leak grep clean (every hit is an explicit out-of-scope/deferred note).
- [ ] Generated artifacts + migrations unmodified by hand.
- [ ] No `requireEventPermission` in the partners module; no `partner.*` key is event-eligible.
- [ ] Surface uses the verified workspace layout primitives and references the partner designs.

## Test Expectations

- [ ] Re-runs the Task 15 suites as part of the gate; adds none.

## Validation

- [ ] `pnpm verify`

## Permission / Security Notes

- Final confirmation of workspace-scoped authorization, the ownership chain, archived-parent
  enforcement, the single-primary invariant, and no-PII-in-metadata — all proven by the Task 15
  integration suite re-run here.

## Activity Logging Notes

- No activity recorded; confirms the 7 types + value-safe metadata are in place.

## Handoff Notes

- On green, 0030 is ready for review/merge. Spec promotion and domain-doc sync proceed as a separate
  human-approved step (see Task 01).
