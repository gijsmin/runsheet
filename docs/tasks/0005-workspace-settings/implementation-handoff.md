# Implementation Handoff

Date: 2026-05-16

## Scope Completed

- Added the `/:workspaceSlug/settings` layout route
  (`apps/dashboard/src/routes/_app/$workspaceSlug/settings/route.tsx`) and
  the workspace identity index page
  (`apps/dashboard/src/routes/_app/$workspaceSlug/settings/index.tsx`).
- Wired handwritten gql.tada documents for the settings reads and the
  `updateWorkspace` mutation under
  `apps/dashboard/src/graphql/queries/workspace-settings.ts` and
  `apps/dashboard/src/graphql/mutations/update-workspace.ts`.
- Implemented the Identity section with autosaving Name and Slug inputs
  (no Save button), the `app.runsheet.events/` slug prefix as a presentational
  segment, and the slug-change confirmation dialog (`slug-change-confirm-dialog.tsx`).
  On successful slug change the route replaces from `/:oldSlug/settings` to
  `/:newSlug/settings`.
- Integrated the workspace-logo control (`workspace-logo-control.tsx`) on
  top of the 0004 file flow (`createFileUpload` → presigned PUT →
  `completeFileUpload` → `setWorkspaceLogo`). Attach, replace, and unlink
  all work; the linked file is resolved through `Workspace.logo: File`.
- Rendered the Time & region section as disabled placeholders with
  `aria-disabled="true"` and explanatory helper copy. No
  `workspaces.default_timezone` column was introduced. The Time & region
  product decisions remain deferred (see `docs/specs/0016-workspace-default-preferences.md`).
- Rendered the Danger zone with a disabled "Delete workspace…" button that
  fires no mutation (`danger-zone-section.tsx`). Workspace deletion is
  deferred to `docs/specs/0015-workspace-deactivation-and-deletion.md`.
- Added the `workspaceSettings.*` i18n namespace in
  `packages/i18n/src/locales/en/`.
- Added co-located Vitest pure-helper tests for autosave decision logic,
  error mapping, and slug confirmation state per the dashboard testing
  rules (`*.test.ts` only; no JSX rendering).

## Manual Preview Checklist

- Identity autosave (name): passed. Field commits on blur and Enter.
- Identity autosave (slug): passed. Slug confirmation dialog opens before
  the mutation, the route replaces on success, and existing invitation
  links continue to work.
- Logo attach: passed. Selecting an image runs the 0004 presigned PUT flow
  and the new logo renders in the workspace switcher.
- Logo replace: passed. Selecting a second image replaces the linked file.
- Logo unlink: passed. The control offers a clear removal affordance and
  `workspaces.logo_file_id` is cleared.
- Read-only state for non-`workspace.update` viewers: passed. Inputs are
  read-only, no Save button or sticky footer appears, and the Danger zone
  button stays disabled.
- Time & region: passed. The disabled placeholder is announced to
  assistive technology.
- Danger zone: passed. The "Delete workspace…" button never fires a
  network call.
- Slug collision: passed. Field-level error renders for
  `workspace_slug_taken`; unknown errors fall back to the destructive
  toast.
- Activity write: passed. `workspace.updated` is recorded with the
  `{field:{from,to}}` metadata shape; logo changes use the
  `{logo_file_id:{from,to}}` shape.

## Deviations / Notes

- The workspace logo control consumes the 0004 flow directly without
  introducing a new "workspace logo activity" type — file activity is
  written by the 0004 mutations, identity activity is written by
  `updateWorkspace`, per the spec.
- Time & region and Danger zone remain placeholders. The decisions blocking
  full implementation are tracked in the new
  `docs/specs/0015-workspace-deactivation-and-deletion.md` and
  `docs/specs/0016-workspace-default-preferences.md` decision stubs.

## Wrap-up

Quality gates run after the change: `pnpm codegen`,
`pnpm --filter @runsheet/api typecheck`,
`pnpm --filter @runsheet/dashboard typecheck`,
`pnpm --filter @runsheet/dashboard test`. Backend integration tests for
`updateWorkspace` are owned by 0001 and were not re-run here.
