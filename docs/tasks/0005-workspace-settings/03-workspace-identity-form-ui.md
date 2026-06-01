# 03. Workspace identity form UI

## Goal

Render the Identity section of the workspace settings page: the workspace name
input, the slug input with the `app.runsheet.events/` prefix segment, a logo preview
slot, field-level autosave, and local saving/error states. There is no Save
button, Discard button, or sticky pending-changes footer. Autosave fires
`updateWorkspace` through the hook from Task 02; logo flow and slug
confirmation are split into Tasks 05 and 04.

## Context

[0005-workspace-settings.md §Page Structure](../../specs/0005-workspace-settings.md)
specifies the Identity section as an autosaving settings form. Validation
rules (name 1–80 trimmed, slug regex and 1–60 chars) reuse
[0001-core-foundation.md §Validation Rules](../../specs/0001-core-foundation.md)
through `@runsheet/validation`. Backend authorization is mandatory for the
autosave path; the frontend gates the form to read-only when the viewer lacks
`workspace.update`.

## Dependencies

- 01 settings-layout (index child route exists).
- 02 workspace-settings GraphQL documents and hooks
  (`useWorkspaceSettings`, `useUpdateWorkspace`).
- 0001 core foundation: `Mutation.updateWorkspace` (existing) and the shared
  validation schemas in `@runsheet/validation`.

## Scope

- Render the Identity section with:
  - Logo preview slot (Task 05 wires the upload trigger).
  - Workspace name input (label, helper).
  - Workspace URL input rendering `app.runsheet.events/` as a non-editable
    presentational prefix followed by the editable slug input.
- Track dirty-state client-side: a field with the same trimmed value as the
  saved record is reported clean.
- Autosave the workspace name on blur or Enter when the trimmed value differs
  from the saved record and passes client validation. Call
  `useUpdateWorkspace` with only `{ name }`.
- For slug edits, Task 04 intercepts blur/Enter with the confirmation dialog
  when the trimmed slug differs from the saved record. Task 03 should expose
  the single-field autosave path Task 04 can call after confirmation.
- After a successful autosave, refresh the workspace query and refresh the
  shell's workspace switcher entry by following the conventional refetch
  pattern already used elsewhere in the dashboard.
- Show a local saving state while a field autosave is in flight. Prevent a
  second autosave for the same field until the in-flight mutation settles.
- Escape while focused in an editable Identity field restores that field to
  the saved value when it has an unsaved draft.
- Render the entire form read-only for viewers without `workspace.update`:
  inputs disabled/read-only and autosave disabled.
- Map known error codes to messages: `workspace_slug_taken`,
  `workspace_slug_invalid`, `workspace_slug_reserved` render as field-level
  messages on the slug input; unknown errors raise a localized generic
  destructive toast.

## Non-scope

- Slug change confirmation dialog and post-autosave route replace — Task 04.
- Logo attach, replace, and unlink — Task 05.
- Time & region and Danger zone — Task 06.
- New permission keys or backend changes.
- Locale strings (Task 07 introduces the `workspaceSettings.*` namespace; use
  placeholder English copy with `t()` calls keyed under
  `workspaceSettings.identity.*` so Task 07 only has to populate the catalog).

## Implementation Notes

- Use `@runsheet/ui` form primitives and `@runsheet/validation` zod schemas.
  Reuse the workspace name / slug schemas from 0001 — do not re-author them in
  the dashboard.
- The `app.runsheet.events/` prefix is purely presentational. Mark the prefix node
  `aria-hidden="true"`; pair the input with an accessible label
  ("Workspace URL") and a screen-reader-only suffix announcing the host.
- Submission must call the mutation with only changed fields; do not send the
  current name when only the slug changed (and vice versa). This keeps the
  activity log `{ field: { from, to } }` shape correct.
- Autosave with no field changes is a no-op: no mutation is queued when the
  trimmed draft value equals the saved record. The server also no-ops without
  writing activity (per the spec's Validation Rules).
- Keyboard: Enter commits the focused editable field when dirty and valid.
  Escape restores the focused editable field to its saved value when dirty.
- The slug input keeps the current value while the user types; the slug
  confirmation dialog from Task 04 intercepts the autosave action when the
  current saved slug differs from the input.
- Match the Identity section layout, density, spacing, input treatment, and
  logo row placement to
  [docs/designs/workspace/settings.png](../../designs/workspace/settings.png)
  for every in-scope element.

## Likely Files / Modules

- `apps/dashboard/src/modules/workspaces/settings/components/identity-section.tsx`
  (new)
- `apps/dashboard/src/modules/workspaces/settings/lib/identity-autosave.ts`
  (new helper, if useful)
- `apps/dashboard/src/routes/_app/$workspaceSlug/settings/index.tsx` (wire
  the section in)
- `packages/validation/src/...` — only if a missing field-level message helper
  is needed; do not duplicate existing workspace schemas.

## Acceptance Criteria

- Identity section renders with workspace name, slug (with `app.runsheet.events/`
  prefix), and a logo placeholder slot.
- A field with the same trimmed value as the saved record is reported clean;
  no autosave mutation is queued.
- No Save button, Discard button, or sticky save footer renders in any state.
- Blurring or pressing Enter in a changed, valid name field fires
  `updateWorkspace` with only `{ name }`; on success the workspace query
  refreshes and the dirty state clears.
- Slug autosave is exposed as a single-field `{ slug }` path for Task 04 to
  call after confirmation.
- Without `workspace.update` the inputs render read-only and autosave is
  disabled.
- Slug field-level errors render for `workspace_slug_taken`,
  `workspace_slug_invalid`, and `workspace_slug_reserved`.
- Unknown errors raise a localized generic destructive toast.
- No locale strings are hardcoded outside the `workspaceSettings.identity.*`
  namespace keys (Task 07 populates the catalog).
- In-scope Identity section visuals match the workspace settings design
  reference unless a spec-defined difference is cited in the handoff.

## Test Expectations

Per [operating-manual.md §13](../../dev/operating-manual.md) and
[`apps/dashboard/CLAUDE.md`](../../../apps/dashboard/CLAUDE.md), dashboard
tests are Vitest `*.test.ts` only: pure-logic helpers, hooks, decision
helpers, and error mapping co-located beside the helper. Do not add
`*.test.tsx`, React Testing Library, jsdom, route integration tests, or
MSW. Destructive-safety and security-gating are verified manually via the
preview workflow.

- **Vitest unit (logic only — covered by Task 08)**: extract the autosave
  decision/payload helper into `lib/workspace-settings-autosave.ts` and
  test it directly.
- **Manual preview check (security gating — covered by Task 08)**:
  without `workspace.update`, the name and slug inputs render read-only
  and blur/Enter does not submit `updateWorkspace` from this state.
  Verified in the preview workflow, not via an automated component test.
- **Manual verification (preview workflow)**: form renders with
  editable inputs for viewers with `workspace.update`; no Save button or
  sticky footer is visible; blur/Enter autosaves valid changed fields with
  only the changed field in the payload; local saving/error states render;
  Escape restores an unsaved draft; the workspace query refreshes after
  success; the section visually matches the design reference.
- Run `pnpm --filter @runsheet/dashboard typecheck`.

## Permission / Security Notes

- Backend authorization is mandatory: the backend re-evaluates
  `workspace.update` on every `updateWorkspace` call regardless of UI state.
- Frontend permission gating is convenience only. The viewer's
  `Workspace.permissions` field drives the read-only branch.
- Workspace isolation is enforced server-side: never send a workspace id from
  the client without going through the existing hook.
- Validation runs client-side via `@runsheet/validation` for UX but the
  backend remains authoritative. Validation must mirror, not extend, 0001's
  rules.
- Never log mutation variables, slugs, names, or workspace identifiers
  ([`operating-manual.md` §11](../../dev/operating-manual.md)).

## Activity Logging Notes

- `updateWorkspace` writes `workspace.updated` with `{ field: { from, to } }`
  metadata at the activity top level (per
  [activity.md §Workspace Activity](../../domains/activity.md) and
  [0001-core-foundation.md §Activity Log](../../specs/0001-core-foundation.md)).
- Activity metadata must not contain raw tokens, hashes, storage keys,
  passwords, secrets, raw file URLs, MIME types, or storage paths
  ([CONVENTIONS.md §Activity Conventions](../../ai/CONVENTIONS.md)).
- The dashboard does not write activity directly; sending only the changed
  fields keeps the metadata accurate.

## Handoff Notes

- Task 04 extends the slug autosave flow with the slug change confirmation
  dialog and the post-autosave route replace.
- Task 05 wires the logo preview slot to the 0004 upload flow.
- Task 07 finalizes the locale strings; placeholder copy is acceptable
  until then.
