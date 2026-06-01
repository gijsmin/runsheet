# 04. Slug change confirmation and route replace

## Goal

Intercept slug autosave in the Identity form with a confirmation dialog
warning the user that links pointing at `app.runsheet.events/{oldSlug}/…` will stop
working, and replace the route from `/:oldSlug/settings` to
`/:newSlug/settings` once `updateWorkspace` returns successfully with a new
slug. Invitation links are unaffected because they are token-bound, not
slug-bound.

## Context

[0005-workspace-settings.md §Slug Change Confirmation](../../specs/0005-workspace-settings.md)
specifies a neutral confirmation dialog ("Change workspace URL?") with the
exact body copy "Links pointing at `app.runsheet.events/{oldSlug}/…` will stop
working. Invitation links sent before this change are not affected." The
dialog must use the neutral (non-destructive) dialog primitive from
`@runsheet/ui`; Escape behaves as Cancel; Cancel restores the prior slug
value. The post-autosave route replace updates the URL without unmounting the
workspace boundary.

## Dependencies

- 03 workspace-identity-form-ui (the field-level autosave path exists).
- 02 workspace-settings GraphQL documents and hooks (mutation hook).

## Scope

- When the user blurs the slug input or presses Enter while the slug input
  differs from the saved slug and passes client validation, open the slug
  confirmation dialog before firing `updateWorkspace`.
- Dialog uses the neutral dialog primitive: title `Change workspace URL?`,
  body copy as quoted above, primary button `Change URL`, secondary `Cancel`.
- Cancel and Escape: close the dialog and restore the slug input to the
  previous saved slug.
- Confirm: fire `updateWorkspace` with the changed `slug` only.
- On success with a new slug, replace the current route from
  `/:oldSlug/settings` to `/:newSlug/settings` using TanStack Router's
  navigate-replace semantics so the workspace boundary refetches against the
  new slug without re-mounting the unrelated chrome.
- After the route replace, refresh the workspace shell's last-workspace
  storage and the workspace switcher entry so the new slug is the active
  default the next time the user signs in (write through the existing helper
  introduced by 0002; do not invent a new helper).

## Non-scope

- Changing slug uniqueness, validation, or the underlying mutation. The
  backend remains authoritative; the dashboard only wraps the autosave call.
- Invitation token handling. Invitation links are token-bound and unaffected
  by slug changes; this task only documents the behavior in the dialog copy.
- Renaming the workspace, logo flow, Time & region, Danger zone — owned by
  other tasks in 0005.

## Implementation Notes

- Trigger the dialog from the slug field's autosave commit path in
  `identity-section.tsx`. Open it only when the trimmed slug differs from the
  saved slug and passes client validation; otherwise do not call
  `updateWorkspace`.
- The dialog must trap focus and Escape-to-close per
  [0005-workspace-settings.md §Keyboard and Focus](../../specs/0005-workspace-settings.md).
- The route replace must use TanStack Router's `replace: true` semantics so
  the back button does not return to the dead `/:oldSlug/settings` URL.
- Surface a success toast keyed under `workspaceSettings.identity.slug.changed`
  (placeholder English copy until Task 07 populates the catalog).
- If the mutation fails (e.g. `workspace_slug_taken`), keep the dialog closed
  if it had already closed and surface the field-level error from Task 03's
  mapper. Do not re-open the dialog automatically.
- The dialog text must reference invitation links as **not** affected; the
  underlying behavior is owned by
  [0001-core-foundation.md §Token/Code Handling for Invitations](../../specs/0001-core-foundation.md)
  (invitations are bound to `workspace_invitations.token_hash`, not the
  workspace slug).

## Likely Files / Modules

- `apps/dashboard/src/modules/workspaces/settings/components/slug-change-confirm-dialog.tsx`
  (new)
- `apps/dashboard/src/modules/workspaces/settings/components/identity-section.tsx`
  (extend slug autosave commit path)
- `apps/dashboard/src/lib/last-workspace-slug.ts` (existing 0002 helper —
  call it on successful slug change)

## Acceptance Criteria

- Blurring or pressing Enter with no slug change does not open the dialog.
- Blurring or pressing Enter with a valid slug change opens the dialog before
  any mutation fires.
- Cancel and Escape close the dialog and restore the slug input to the
  previously saved slug.
- Confirm fires `updateWorkspace` with the changed slug only.
- On success with a new slug, the route replaces to
  `/:newSlug/settings` without unmounting the workspace boundary.
- The last-workspace-slug storage and the shell's workspace switcher entry
  reflect the new slug after the replace.
- Field-level slug errors from the backend (taken / invalid / reserved) still
  render on the slug input — they do not trigger the dialog flow.
- The dialog body copy quotes the spec exactly: invitation links are
  described as not affected.
- Post-Confirm mutation failure recovery: if the dialog closes after Confirm
  and `updateWorkspace` returns `workspace_slug_taken` /
  `workspace_slug_invalid` / `workspace_slug_reserved`, the slug input
  retains the attempted value, the field-level error from Task 03's mapper
  renders on the slug input, and the dialog does **not** re-open
  automatically. The Identity form keeps the attempted slug as an unsaved
  draft so the user can retry with a different slug. Unknown errors raise the
  generic destructive toast and similarly leave the draft in place.

## Test Expectations

Per [operating-manual.md §13](../../dev/operating-manual.md) and
[`apps/dashboard/CLAUDE.md`](../../../apps/dashboard/CLAUDE.md), dashboard
tests are Vitest `*.test.ts` only: pure-logic helpers, hooks, decision
helpers, and error mapping co-located beside the helper. Do not add
`*.test.tsx`, React Testing Library, jsdom, route integration tests, or
MSW. Slug confirmation open/cancel/confirm flow and route replace are
verified manually via the preview workflow.

- **Vitest unit (logic only)**: if a "should-open-confirm-dialog"
  predicate is extracted (given saved slug and draft slug, returns
  whether the confirmation dialog should appear), unit-test it directly
  in Task 08's suite. The error-mapper extracted in Task 02 already
  covers `workspace_slug_taken` / `workspace_slug_invalid` /
  `workspace_slug_reserved` mapping.
- **Manual verification (preview workflow)**: dialog opens only when a
  changed, valid slug is committed by blur or Enter; Cancel restores the slug
  input; Escape behaves as Cancel; Confirm fires `updateWorkspace`; on success
  the route replaces from `/:oldSlug/settings` to `/:newSlug/settings`; on
  `workspace_slug_taken` after Confirm, the dialog stays closed and the
  field-level error renders. Invitation links remain valid (no affected URLs
  change). The dialog and surrounding Identity section remain visually aligned
  to the design reference.
- Run `pnpm --filter @runsheet/dashboard typecheck`.

## Permission / Security Notes

- Backend authorization is mandatory: `updateWorkspace` re-checks
  `workspace.update` regardless of UI state.
- Frontend permission gating is convenience only. The slug dialog is only
  reachable from the Identity form, which is hidden in read-only mode for
  viewers without `workspace.update`.
- Workspace isolation is enforced server-side. The slug is a routing
  convenience and never trusted for authorization on either side.
- The dialog must not display the raw token-hash semantics of invitations —
  copy is plain product language only.

## Activity Logging Notes

- Slug change writes the canonical `workspace.updated` activity row with
  `{ slug: { from, to } }` metadata at the activity top level. This is
  emitted by the existing `updateWorkspace` resolver from 0001 and not
  re-emitted by the dashboard.
- Activity metadata must not include raw URLs, storage keys, or other
  secrets ([CONVENTIONS.md §Activity Conventions](../../ai/CONVENTIONS.md)).

## Handoff Notes

- Task 07 finalizes the dialog and toast i18n keys.
- Task 08 covers the Vitest unit-test scope (the "should-open-confirm-dialog" predicate, if extracted, and the error mapper). The slug-confirmation rendering behavior is verified manually per [operating-manual.md §13](../../dev/operating-manual.md).
- No follow-up work is required for invitation links — they are
  token-bound and unaffected.
