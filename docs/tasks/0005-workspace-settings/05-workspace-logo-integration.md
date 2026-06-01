# 05. Workspace logo integration

## Goal

Wire the workspace logo preview slot inside the Identity section with two
implementation modes:

- **Dependency-not-ready mode**: when the 0004 workspace-logo backend and
  dashboard upload flow is not implemented yet, render the spec-defined
  placeholder copy: "Logo uploads coming soon".
- **Integration mode**: once 0004's `Workspace.logo` field and workspace-logo
  upload/link/unlink flow exist, consume that existing flow so an authorized
  viewer can attach, replace, or remove the workspace logo.

The dashboard never introduces new file mutations, file kinds, or activity
types in 0005.

## Context

[0005-workspace-settings.md §Goals](../../specs/0005-workspace-settings.md)
and §File Handling defer all logo upload mechanics — presigned PUT,
validation, deletion semantics, and the `workspaces.logo_file_id` linking
foreign key — to [0004-files-and-media.md](../../specs/0004-files-and-media.md).
The spec wires the dashboard UI to consume that flow with `kind:
workspace_logo`. The `Workspace.logo: File` SDL field is added by 0004 and
read here via the Task 02 fragment only after the dependency exists.

## Dependencies

- 02 workspace-settings GraphQL documents and hooks (workspace fragment
  reads `logo { id, url }`).
- 03 workspace-identity-form-ui (the Identity section renders the preview
  slot).
- 0004 files and media: presigned upload flow (`createFileUpload`,
  `completeFileUpload`), the link mutation that sets
  `workspaces.logo_file_id`, and the unlink mutation that clears it. If 0004
  has not shipped at implementation time, the Identity section renders the
  "Logo uploads coming soon" placeholder copy from the spec and this task
  ships only dependency-not-ready placeholder mode. Once 0004 exists, this
  task can be completed in integration mode without changing the 0005
  contract.

## Scope

- In dependency-not-ready mode, render the placeholder copy only; no upload
  control, file hook, mutation wrapper, or activity expectation is added.
- In integration mode, render the workspace logo preview using
  `Workspace.logo.url` when available, with the standard avatar/initials
  fallback used elsewhere in the dashboard.
- Add the upload trigger inside the Identity section's logo row:
  - Attach: opens the 0004 upload flow with `kind: workspace_logo`. On
    success, the backend's link mutation sets `workspaces.logo_file_id`. The
    dashboard refetches the workspace settings query to render the new logo.
  - Replace: identical to attach; replacement is structurally an unlink +
    link sequence and is owned by 0004's mutation. The dashboard surfaces
    one button labeled "Replace" when a logo is already attached.
  - Remove: calls the existing 0004 unlink mutation, which clears
    `workspaces.logo_file_id` (without deleting the file row, per
    [0004-files-and-media.md](../../specs/0004-files-and-media.md)). The
    dashboard refetches the workspace settings query.
- Logo controls render only when the viewer holds `workspace.update`. Without
  the permission, the preview renders read-only with no action affordance.
- Logo actions are immediate and do not depend on the Identity fields'
  autosave behavior — the file mutations fire on user confirmation, per
  [0005-workspace-settings.md §Forms and Autosave Behavior](../../specs/0005-workspace-settings.md).
- Error mapping: rely on the existing 0004 upload UX error states
  (file-too-large, MIME not allowed, presigned PUT failure). This task should
  not invent new error messages.

## Non-scope

- Implementing or modifying the upload flow, presigned PUT, file kinds,
  validation rules, or the link/unlink mutations — all owned by 0004.
- Activity log entries for file lifecycle (`file.uploaded`, `file.linked`,
  `file.replaced`, `file.unlinked`, `file.deleted`) — owned by 0004.
- Workspace name, slug, slug confirmation, Time & region, Danger zone — owned
  by other tasks in 0005.
- Hardening or polishing 0004's existing surface beyond consuming it.

## Implementation Notes

- Read `Workspace.logo` (an optional `File`) via the Task 02 fragment only in
  integration mode after 0004 exposes the field. Do not add a dashboard
  GraphQL selection for a field that does not exist yet.
- Use the existing avatar primitive from 0002 or `@runsheet/ui`; do not
  reinvent a workspace avatar.
- The logo row renders below the section heading and above the name input,
  matching the design's vertical order.
- Match the logo row spacing, avatar scale, helper copy placement, and action
  hierarchy to
  [docs/designs/workspace/settings.png](../../designs/workspace/settings.png)
  for the in-scope logo states.
- Replacement is one button labeled "Replace" (instead of an explicit
  "Replace logo…" string per [`design-system.md`](../../designs/design-system.md));
  text comes from the `workspaceSettings.identity.logo.*` i18n keys
  introduced in Task 07.
- Remove must use a neutral confirm dialog ("Remove workspace logo?") so the
  user can recover from an accidental click; this is not a destructive
  action at the data layer (the file row is not deleted) but the workspace
  identity changes visibly.
- After every successful logo mutation, refresh the workspace query and the
  workspace switcher entry the same way Task 04 does.

## Likely Files / Modules

- `apps/dashboard/src/modules/workspaces/settings/components/identity-section.tsx`
  (extend to render the logo row)
- `apps/dashboard/src/modules/workspaces/settings/components/workspace-logo-control.tsx`
  (new)
- `apps/dashboard/src/modules/workspaces/settings/components/remove-logo-confirm-dialog.tsx`
  (new)
- 0004 hooks and dialogs consumed from `apps/dashboard/src/modules/files/` or
  wherever 0004 lands them (do not duplicate them under `modules/workspaces`).

## Acceptance Criteria

- Dependency-not-ready mode renders the "Logo uploads coming soon"
  placeholder and does not call any 0004 hook or mutation.
- Once 0004 is implemented, viewers with `workspace.update` can attach a
  logo, replace an existing logo, and remove a logo; each action persists
  through the 0004 flow.
- Viewers without `workspace.update` see the logo preview but no action
  affordance.
- The workspace settings query refreshes after each successful mutation so
  the new logo (or absence) is rendered without manual refresh.
- The workspace switcher and any other places in the shell that display the
  logo also reflect the change after the refresh.
- The dashboard does not introduce a new mutation, file kind, or activity
  type.
- Dashboard behavior supports both modes without changing the 0005 contract.

## Test Expectations

Per [operating-manual.md §13](../../dev/operating-manual.md) and
[`apps/dashboard/CLAUDE.md`](../../../apps/dashboard/CLAUDE.md), dashboard
tests are Vitest `*.test.ts` only: pure-logic helpers, hooks, decision
helpers, and error mapping co-located beside the helper. Do not add
`*.test.tsx`, React Testing Library, jsdom, route integration tests, or
MSW. Logo attach/replace/remove flow is verified manually via the
preview workflow in both placeholder mode (0004 absent) and integration
mode (once 0004 lands).

- **Vitest unit (logic only)**: any helper extracted for the logo
  control state (e.g. a `getLogoAction({ logoFileId, has0004 })`
  predicate that returns one of `attach` / `replace` / `remove` /
  `placeholder-coming-soon`) can be unit-tested directly in Task 08's
  suite. The logo itself is 0004-owned and not retested here.
- **Manual verification (preview workflow)**: in dependency-not-ready mode,
  the "Logo uploads coming soon" placeholder renders and no 0004 hook is
  invoked. In integration mode, attach renders the new logo; Replace swaps
  the logo; Remove fires the neutral confirm dialog and clears the preview;
  the workspace switcher shell entry updates after each successful mutation;
  without `workspace.update` no action affordance appears. Compare the logo
  row against the design reference during preview verification.
- This task adds no new backend tests.

## Permission / Security Notes

- Backend authorization is mandatory: 0004's link/unlink mutations
  re-evaluate `workspace.update` regardless of UI state.
- Workspace isolation is enforced server-side: 0004 verifies the linked file
  matches `kind = 'workspace_logo'`, `workspace_id`, `status = 'uploaded'`,
  and is not deleted before linking (per
  [0004-files-and-media.md](../../specs/0004-files-and-media.md)).
- Frontend permission gating is convenience only.
- The dashboard never stores or logs file URLs, MIME types, storage keys, or
  presigned URLs ([CONVENTIONS.md §File Conventions](../../ai/CONVENTIONS.md)).
- File rows are not deleted on remove; only the `workspaces.logo_file_id`
  pointer is cleared.

## Activity Logging Notes

- File lifecycle activity (`file.uploaded`, `file.linked`, `file.replaced`,
  `file.unlinked`) is owned by 0004 and emitted server-side by the file
  mutations if that flow is implemented.
- The dashboard does not write activity directly.
- Do not add a new logo-specific activity contract in 0005. If 0004 owns
  generic file activity for workspace-logo link/unlink, this task consumes
  that behavior as-is and does not require a separate `workspace.updated`
  logo row.
- Activity metadata must never include raw URLs, storage keys, MIME types, or
  any other file content.

## Handoff Notes

- Task 07 ensures locale strings for the logo controls and the remove
  confirm dialog land under `workspaceSettings.identity.logo.*`.
- Task 08 covers any extracted logo-action helper as a Vitest unit test. The dependency-not-ready placeholder branch and, once 0004 exists, the attach / replace / remove integration workflow are verified manually per [operating-manual.md §13](../../dev/operating-manual.md).
