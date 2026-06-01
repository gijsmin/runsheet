# 09. Remove member flow

## Goal

Wire the Remove member control inside the member detail drawer footer.
Cover the destructive confirm dialog, the last-owner / Owner-target / self
guardrails, and the cascade behavior the spec mandates server-side.

## Context

[0006-workspace-members-and-invitations.md §Confirmations and destructive dialogs](../../specs/0006-workspace-members-and-invitations.md)
specifies the Remove member confirm dialog copy and the disabled states.
[§Validation Rules](../../specs/0006-workspace-members-and-invitations.md#validation-rules)
defines the backend's idempotent behavior and the cascade-remove of the
member's event memberships in the same transaction.

## Dependencies

- 06 member-detail-drawer-details-tab (drawer footer slot exists).
- 03 dashboard-graphql-documents-and-hooks
  (`useRemoveWorkspaceMember`).
- 0001 core foundation: `removeWorkspaceMember`.

## Scope

- Mount the destructive outline "Remove member" button in the drawer
  footer for active member rows. Hide entirely for pending invitations.
- Disabled states (helper copy associated via `aria-describedby`):
  - Viewer lacks `workspace.members.remove` → control hidden entirely.
  - Viewer is the same user as the target → control disabled (the spec
    blocks self-removal at both layers).
  - Target is the last active Owner → control disabled with the helper
    "At least one owner is required. Transfer ownership before removing
    this member." (paraphrased from the canonical sentence).
  - Owner-target protection would block the call (the target's role is
    Owner-system and the caller is not Owner) → control disabled.
- Click flow:
  - Open a destructive confirm dialog. The dialog copy must match the
    spec verbatim via i18n keys:
    - Title key `members.detail.remove.confirmDialog.title` →
      "Remove {name}?" (interpolated with the target member's name).
    - Body key `members.detail.remove.confirmDialog.body` →
      "Workspace and event-specific access will be revoked. Historical
      activity remains visible."
    - Confirm button key `members.detail.remove.confirmDialog.confirm` →
      "Remove member" (destructive).
    - Cancel button key `common.cancel` → "Cancel". Cancel reverts.
  - Tests assert the rendered copy by i18n key, not by hardcoded
    English string.
  - On confirm, fire `removeWorkspaceMember(memberId)`. On success,
    navigate back to `/:workspaceSlug/members` (the parent layout
    route — this unmounts the drawer child route), refetch the members
    list, and surface a localized success toast
    `members.detail.remove.success`.
  - On failure, render a destructive toast.
- Error mapping:
  - `last_owner_protected` → destructive toast with canonical sentence
    wording.
  - `owner_target_protected` → destructive toast with canonical sentence
    wording.
  - `self_target` (blocked by backend per spec) → destructive toast — this
    should not be reachable from the UI because the button is disabled, but
    map it for defense-in-depth.
  - `permission_denied` → destructive toast.
  - Unknown → destructive toast.

## Non-scope

- Adding any new mutation. The backend mutation already exists in 0001 and
  cascades event memberships in the same transaction.
- Restoring removed members. The spec is explicit: removed is final in MVP;
  a removed user can be re-invited via the invite flow (Task 05).
- Drawer chrome, role select, event access card, or activity tab — owned by
  Tasks 06–08.

## Implementation Notes

- Use the destructive confirm dialog primitive from `@runsheet/ui`. Focus
  trap and Escape-to-close are required.
- The kebab menu opened in Task 06 should hide the "Remove member" entry
  when the same disabled-state rules apply, so the destructive flow is
  unreachable from either entry point when blocked.
- Helper copy for the last-Owner state uses the canonical sentence from the
  spec; UI may paraphrase but the assertion text in tests should match the
  canonical sentence string used.
- The dashboard does not handle the cascade-remove itself; the backend
  cascade-removes the member's event memberships in the same transaction.
  After the success toast, refetching the drawer (if still mounted) shows
  the row gone — close the drawer first to avoid an empty drawer render.
- The backend's idempotent behavior on already-removed targets is handled
  by surfacing success and removing the row from the list; no second
  activity row is written by the backend in that case.

## Likely Files / Modules

- `apps/dashboard/src/modules/workspaces/members/components/remove-member-button.tsx`
  (new)
- `apps/dashboard/src/modules/workspaces/members/components/remove-member-confirm-dialog.tsx`
  (new)
- `apps/dashboard/src/modules/workspaces/members/components/member-detail-drawer.tsx`
  (mount the footer)

## Acceptance Criteria

- The Remove member button is hidden without `workspace.members.remove`.
- The button is disabled on the caller's own row, on the last active
  Owner, and when Owner-target protection would block the call.
- Click opens the destructive confirm dialog with title "Remove {name}?",
  body "Workspace and event-specific access will be revoked. Historical
  activity remains visible.", and confirm button "Remove member"
  (rendered via the documented i18n keys).
- Confirm fires `removeWorkspaceMember(memberId)`. On success the drawer
  closes, the list refetches, and a success toast appears.
- Idempotent-target behavior: when the backend returns the
  already-removed shape (per spec — the target was already removed
  between drawer render and Confirm), the surface treats the response
  as success: drawer closes, the list refetches, and the row is gone.
  No additional activity row is written server-side in this case.
- The backend's cascade-removal of event memberships is reflected by the
  refetched list and drawer (drawer is closed, list no longer shows the
  row).
- Error codes map per the documented mapping with destructive toasts.

## Test Expectations

Per [operating-manual.md §13](../../dev/operating-manual.md) and
[`apps/dashboard/CLAUDE.md`](../../../apps/dashboard/CLAUDE.md), dashboard
tests are Vitest `*.test.ts` only: pure-logic helpers, hooks, decision
helpers, and error mapping co-located beside the helper. Do not add
`*.test.tsx`, React Testing Library, jsdom, route integration tests, or
MSW. Destructive-safety, security-gating, and partial-failure recovery
verification happens in the preview workflow.

- Backend test coverage exists in 0001; this task does not add backend
  tests.
- **Vitest unit (logic only — covered by Task 12)**:
  - Remove-button enable helper: given `{ viewerIsTarget,
    viewerHasRemovePermission, targetIsLastOwner, ownerTargetBlocked }`,
    returns the documented enabled / disabled / hidden state and the
    associated helper-copy key.
  - Remove-error mapper: `last_owner_protected` → destructive toast
    key referencing the canonical sentence;
    `owner_target_protected` → destructive toast key; `self_target`
    (defense in depth) → destructive toast key; `permission_denied`
    → destructive toast key; unknown → generic destructive toast.
- **Manual preview check (destructive safety — covered by Task 12)**:
  the destructive confirm dialog opens with the documented i18n keys,
  Confirm fires `removeWorkspaceMember(memberId)` (verify in the
  network panel), Cancel fires nothing, and Escape behaves as Cancel.
- **Manual verification (preview workflow)**:
  - Control is hidden without `workspace.members.remove`.
  - On success the drawer closes and the list refetches.
  - Idempotent target: the surface treats an already-removed response
    as success.
  - `last_owner_protected` toast renders the canonical sentence
    "A workspace must always have at least one active Owner." verbatim.
  - `owner_target_protected` toast renders the documented copy from
    the `members.errors.ownerTargetProtected` key.

## Permission / Security Notes

- Backend authorization is mandatory: `removeWorkspaceMember` enforces
  `workspace.members.remove`, last-owner protection, Owner-target
  protection, and rejects self target regardless of UI state. The UI
  mirrors but is not authoritative.
- Workspace isolation is enforced server-side. The slug is a routing
  convenience.
- Permission checks fail closed.
- Last-owner protection: a workspace must always have at least one
  active Owner. UI copy may paraphrase; backend rejection uses the
  canonical sentence.
- Owner-target protection: the caller must be Owner to remove an
  Owner-system-role member.
- Self-lockout prevention: self-target is blocked at both layers.
- Activity metadata denylist applies.

## Activity Logging Notes

- `workspace.member_removed` — target `workspace_member`, metadata `{}`.
- The cascade-remove of event memberships in the same transaction may
  emit `event.membership_revoked` entries per the existing implementation;
  follow whatever the 0001 implementation does today. The spec does not
  require additional per-event-membership activity entries from this
  task.
- The dashboard does not write activity directly.

## Handoff Notes

- Task 10 finalizes locale strings for the destructive copy.
- Task 12 covers the assertion set above.
