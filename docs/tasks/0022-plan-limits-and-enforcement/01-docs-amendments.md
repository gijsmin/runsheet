# 01. Docs amendments

## Goal

Amend the domain docs and operating manual to reflect that
plan-limit enforcement now exists, and to document the
entitlements-service usage pattern.

## Dependencies

- [0022 spec](../../specs/0022-plan-limits-and-enforcement.md)
  approved.
- 0020 task 01 (its docs amendments must be in place; this task
  builds on them).

## Scope

- **`docs/domains/workspaces.md`**: extend the "Billing
  Restrictions" replacement (from 0020 task 01) with a note that
  workspace mutations are now plan-limit-gated per 0022, with
  cross-reference to this spec.
- **`docs/domains/events.md`**: in the event-creation section,
  note that creating events is subject to plan limits (with
  cross-reference). Document the active-event count rule.
- **`docs/domains/attendees.md`**: note the soft-block on attendee
  import overrun and the publish-event block.
- **`docs/dev/operating-manual.md`**: add a "Plan-limit enforcement"
  section documenting:
  - The central entitlements service is the only place plan-related
    logic lives.
  - All consumers go through the service; ad-hoc `plan === 'pro'`
    checks are forbidden.
  - Server-side enforcement runs inside the same transaction as
    the create, after a workspace-scoped advisory lock.
  - Existing non-billing event operation endpoints MUST NEVER
    consult plan limits.
  - The lint/PR-review rule that catches violations.

## Non-scope

- Any code changes (this task is docs-only).
- Changes to specs 0001 / 0009 / 0011 (no interaction).
- Translation files.

## Implementation Notes

- The amendments are small; the goal is discoverability rather
  than completeness. Each amended section gets a short
  "Cross-reference: [0022](../specs/0022-plan-limits-and-enforcement.md)"
  line.
- The operating-manual section is the most substantive addition;
  it gives future contributors a single place to read about how
  enforcement works without having to read the whole spec.

## Likely Files / Modules

- `docs/domains/workspaces.md`
- `docs/domains/events.md`
- `docs/domains/attendees.md`
- `docs/dev/operating-manual.md`

## Acceptance Criteria

- workspaces.md cross-references 0022.
- events.md notes event creation is plan-gated.
- attendees.md notes the soft-block + publish-block.
- operating-manual.md has a Plan-limit enforcement section
  documenting the entitlements service usage pattern.
- No code changes in this PR.

## Test Expectations

- N/A.

## Permission / Security Notes

- N/A.

## Activity Logging Notes

- N/A.

## Handoff Notes

- Task 02 implements the helpers documented here.
