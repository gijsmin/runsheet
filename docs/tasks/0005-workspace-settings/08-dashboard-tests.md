# 08. Dashboard tests (minimal and critical)

## Goal

Cover the dashboard surface introduced by 0005 with a **minimal, critical
test set** per [operating-manual.md §13](../../dev/operating-manual.md) and
the dashboard testing rules in [`apps/dashboard/CLAUDE.md`](../../../apps/dashboard/CLAUDE.md):
Vitest `*.test.ts` for pure logic, hooks, decision helpers, and error
mapping co-located beside the helper. Destructive-action safety,
read-only/security gating, autosave UX, slug confirmation, route replace,
Time & region disabled state, and logo flow are verified manually via the
preview workflow against the spec acceptance criteria.

Do **not** add `*.test.tsx`, React Testing Library, jsdom, route
integration tests, or MSW. The dashboard testing convention forbids them.

## Context

[0005-workspace-settings.md §Test Plan](../../specs/0005-workspace-settings.md)
calls out:
- Vitest unit tests for the Identity form autosave decision/payload helper
  and the workspace-settings form error mapping.
- All rendered behaviors — including Danger zone destructive safety and
  read-only viewer gating — are verified manually via the preview workflow.

## Dependencies

- Tasks 03–07 in 0005.

## Scope

### Vitest unit (logic only) — `*.test.ts`

Co-locate beside the helper (per `apps/dashboard/CLAUDE.md`). No
`__tests__/` directory.

- **`apps/dashboard/src/modules/workspaces/settings/lib/workspace-settings-autosave.test.ts`**:
  the autosave decision/payload helper reports no autosave when a field's
  **trimmed** value equals the saved record; reports a single-field
  `Partial<UpdateWorkspaceInput>` payload for a valid changed field;
  whitespace-only differences report no autosave; invalid values report
  an `invalid` decision with the expected i18n key.
- **`apps/dashboard/src/lib/form-errors.test.ts`**: the shared error
  mapper resolves `SLUG_TAKEN`, `SLUG_INVALID`/`INVALID_INPUT`,
  `SLUG_RESERVED` to the per-field `workspaceSettings.errors.*` keys
  when a workspace-settings field override is supplied; unknown codes
  fall back to the workspace-settings `fallback` key (or `errors.generic`
  if no fallback is configured). Field-path aliasing and root-error
  fallthrough are also covered.
- **`apps/dashboard/src/components/form/use-autosave-form.test.ts`**
  (if behavior beyond decision logic warrants direct coverage):
  confirmation-timer scheduling and cleanup. Keep narrow; the hook is
  primarily exercised through the workspace-settings autosave helper test.

### Manual preview-workflow checklist (no automated tests)

These are verified against `docs/designs/workspace/settings.png` and the
spec acceptance criteria in the preview workflow. Document the run in the
implementation handoff.

- **Destructive safety (AC7)**: the Danger zone "Delete workspace…"
  button is `aria-disabled="true"`. Clicking it (mouse + keyboard) opens
  no dialog, fires no toast, and triggers no network call (verify in the
  network panel and console).
- **Security gating (AC5)**: with a viewer whose workspace permissions
  do **not** include `workspace.update`, the Identity name and slug
  inputs are read-only, no Save button or sticky save footer is present,
  and blur/Enter on the inputs fires no `updateWorkspace` mutation.
  With `workspace.update` present, the inverse holds — blur and Enter
  on a changed field commit the autosave.
- **Time & region disabled state (AC6)**: each fake control is announced
  as disabled to assistive technology and visually communicates a
  non-interactive state; helper copy explains the placeholder. Tabbing
  past the section skips the inert controls or lands on them only as a
  read-only stop.
- **Slug confirmation + route replace (AC3)**: changing the slug to a
  valid new value opens the neutral confirmation dialog; cancel restores
  the prior slug; confirm sends `updateWorkspace`, the route replaces to
  `/:newSlug/settings`, and the workspace switcher reflects the new
  label.
- **Validation and error mapping (AC8)**: a duplicate slug returns a
  field-level "URL already taken" message; an invalid slug returns the
  format error; an unknown error surfaces a generic toast.
- **Logo flow (AC4)** — verify in placeholder mode when 0004 is absent,
  and in integration mode once 0004 lands.
- **Visual fidelity (AC11)**: compare against
  `docs/designs/workspace/settings.png`. Document any intentional
  divergence in the handoff.

## Non-scope

- React Testing Library, jsdom, MSW, route integration tests, or any
  `*.test.tsx` file in the dashboard. The dashboard testing convention
  forbids them.
- A `__tests__/` directory under the settings module. Tests are
  co-located beside the helper.
- New backend tests. `updateWorkspace` integration coverage is in 0001.
- End-to-end browser tests.
- Visual regression / screenshot diff tests.

## Implementation Notes

- Pure logic — autosave decision, error mapping — lives in
  `apps/dashboard/src/modules/workspaces/settings/lib/*.ts` and
  `apps/dashboard/src/lib/form-errors.ts`. Tests co-locate beside each
  helper. Components and hooks import the helpers.
- Tests assert against the `workspaceSettings.errors.*` key catalog (or
  the shared error keys), not hardcoded English copy. Translation
  resolution itself is not under test.
- If a logo helper is extracted in a later task, its tests should cover
  both dependency-not-ready placeholder mode and integration mode. They
  must not mock or require 0004 upload/link/unlink behavior before that
  flow exists.
- Destructive-safety and security-gating verifications happen in the
  preview workflow. Capture screenshots or short notes in the
  implementation handoff so reviewers can confirm the checks ran.

## Likely Files / Modules

- `apps/dashboard/src/modules/workspaces/settings/lib/workspace-settings-autosave.ts` (helper)
- `apps/dashboard/src/modules/workspaces/settings/lib/workspace-settings-autosave.test.ts`
- `apps/dashboard/src/lib/form-errors.ts` (shared)
- `apps/dashboard/src/lib/form-errors.test.ts`
- `apps/dashboard/src/components/form/use-autosave-form.ts` (shared)
- `apps/dashboard/src/components/form/use-autosave-form.test.ts` (if needed)

## Acceptance Criteria

- All Vitest scenarios listed under [Scope](#scope) have at least one
  passing assertion.
- `pnpm --filter @runsheet/dashboard test` passes with the new tests.
- `pnpm --filter @runsheet/dashboard typecheck` passes.
- The dashboard contains **no** `*.test.tsx` files, no React Testing
  Library imports, no jsdom configuration, no MSW, and no
  route-integration tests added by this task.
- Tests are co-located beside the helper they cover (no `__tests__/`
  directory).
- The manual preview-workflow checklist in [Scope](#scope) is executed
  and the run is documented in the implementation handoff (destructive
  safety, security gating, slug confirmation, validation and error
  mapping, Time & region disabled state, logo flow, visual fidelity).

## Test Expectations

- Backend: none (per scope).
- Dashboard: every Vitest scenario above lands as a passing test
  co-located beside its helper.
- Activity-log snapshot tests for `workspace.updated` live in 0001; this
  task does not re-author them.

## Permission / Security Notes

- Security-gating verification happens in the preview workflow: a viewer
  without `workspace.update` cannot trigger an `updateWorkspace`
  mutation from the UI. The backend remains authoritative regardless.
- Workspace isolation is enforced server-side regardless of any
  dashboard test setup.
- The Danger zone manual check confirms the placeholder never reaches a
  network mutation — defense-in-depth against accidentally wiring the
  disabled button to a destructive flow in the future.

## Activity Logging Notes

- Tests do not assert directly on the activity log. The 0001 backend
  test suite already covers the canonical `workspace.updated` shape
  with `{ field: { from, to } }` metadata.
- Logo file activity is owned by 0004 when the integration flow exists;
  0005 dashboard tests must not introduce or require a separate logo
  activity contract.

## Handoff Notes

- When implementation lands, verify the settings page end-to-end via
  the preview workflow against the spec acceptance criteria and
  `docs/designs/workspace/settings.png`.
- New error codes or new pure logic land an accompanying Vitest test
  co-located beside the helper. New destructive controls and new
  permission gates land an entry in the manual preview-workflow
  checklist — not a new `*.test.tsx`.
