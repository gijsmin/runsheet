# 01. Spec finalization

## Status

Resolved. The human reviewer approved the readiness decisions on
`2026-05-23T16:23:59Z`, and the canonical spec status is now `approved`.

## Spec Section

[0026 §Status](../../specs/0026-guestlists-and-custom-fields.md),
§Decisions Applied, §Open Decisions, §Rollout/Migration Notes.

## Goal

Resolved the implementation-affecting decisions in `0026` so the rest of the
task series is plan-stable. No code, schema, migration, generated, or test
implementation changes were made in this task.

## Context

The spec was renumbered from `0027` to `0026` to land before the Create Event
v13 flow (`0028`) that depends on the guestlist data model. The previous plan
identified blockers that must be resolved or explicitly marked for human
approval before implementation starts:

1. Spec status and promotion readiness.
2. Permission naming (`guestlist.custom_fields.*` vs `custom_field.*`).
3. Activity type naming.
4. Seeded role assignments and workspace-role all-event inheritance.
5. Activity permission gating (`event.activity.view` vs `guestlist.activity.view`).
6. Guestlist count behavior before attendee data exists.
7. `briefing_template_id` storage and write behavior.
8. Color validation.
9. Stable option-value generation and option/default semantics.
10. `customFields` feature-gate error code and read/write surface.
11. Plan-limit UI/read-model surface.
12. Replacement of placeholder `canCreateGuestlist` with repo-backed active/non-deleted guestlist counting.

## Dependencies

- None (first task; docs only). All later tasks assume these decisions.

## Scope

- Move resolved decisions in `0026` to `Decisions Applied`.
- If a decision affects the spec body, amend the affected section in place so the spec does not contradict itself.
- Update directly related domain docs only where needed to remove contradictions:
  `docs/domains/activity.md`, `docs/domains/users-roles-and-permissions.md`,
  `docs/domains/guestlists.md`, `docs/domains/custom-fields.md`.
- Update this task file with validation and approval notes against current
  `main`.
- Promote the spec to `approved` only after explicit human review.
- If any decision remains unresolved, leave the implementation task batch clearly non-executable.

## Non-scope

- Any code, schema, migration, or test changes (later tasks).
- Editing other specs (`0024`–`0028`); only forward-references if a one-line pointer fits an existing notes section.
- Adding behavior, fields, permission keys, or activity types beyond the resolved `0026` scope.

## Implementation Notes

- Keep edits surgical; preserve existing heading structure.
- Prefer canonical domain docs where they exist. In this pass, that means
  custom-field activity types use `custom_field.*` and activity visibility uses
  the existing `event.activity.view` permission.
- This task is complete after the approval record is added and lightweight
  validation passes.

## Likely Files / Modules

- `docs/specs/0026-guestlists-and-custom-fields.md`.
- Directly related domain docs listed in Scope, only if required for consistency.
- `docs/tasks/0026-guestlists-and-custom-fields/01-spec-finalization.md`.

## Acceptance Criteria

- The implementation-affecting blockers above are either resolved in `Decisions Applied` or explicitly listed as requiring human approval.
- Affected sections (Permissions, Activity Log, Data Model, Validation Rules, UI Notes, Test Plan) reflect the resolution.
- Related domain docs no longer contradict the spec on permission naming or activity naming.
- Spec status is `approved`.
- No code/schema/test files changed.

## Test Expectations

- `pnpm ai:check` passes, if available.
- Documentation review against this checklist confirms no application code changed.

## Permission / Security Notes

- The role-assignment resolution must explicitly state which seeded role(s)
  receive each `guestlist.*` key and whether workspace roles grant all-event
  access; downstream tasks rely on this naming.

## Activity Logging Notes

- No application activity implementation in this task.
- Activity naming must use exactly one canonical scheme.

## Validated Against Main

- Current branch: `main`
- Local commit SHA: `40a710ef63ac103aac3b9151e783770756bb11e1`
- `origin/main` SHA: `40a710ef63ac103aac3b9151e783770756bb11e1`
- Canonical spec path: `docs/specs/0026-guestlists-and-custom-fields.md`
- Spec status after this task: `approved`
- Validation date/time: `2026-05-23T16:23:59Z`
- Drift since previous `0027` plan: spec has been renumbered to `0026`; `0027`
  is now Items; no guestlist/custom-field application implementation exists on
  `main`; readiness decisions are approved.

## Approval Record

- Reviewer approval: the human reviewer explicitly approved the resolved
  readiness decisions from the Guestlists Spec Finalization Pass.
- Approval date/time: `2026-05-23T16:23:59Z`
- Final status: `approved`
- Resolved decisions summary: canonical `0026` spec path; guestlist-scoped
  custom-field permissions; `guestlist.*` and `custom_field.*` activity names;
  seeded role behavior as documented; activity visibility through
  `event.activity.view`; attendee counts omitted until Attendees; nullable
  output-only `briefing_template_id` with no FK/write input; exact color
  validation; stable option values and default validation;
  `FEATURE_NOT_AVAILABLE` with HTTP 402 for custom-field management gating;
  plan-limit UI from active list plus billing limit with mutation error
  authoritative; repo-backed `canCreateGuestlist` counting.

## Handoff Notes

- Tasks 02–11 reference the resolved decisions by name. Implementation can now
  start with Task 02, or Task 02 + Task 03 as the first backend PR batch.
