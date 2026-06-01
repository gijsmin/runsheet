# 16. Final verification and cleanup

Status: **not started**

## Spec Section

[0029 §Rollout/Migration Notes](../../specs/0029-attendees-custom-field-values-and-basic-item-assignment.md).

## Goal

Run the full gate sweep, confirm scope exclusions hold, and confirm no generated
files were hand-edited.

## Dependencies

- 01–15.

## Scope

- Run the full validation suite (record exact output; document any environment
  blocker with the affected vs unaffected gates).
- Confirm no generated artifact (GraphQL types, migration snapshots) was hand-edited;
  regenerate with repo commands if drift is found.
- Spot-check design alignment against `docs/designs/attendees/` for the implemented
  surface.
- Run the scope-exclusion + UI/design-drift greps over the implementation and confirm
  no leak of out-of-scope concepts.
- Confirm the Task 01 decisions (tab set, activity API, guestlist-move rule, status
  surface) are reflected consistently in code and tests.

## Non-scope

- New behavior; product/design decisions (locked in Task 01).

## Implementation Notes

- Suggested scope greps over the implementation tree (each hit must be an intentional
  exclusion/guard, not a built feature):

  ```bash
  rg -n -i "briefing_token_hash|issued_at|issue_source|download_file_id|attendees\.order_id|assigned_items\.order_id|order_portal|attendee\.submitted" \
    apps/api packages/database
  rg -n -i "IssuedItemRow|issue button|check-?in|checked[ -]?in|\bissued\b|allocation|partially issued|send briefing|request changes|revoke|issue credentials|submitted by|export (csv|data|attendees|report)|csv export|download export|\bbatch\b|\bwindow\b" \
    apps/dashboard/src/modules/attendees
  ```

## Likely Files / Modules

- None changed for cleanup beyond removing dead code / fixing lint; this is a gate.

## Acceptance Criteria

- [ ] `pnpm codegen:check` clean.
- [ ] `pnpm db:check` clean.
- [ ] `pnpm typecheck` clean.
- [ ] `pnpm test` green.
- [ ] `pnpm test:integration` green (or blocker documented with exact output).
- [ ] `pnpm lint` clean.
- [ ] `pnpm ai:check` clean.
- [ ] `pnpm verify` green.
- [ ] No generated files hand-edited; scope greps show only intentional exclusions.
- [ ] Design alignment spot-checked; Task 01 decisions reflected in code + tests.
- [ ] Storybook/design QA fixtures reviewed for list, drawer, forms, empty/loading/
      error, access-limited, archived/read-only, mobile detail, and mobile filters.

## Test Expectations

- [ ] All Task 15 tests pass under the full suite.

## Validation

```bash
pnpm codegen:check
pnpm db:check
pnpm typecheck
pnpm test
pnpm test:integration
pnpm lint
pnpm ai:check
pnpm verify
```

## Permission / Security Notes

- Final confirmation that authorization, workspace/event isolation, per-field
  permissions, no-token, and no-assigned-item-flow guarantees hold.

## Activity Logging Notes

- Final confirmation that activity types + safe metadata are correct.

## Handoff Notes

- On green, 0029 implementation is complete. The spec `draft → approved` promotion
  (and any domain-doc alignment) remains a separate, human-approved step.
