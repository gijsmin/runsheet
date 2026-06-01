# 07. Backend deactivation notification email

## Goal

Register the `system.workspace_deactivated.*` template in the 0010
transactional-email registry and finalize the best-effort enqueue
behavior from task 04 per
[0015 §Decisions Applied (D6)](../../specs/0015-workspace-deactivation-and-deletion.md)
and
[0010-transactional-email-infrastructure.md](../../specs/0010-transactional-email-infrastructure.md).

## Dependencies

- Task 04 (deactivate mutation — emits the enqueue calls).
- 0010 transactional-email infrastructure.

## Scope

- Register `system.workspace_deactivated.subject` and
  `system.workspace_deactivated.body` (or whatever filename
  shape the existing template registry uses) following the
  pattern used by `system.welcome.*` and similar templates in
  `apps/api/src/modules/email/templates/`.
- Template fields:
  - Subject: short English source, mentioning the workspace name.
    Use the locked "Deactivate" verb family — e.g.
    `"{workspaceName} has been deactivated"`. Translation review
    queued by task 13.
  - Body: a few sentences in plain prose explaining that the
    workspace is closed and the user no longer has access; the
    user does not need to take action; the Owner can restore the
    workspace at any time. Do **not** promise hard deletion. Do
    **not** mention a grace period or a date.
  - Variables: `workspaceName`, `actorName` (the deactivating
    Owner's display name; fall back to "An Owner" if not
    available), `recipientName` (recipient's display name; fall
    back to a neutral greeting).
- Criticality: `best-effort` (mirroring `createWorkspace`'s welcome
  email per the 0010 registry pattern). Outbox enqueue failure
  must not roll the deactivation transaction back.
- `containsTokenUrl`: `false`. The email carries no token or
  signed link. It is informational only.
- `bodyRetentionMs`: use the default for non-token templates per
  the registry convention.
- Wiring: ensure task 04's resolver enqueues this exact template
  key for every active workspace member except the deactivating
  Owner.

## Non-scope

- Restore email (none in 0015a).
- Token-bearing portal/briefing/external-surface responses (not
  email-driven).
- i18n key updates for in-app copy (task 13).

## Implementation Notes

- Email body must not include the workspace's URL/slug as a
  clickable link to the deactivated workspace; the workspace is
  not reachable. A link to the user's general dashboard
  (`/workspaces`) is acceptable.
- Do not include the `reason` field from the deactivation input in
  the email body. The reason is internal-audit metadata only.
- Do not include the email of the deactivating Owner; refer to the
  actor by display name only.
- Best-effort means: if the outbox enqueue raises, the resolver
  logs and continues. Existing
  `apps/api/src/modules/email/...` patterns for `safeErrorName` /
  `logError` apply.

## Likely Files / Modules

- `apps/api/src/modules/email/templates/system/workspace-deactivated.ts`
  (new) — or the equivalent registry location used by sibling
  `system.*` templates.
- `apps/api/src/modules/email/templates/index.ts` — register the
  template.
- `apps/api/src/modules/workspaces/mutations/deactivate-workspace.ts`
  (from task 04) — confirm it references the registered key.

## Acceptance Criteria

- Template is registered and resolves via the existing template
  registry.
- Subject and body source strings use the locked "Deactivate"
  verb; no "Delete" / "Schedule deletion" / grace-period language.
- Criticality is `best-effort`.
- Outbox enqueue from task 04 references the registered template
  key.
- Enqueue failure does not roll the deactivation back.

## Test Expectations

- Backend tests covered in task 08:
  - Email row(s) are present in the outbox after a successful
    deactivation, one per active member except the deactivating
    Owner.
  - Outbox enqueue failure (simulated via a transient repo error)
    does not roll back the deactivation.

## Permission / Security Notes

- No tokens, secrets, or sensitive metadata in the email body.

## Activity Logging Notes

- No mailer-side activity rows (per 0010, the mailer does not
  write activity).

## Handoff Notes

- Task 13 updates the in-app i18n copy in lockstep with this
  template's wording.
