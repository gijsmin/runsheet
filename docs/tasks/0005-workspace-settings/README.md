# Workspace Settings Tasks

## Spec

[docs/specs/0005-workspace-settings.md](../../specs/0005-workspace-settings.md) — Status: shipped.

> Audit (2026-05-21): every task is landed; status column below already
> reads `shipped`.

## Overview

Spec 0005 completes the `/:workspaceSlug/settings` product surface on top of the
foundations already shipped by 0001 (workspaces table, `updateWorkspace`
mutation), 0002 (dashboard shell, workspace boundary, settings placeholder
route), and 0004 (workspace logo file flow, `Workspace.logo: File` SDL field).

It introduces no new mutations, no new database tables, no migrations, and no
new permission keys. The dashboard wires the existing `updateWorkspace` mutation
to an autosaving settings page with three sections (Identity, Time & region, Danger zone)
and renders the workspace logo row in one of two modes: dependency-not-ready
placeholder mode when the 0004 logo/file flow is absent, or integration mode
that consumes the existing 0004 attach, replace, and unlink flow once it
exists.

Roles & permissions (`/:workspaceSlug/settings/roles`) is owned by
[0007-workspace-roles-and-permissions.md](../../specs/0007-workspace-roles-and-permissions.md)
and lands under the same `/:workspaceSlug/settings` layout introduced here.

## Task Order

| # | Task file | Purpose | Dependencies | Status |
|---|-----------|---------|--------------|--------|
| 01 | [01-settings-layout-and-index-route.md](01-settings-layout-and-index-route.md) | Convert the placeholder `/:workspaceSlug/settings` file into a layout route and add the workspace identity index child | 0002 placeholder route | shipped |
| 02 | [02-workspace-settings-graphql-documents-and-hooks.md](02-workspace-settings-graphql-documents-and-hooks.md) | Handwritten gql.tada documents and hooks for the settings page reads and `updateWorkspace` wrapper | 01 | shipped |
| 03 | [03-workspace-identity-form-ui.md](03-workspace-identity-form-ui.md) | Identity section UI: name input, slug input with `app.runsheet.events/` prefix, field-level autosave, saving/error states, no Save button | 02 | shipped |
| 04 | [04-slug-change-confirmation-and-route-replace.md](04-slug-change-confirmation-and-route-replace.md) | Slug change confirmation dialog and post-autosave route replace from `/:oldSlug/settings` to `/:newSlug/settings` | 03 | shipped |
| 05 | [05-workspace-logo-integration.md](05-workspace-logo-integration.md) | Render the logo placeholder until 0004 is ready; then wire attach, replace, and unlink through the 0004 file flow | 02, 0004 file flow for integration mode | shipped (integration mode; 0004 also shipped) |
| 06 | [06-time-region-and-danger-zone-placeholders.md](06-time-region-and-danger-zone-placeholders.md) | Time & region disabled section and Danger zone "Delete workspace…" placeholder | 01 | shipped |
| 07 | [07-i18n-accessibility-polish.md](07-i18n-accessibility-polish.md) | `workspaceSettings.*` i18n namespace, accessibility attributes, mobile and keyboard polish | 03–06 | shipped |
| 08 | [08-dashboard-tests.md](08-dashboard-tests.md) | Dashboard component/integration tests for the settings page surfaces | 03–07 | shipped |

See [implementation-handoff.md](implementation-handoff.md) for the completion
record.

## Dependency Graph

```
01 settings-layout
   ├── 02 graphql-documents-and-hooks
   │     ├── 03 identity-form-ui
   │     │     ├── 04 slug-confirmation-and-route-replace
   │     │     └── 07 i18n-accessibility-polish
   │     └── 05 logo-integration (also depends on 0004 file flow)
   │           └── 07
   └── 06 time-region-and-danger-zone (independent of 02–05)
         └── 07
07 ──> 08 dashboard-tests
```

## Suggested Implementation Sequence

1. Land 01 first — the layout route lives at
   `apps/dashboard/src/routes/_app/$workspaceSlug/settings/route.tsx` and
   unblocks every later task and also unblocks the 0007 `roles` child route.
2. Land 02 next — gql.tada documents and hooks are read-only and let later
   tasks import a typed contract.
3. Land 03 and 06 in parallel — Identity form UI and Time & region / Danger
   zone placeholders are independent. 03 unblocks 04. 06 has no dependency on
   03–05.
4. Land 04 after 03 — slug change confirmation extends the Identity form slug
   autosave path.
5. Land 05 after 02 in parallel with 03 — the logo row can ship in
   dependency-not-ready placeholder mode before 0004 exists, and can be
   completed in integration mode once the 0004 file flow is available. It
   does not depend on the Identity form's text inputs.
6. Land 07 once 03–06 are in place — i18n and accessibility polish span the
   whole page.
7. Land 08 last — tests cover every preceding surface.

Recommended PR cadence: 01 alone; 02 alone; 03 + 04 together; 05 alone;
06 alone; 07 alone; 08 alone. Tasks 03/04 and 05 may be folded into one PR each
or split per surface depending on review load.

## Cross-Spec Dependencies

- **Depends on 0001 core foundation**: `Mutation.updateWorkspace`, the
  `workspaces` table fields, and the `workspace.update` / `workspace.view`
  permission keys are owned by 0001. This task batch reuses them and must not
  redefine them.
- **Depends on 0002 dashboard shell and workspace navigation**: the
  authenticated `_app` route group and the workspace boundary at
  `_app/$workspaceSlug` are owned by 0002. Task 01 adds the settings folder
  layout route at
  `apps/dashboard/src/routes/_app/$workspaceSlug/settings/route.tsx`.
- **Depends on 0004 files and media for integration mode**: the workspace
  logo upload, completion, link, and unlink flow plus the `Workspace.logo:
  File` SDL field are owned by 0004. Task 05 renders the "Logo uploads
  coming soon" placeholder when that dependency is absent, and consumes the
  existing 0004 flow once it exists. 0005 must not add file mutations or a
  new logo activity contract.
- **Coordinates with 0007 workspace roles and permissions**: 0007 lands a
  `roles` child route under the same `/:workspaceSlug/settings` layout
  introduced by Task 01. The layout must not assume a single index child; it
  must render an `<Outlet />`. 0007's role detail uses path-based child
  routes (`/:workspaceSlug/settings/roles/:roleId` with nested `/permissions`
  and `/assigned-users` tab segments, plus sibling `/new` and
  `/:sourceId/duplicate` paths) — not search parameters — so the layout
  hosting the roles surface must support nested outlets.
- **Independent of 0006 workspace members and invitations**: members lives at
  `/:workspaceSlug/members`, not under `/settings`, so this task batch does
  not block or depend on 0006 work.

## Completion Checklist

- [ ] All eight task files written, reviewable, and reflect the approved spec
  text without inventing behavior.
- [ ] No new mutations, no new permission keys, and no new migrations
  introduced anywhere in the directory.
- [ ] `updateWorkspace` is wired as a reused existing mutation, not
  reimplemented.
- [ ] Workspace name and slug edits autosave at the field level on blur or
  Enter; no Save button or sticky save footer is introduced.
- [ ] In-scope settings UI visually matches
  `docs/designs/workspace/settings.png`; intentional differences are
  documented in implementation handoffs.
- [ ] The logo row supports placeholder mode when 0004 is absent and
  integration mode through 0004 mutations when 0004 exists.
- [ ] Backend authorization is reiterated as mandatory; frontend permission
  guards are documented as convenience only.
- [ ] Activity log entries are written by `updateWorkspace` and, where
  applicable, the 0004 file mutations; 0005 does not introduce a new logo
  activity contract or dashboard-written activity.
- [ ] i18n keys live under `workspaceSettings.*` in `@runsheet/i18n`.
- [ ] Test expectations cover Identity form autosave happy path, slug confirmation,
  logo placeholder mode, logo integration mode once 0004 exists, disabled
  placeholders, error mapping, mobile, and accessibility checks.
- [ ] README dependency graph and sequence remain accurate as tasks are
  refined during implementation.
