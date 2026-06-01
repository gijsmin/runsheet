# Workspace Settings

## Status

shipped

## Audit notes (2026-05-21)

- Final status: `shipped`.
- Evidence: settings route group under
  [apps/dashboard/src/routes/_app/$workspaceSlug/settings/](../../apps/dashboard/src/routes/_app/$workspaceSlug/settings)
  with `route.tsx` and `index.tsx`; identity form + autosave + slug
  confirmation + logo control + danger zone components under
  `apps/dashboard/src/modules/workspaces/settings/components/`;
  helper tests at `…/settings/lib/*.test.ts`; GraphQL docs at
  `apps/dashboard/src/graphql/queries/workspace-settings.ts` and
  mutations `…/mutations/update-workspace.ts`; backend coverage by
  `apps/api/src/modules/workspaces/workspace/resolvers.integration.test.ts`.
- Remaining gaps: none material; placeholder sections that depend on
  other specs (Time & region from 0016, Danger zone actions from
  0014/0015) all use shipped specs.

## Context

Spec [0001-core-foundation.md](0001-core-foundation.md) introduced the `workspaces` table, the workspace membership and role model, and the `updateWorkspace` mutation. Spec [0002-dashboard-shell-and-workspace-navigation.md](0002-dashboard-shell-and-workspace-navigation.md) introduced the authenticated dashboard shell, the workspace boundary at `/:workspaceSlug`, and a `/:workspaceSlug/settings` placeholder route. Spec [0004-files-and-media.md](0004-files-and-media.md) introduced `workspaces.logo_file_id`, the `Workspace.logo: File` SDL field, and the upload flow used to attach or replace the workspace logo.

This spec completes the workspace settings product surface backed by those foundations. It covers the `/:workspaceSlug/settings` page where Owners and Admins manage workspace identity (name, slug, logo) and the Danger zone that hosts destructive workspace-level actions. The active "Deactivate workspace" flow is owned by [0015-workspace-deactivation-and-deletion.md](0015-workspace-deactivation-and-deletion.md). This spec does not introduce new data, new mutations, new permissions, new activity types, or new file kinds.

Affected personas: Owner and Admin (write access via `workspace.update`); Event Creator, Guestlist Manager, Check-in Staff, and Viewer (read-only). External partner contacts must not reach this surface — portal access is order-scoped only ([workspaces.md §Portal Boundary](../domains/workspaces.md)).

The design reference is [docs/designs/workspace/settings.png](../designs/workspace/settings.png). Design fidelity is a release requirement for the in-scope settings surface: layout, density, spacing, typography, and control hierarchy should closely match the design unless this spec explicitly calls out a difference. Several elements visible in the design are out of MVP and are intentionally not specified here (see [Non-Goals / Out of Scope](#non-goals--out-of-scope)).

### Workspace admin surface — route map

The workspace admin product surface is split across three approved specs. Each spec owns one route group:

| Route | Owner spec | Purpose |
|---|---|---|
| `/:workspaceSlug/settings` | this spec (0005) plus [0016-workspace-default-preferences.md](0016-workspace-default-preferences.md) | Workspace identity (name, slug, logo), Time & region preferences, Danger zone actions |
| `/:workspaceSlug/members`, `/:workspaceSlug/members/:workspaceMembershipId` (+ nested `/activity`), `/:workspaceSlug/members/invitations/:invitationId` (+ nested `/activity`) | [0006-workspace-members-and-invitations.md](0006-workspace-members-and-invitations.md) | Member list, member detail drawer, invitations, event-membership grant/revoke |
| `/:workspaceSlug/settings/roles`, `/:workspaceSlug/settings/roles/new`, `/:workspaceSlug/settings/roles/:roleId` (+ nested `/permissions`, `/assigned-users`), `/:workspaceSlug/settings/roles/:roleId/duplicate` | [0007-workspace-roles-and-permissions.md](0007-workspace-roles-and-permissions.md) | System and custom roles, permission editor, assigned users |

The `/:workspaceSlug/settings` placeholder file becomes a layout route in implementation; 0005 supplies the index child for workspace identity, and 0007 adds the `roles` child route under the same layout. Members live at the workspace top level under `/:workspaceSlug/members`, not under `/settings`.

## Goals

- Render a single workspace settings page at `/:workspaceSlug/settings` with three sections: **Identity**, **Time & region**, and **Danger zone**. Time & region persistence is owned by [0016-workspace-default-preferences.md](0016-workspace-default-preferences.md).
- Let a member with `workspace.update` edit the workspace name and slug with autosave; the form has no Save button.
- Let a member with `workspace.update` attach, replace, or remove the workspace logo through the upload flow defined in [0004-files-and-media.md](0004-files-and-media.md).
- Render the settings page read-only for members without `workspace.update`.
- Record a canonical `workspace.updated` activity log entry for each successful change.
- Provide locale strings under a new `workspaceSettings.*` namespace in `@runsheet/i18n`.

## Non-Goals / Out of Scope

The following appear in the settings design but are out of scope for this MVP slice. They are either deferred to a later spec, owned by another domain, or out of MVP entirely.

- **First month of the fiscal year.** Not in any domain or product doc; not needed by [reports.md](../domains/reports.md). Deferred.
- **Workspace hard delete.** Hard deletion, scheduled deletion,
  billing cancellation, file purge, anonymization, and retention
  automation are out of scope. The Danger zone's active closure
  action is the reversible "Deactivate workspace" flow owned by
  [0015-workspace-deactivation-and-deletion.md](0015-workspace-deactivation-and-deletion.md).
  Transfer ownership and Leave workspace rows in the same Danger
  zone are added by
  [0014-member-self-leave-and-ownership-transfer.md](0014-member-self-leave-and-ownership-transfer.md).
- **Billing details, subscription state, billing customer id.** Billing is not part of MVP ([workspaces.md §Billing Restrictions](../domains/workspaces.md)).
- **Allowed email domains.** Not in MVP ([workspaces.md §Workspace Invitation](../domains/workspaces.md)).
- **Two-factor authentication, user-level default locale.** Future ([users-roles-and-permissions.md §User Record](../domains/users-roles-and-permissions.md)).
- **Members management UI, role management UI, event memberships.** Owned by [0006-workspace-members-and-invitations.md](0006-workspace-members-and-invitations.md) and [0007-workspace-roles-and-permissions.md](0007-workspace-roles-and-permissions.md).
- **Workspace switcher, workspace creation, workspace selection redirects.** Owned by [0002-dashboard-shell-and-workspace-navigation.md](0002-dashboard-shell-and-workspace-navigation.md).
- **Workspace logo upload mechanics** (presigned PUT, validation, deletion). Owned by [0004-files-and-media.md](0004-files-and-media.md). This spec consumes the existing flow.

## Product Docs Consulted

- [docs/README.md](../README.md)
- [docs/product/vision.md](../product/vision.md)
- [docs/product/mvp.md](../product/mvp.md)
- [docs/product/glossary.md](../product/glossary.md) — workspace, workspace slug, workspace settings
- [docs/product/core-flows.md](../product/core-flows.md) §Flow 1: Workspace Setup

## Domain Docs Consulted

- [docs/domains/workspaces.md](../domains/workspaces.md) §Workspace Settings, §Workspace Slug, §Workspace Update, §Billing Restrictions, §Activity History, §Security Rules
- [docs/domains/users-roles-and-permissions.md](../domains/users-roles-and-permissions.md) §Workspace Permissions, §Authorization Rules
- [docs/domains/activity.md](../domains/activity.md) §Workspace Activity, §Security Rules
- [docs/domains/files.md](../domains/files.md) — referenced indirectly via 0004 for workspace logo behavior
- [docs/ai/CONVENTIONS.md](../ai/CONVENTIONS.md) §File Conventions, §Activity Conventions, §Permission Naming, §MVP Versus Future
- [docs/dev/operating-manual.md](../dev/operating-manual.md) §9 (dashboard rules)

## Decisions Applied

- **Reuse 0001's data model and mutations.** This spec does not introduce new tables, columns, or mutations. The existing `Mutation.updateWorkspace(workspaceId, input: UpdateWorkspaceInput!): Workspace!` is sufficient for name and slug edits ([0001-core-foundation.md §GraphQL operations](0001-core-foundation.md)).
- **Reuse 0004's logo flow.** Workspace logo attach, replace, and unlink go through the file flow specified in [0004-files-and-media.md](0004-files-and-media.md). This spec wires the dashboard UI, not the upload mechanics.
- **`/settings` is a parent layout with sub-routes.** The workspace identity page lives at the index of `/:workspaceSlug/settings`. Roles & permissions (added by [0007-workspace-roles-and-permissions.md](0007-workspace-roles-and-permissions.md)) lives at `/:workspaceSlug/settings/roles`. The layout route lives at `apps/dashboard/src/routes/_app/$workspaceSlug/settings/route.tsx`; 0005 supplies the index child. Future settings surfaces (billing, integrations, security) can land as additional sub-routes without changing 0005's page structure.
- **`workspace.update` is the write gate.** Per [0001-core-foundation.md §Permission catalog](0001-core-foundation.md), `workspace.update` covers both name/slug edits and (per 0004) logo management. `workspace.manage_settings` is reserved for the future toggles surface and is not exercised here.
- **`workspace.view` is the read gate.** All members hold `workspace.view` through their workspace role ([0001-core-foundation.md §Permission catalog](0001-core-foundation.md)). Members without `workspace.update` see the page read-only.
- **Identity fields autosave.** Name and slug edits persist at the field level on blur or Enter after client validation. There is no sticky Save/Discard footer and no Save button. Unchanged trimmed values do not send a mutation.
- **Slug change shows a confirmation dialog.** Changing the slug invalidates existing user-facing URLs that reference the old slug ([workspaces.md §Workspace Slug](../domains/workspaces.md)). The dialog spells this out before the mutation is sent.
- **Invitation links are not affected by slug changes.** Invitation tokens are bound to a hashed token in `workspace_invitations.token_hash` and are not URL-keyed by slug ([0001-core-foundation.md §Token/Code Handling for Invitations](0001-core-foundation.md)).
- **Time & region section becomes interactive per [0016-workspace-default-preferences.md](0016-workspace-default-preferences.md).** Fields are persisted on `workspaces` and exposed through the existing `updateWorkspace` mutation.
- **Danger zone hosts the active "Deactivate workspace" flow.**
  [0014-member-self-leave-and-ownership-transfer.md](0014-member-self-leave-and-ownership-transfer.md)
  adds Transfer ownership (Owner-only) and Leave workspace (every
  active member) rows. [0015-workspace-deactivation-and-deletion.md](0015-workspace-deactivation-and-deletion.md)
  replaces the former disabled Delete row with an Owner-only
  reversible "Deactivate workspace" row using the
  `workspaceSettings.dangerZone` i18n keys. No hard-delete mutation
  or scheduled deletion is exposed from this surface.
- **Activity uses canonical `workspace.updated`.** Metadata uses the `{ field: { from, to } }` shape directly at top level, per [0001-core-foundation.md §Activity Log](0001-core-foundation.md) and [activity.md §Workspace Activity](../domains/activity.md).
- **All copy lives in `@runsheet/i18n` under a new `workspaceSettings.*` namespace.**

## Data Model Changes

None. This spec does not add tables, columns, indexes, or constraints. The existing `workspaces.name`, `workspaces.slug`, and `workspaces.logo_file_id` (added in 0004) are sufficient.

## API or Handler Changes

No new GraphQL types, mutations, queries, or input/payload objects.

The dashboard consumes existing API:

- `Query.workspace(slug)` to read `Workspace { id, name, slug, logo, permissions }` for the active workspace ([0001-core-foundation.md §GraphQL operations](0001-core-foundation.md)). The `Workspace.logo: File` field is added by [0004-files-and-media.md](0004-files-and-media.md).
- `Mutation.updateWorkspace(workspaceId, input: UpdateWorkspaceInput!): Workspace!` to update `name` and `slug`. Per [0001-core-foundation.md §Validation Rules](0001-core-foundation.md), `name` is 1–80 chars after trim and `slug` matches `^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$`, 1–60 chars, globally unique.
- Logo flow from [0004-files-and-media.md](0004-files-and-media.md): `createFileUpload` with `kind: workspace_logo`, presigned PUT, `completeFileUpload`, link the resulting `file.id` to `workspaces.logo_file_id`, and the unlink mutation when removing the logo.

The dashboard adds handwritten gql.tada documents under `apps/dashboard/src/graphql/` per [operating-manual.md §9](../dev/operating-manual.md):

- `queries/workspace-settings.ts` — extends the existing workspace fragment with the fields the settings page needs (id, name, slug, logo file resolution, viewer permissions).
- `mutations/update-workspace.ts` — wraps `updateWorkspace`.
- Logo upload hooks reuse 0004's documents; no new mutation files for the logo flow are introduced here.

Hooks live under `apps/dashboard/src/modules/workspaces/settings/api/` per [operating-manual.md §9](../dev/operating-manual.md). Components import hooks only.

## Permissions

Backend authorization is mandatory. Frontend permission checks are convenience only. The backend re-evaluates every mutation through the workspace-scoped authorization sequence in [0001-core-foundation.md §Permission Rules](0001-core-foundation.md): authenticate → resolve the active workspace membership → load the workspace role's permissions → check the required permission. Permission checks fail closed.

Workspace isolation is enforced server-side. Every read and mutation derives `workspaceId` from a verified membership context. The slug is a routing convenience; the backend never trusts a slug or workspace id from the client without verifying membership ([workspaces.md §Security Rules](../domains/workspaces.md)).

Action → permission keys for this spec (all keys exist in [0001-core-foundation.md §Permission catalog](0001-core-foundation.md)):

| Action | Permission key | Scope |
|---|---|---|
| View settings page | `workspace.view` | workspace |
| Update workspace name | `workspace.update` | workspace |
| Update workspace slug | `workspace.update` | workspace |
| Attach / replace / unlink logo | `workspace.update` | workspace |

Frontend permission-aware UI (convenience only):

- Hide or disable editable affordances when the viewer lacks `workspace.update`. The page still renders read-only so all members can see workspace identity.
- Do not render a "Save changes" button or sticky save footer. Autosave is disabled when the viewer lacks `workspace.update`.
- Render Danger zone actions according to their owning specs; the
  deactivation row is enabled only for Owners per
  [0015-workspace-deactivation-and-deletion.md](0015-workspace-deactivation-and-deletion.md).

Self-lockout prevention: `workspace.update` lives on Owner and Admin only ([0001-core-foundation.md §Permission catalog](0001-core-foundation.md)). Editing workspace identity cannot remove the caller's own `workspace.update` capability; demotion would happen through [0006-workspace-members-and-invitations.md](0006-workspace-members-and-invitations.md) and is independently protected by last-owner and Owner-target rules. No additional guard is needed here.

## Activity Log

Per [activity.md §Workspace Activity](../domains/activity.md) and [0001-core-foundation.md §Activity Log](0001-core-foundation.md), successful updates record:

- `workspace.updated` — target: workspace. Metadata uses the `{ field: { from, to } }` shape directly at the metadata top level. Examples:
  - Name change: `{ "name": { "from": "Runsheet HQ", "to": "Runsheet Operations" } }`.
  - Slug change: `{ "slug": { "from": "hq", "to": "ops" } }`.
  - Logo attach: `{ "logo_file_id": { "from": null, "to": "<file_id>" } }`.
  - Logo replace: `{ "logo_file_id": { "from": "<old_file_id>", "to": "<new_file_id>" } }`.
  - Logo unlink: `{ "logo_file_id": { "from": "<file_id>", "to": null } }`.

Metadata constraints (per [activity.md §Security Rules](../domains/activity.md) and [CONVENTIONS.md §Activity Conventions](../ai/CONVENTIONS.md)):

- Never include raw tokens, token hashes, password fields, secrets, raw file URLs, storage keys, cookies, or authorization headers.
- Never include the workspace logo's `storage_key`, derived URL, MIME type, or size. Activity references files by `file_id` only.
- Activity creation runs inside the same transaction as the state change ([operating-manual.md §4](../dev/operating-manual.md)).

File activity entries (`file.uploaded`, `file.linked`, `file.replaced`, `file.unlinked`, `file.deleted`) are owned by [0004-files-and-media.md](0004-files-and-media.md) and are written by 0004's file mutations, not by this spec.

## File Handling, If Relevant

Workspace logo handling is owned by [0004-files-and-media.md](0004-files-and-media.md):

- File kind: `workspace_logo`.
- Ownership: workspace-scoped; `files.workspace_id` matches `workspaces.id`; `files.event_id` and `files.user_id` are null.
- Linking foreign key: `workspaces.logo_file_id` ([0004-files-and-media.md](0004-files-and-media.md)).
- Linking invariants (from 0004): the referenced file must have `kind = 'workspace_logo'`, matching `workspace_id`, `status = 'uploaded'`, and `deleted_at IS NULL`.
- URLs are derived at read time and never stored on `workspaces`. The workspace record does not store URLs, MIME types, or storage keys ([CONVENTIONS.md §File Conventions](../ai/CONVENTIONS.md)).
- Removing the logo clears `workspaces.logo_file_id` but does not delete the file row ([0004-files-and-media.md](0004-files-and-media.md) §Decisions Applied).

This spec consumes 0004's mutations; it does not redefine file kinds, ownership, or upload mechanics.

## Token/Code Handling, If Relevant

Not applicable. This spec does not introduce or consume token-based credentials.

## Validation Rules

Reuse 0001's validation. The dashboard mirrors these constraints client-side via `@runsheet/validation`; the backend remains authoritative.

- `name`: required, 1–80 characters after trim ([0001-core-foundation.md §Validation Rules](0001-core-foundation.md)).
- `slug`: required when present, lowercase, matches `^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$`, 1–60 chars, globally unique. Backend rejects reserved or duplicate slugs ([0001-core-foundation.md §Validation Rules](0001-core-foundation.md), [workspaces.md §Workspace Slug](../domains/workspaces.md)).
- Logo upload: validation lives in 0004 (MIME allow-list `image/png`, `image/jpeg`, `image/webp`; magic-byte detection; global `FILE_MAX_BYTES`; presigned PUT TTL).
- Updating with no field changes is a no-op on the client (autosave is not queued) and a no-op on the server (no activity is recorded).

## State Transitions

Not applicable. The settings page mutates fields on the existing `workspaces` row; there are no lifecycle state transitions in this spec.

## UI Notes

### Route

- `/:workspaceSlug/settings` — workspace settings index page (Workspace identity + Time & region preferences + Danger zone actions), rendered behind the existing `_app/$workspaceSlug` workspace boundary from [0002-dashboard-shell-and-workspace-navigation.md](0002-dashboard-shell-and-workspace-navigation.md). Requires `workspace.view`.
- The layout file is `apps/dashboard/src/routes/_app/$workspaceSlug/settings/route.tsx`. This spec supplies the index child. [0007-workspace-roles-and-permissions.md](0007-workspace-roles-and-permissions.md) adds the `/:workspaceSlug/settings/roles` child route under the same layout.

### Design References

- [docs/designs/design-system.md](../designs/design-system.md) — tokens, type, density, status colors
- [docs/designs/workspace/settings.png](../designs/workspace/settings.png) — full settings page

The design includes a Time & region section (Default timezone, Start of week, First month of fiscal year) and originally showed a Delete workspace action. Time & region is interactive per [0016-workspace-default-preferences.md](0016-workspace-default-preferences.md); workspace closure is the reversible "Deactivate workspace" action owned by [0015-workspace-deactivation-and-deletion.md](0015-workspace-deactivation-and-deletion.md).

Implementation must manually compare the final rendered page against `docs/designs/workspace/settings.png` in the preview workflow. Any visible divergence for in-scope elements must be intentional and documented in the implementation handoff.

### Page Structure

- Page chrome: workspace shell from [0002-dashboard-shell-and-workspace-navigation.md](0002-dashboard-shell-and-workspace-navigation.md). Breadcrumb reads `Settings`. The workspace shell and switcher already provide workspace context; workspace admin breadcrumbs stay intentionally minimal and should not exceed two crumbs.
- Page header: title "Workspace" (i18n key `workspaceSettings.title`), muted subtitle "Manage the identity and regional preferences for {name}." (i18n key `workspaceSettings.subtitle`).
- Section **Identity**:
  - Workspace logo row: label, helper copy, and an avatar preview. Upload control reuses 0004 components if present; otherwise renders a disabled placeholder with the helper "Logo uploads coming soon" until 0004 ships.
  - Workspace name input (`workspaceSettings.identity.name.label`, helper `workspaceSettings.identity.name.helper`).
  - Workspace URL input rendering `app.runsheet.events/` as a non-editable prefix segment (presentational) followed by an editable slug input. Helper copy explains URL impact (`workspaceSettings.identity.slug.helper`).
- Section **Time & region**:
  - Header rendered as a regular section header with copy explaining that workspace defaults are stored on the workspace record while current event and activity rendering behavior remains unchanged.
  - Interactive behavior, persisted fields, fallback copy, and read-only state are defined by [0016-workspace-default-preferences.md](0016-workspace-default-preferences.md).
- Section **Danger zone**:
  - Red-accented card containing up to three rows, in this order:
    1. **Transfer ownership** — visible to Owner-system-role callers
       only. Owned by
       [0014-member-self-leave-and-ownership-transfer.md](0014-member-self-leave-and-ownership-transfer.md);
       opens the `TransferOwnershipSettingsDialog`.
    2. **Leave workspace** — visible to every active member. Owned by
       [0014-member-self-leave-and-ownership-transfer.md](0014-member-self-leave-and-ownership-transfer.md);
       opens the shared `LeaveWorkspaceDialog`.
    3. **Deactivate workspace...** — Owner-only action owned by
       [0015-workspace-deactivation-and-deletion.md](0015-workspace-deactivation-and-deletion.md).
       It opens a single destructive typed-name confirmation dialog,
       leaves workspace data intact, and can be restored at any time.
       Non-Owners see the row disabled with helper copy from the
       `workspaceSettings.dangerZone` i18n keys.

### Forms and Autosave Behavior

- The Identity section has no Save button, no Discard button, and no sticky pending-changes footer.
- The workspace name input autosaves on blur or Enter when the trimmed value differs from the saved value and passes client validation. The mutation payload is `updateWorkspace(workspaceId, { name })`.
- The slug input autosaves on blur or Enter when the trimmed value differs from the saved value and passes client validation, but only after the slug confirmation dialog is confirmed. The mutation payload is `updateWorkspace(workspaceId, { slug })`.
- While an autosave is in flight, the affected field shows a local saving state and is not submitted again. On success, the dashboard refetches the workspace and updates the workspace switcher entry. Successful slug change triggers a route replace from `/:oldSlug/settings` to `/:newSlug/settings`.
- Logo attach, replace, and unlink each trigger their own 0004 mutation flow immediately on user confirmation.

### Slug Change Confirmation

- Changing the slug from a previously-saved value and committing the field by blur or Enter triggers a confirmation dialog before the mutation. Dialog title: "Change workspace URL?". Body: "Links pointing at `app.runsheet.events/{oldSlug}/…` will stop working. Invitation links sent before this change are not affected." Cancel restores the prior saved slug value in the input. Confirm sends the mutation.
- The dialog uses the neutral (non-destructive) dialog primitive from `@runsheet/ui`.

### Loading, Empty, Error, No-results

- **Loading**: per-section skeleton rows using the standard `Skeleton` primitive. Form controls are disabled while loading.
- **Empty**: not applicable. The workspace always exists for the active route.
- **Error**: a top-of-page `AlertMessage` with tone `error` and a retry action when the workspace query fails. Mutation errors raise destructive toasts; field-scoped validation errors render under the offending input. Known backend error codes (`workspace_slug_taken`, `workspace_slug_reserved`, `workspace_slug_invalid`) map to localized messages. Unknown errors fall back to a generic localized message.
- **No results**: not applicable.

### Destructive Action Behavior

- The Danger zone exposes two destructive actions added by
  [0014](0014-member-self-leave-and-ownership-transfer.md) (Transfer
  ownership, Leave workspace) plus the reversible Owner-only
  "Deactivate workspace..." action owned by
  [0015](0015-workspace-deactivation-and-deletion.md). The 0015 action
  opens a single destructive typed-name confirmation dialog and fires
  `deactivateWorkspace`; it does not hard-delete data, schedule
  deletion, or log the user out.
- Slug change is non-destructive at the record level but is a high-impact change; the confirmation dialog is required (see above).

### Mobile

- Sections stack vertically. No sticky save footer is rendered.
- The logo preview moves above its label on narrow screens.

### Keyboard and Focus

- The form is reachable by tab order; focus enters at the first editable field.
- Enter while focused in an editable Identity field commits that field if it has a valid changed value. Escape restores the focused field to its last saved value when it has an unsaved draft.
- The slug change confirmation dialog uses the `@runsheet/ui` dialog primitive with focus trap and Escape-to-close (Escape behaves as Cancel).

### Accessibility

- Each section is wrapped in `<section>` with `aria-labelledby` pointing at the section heading.
- Inputs use the shared label/field components; helper copy is associated via `aria-describedby`.
- The `app.runsheet.events/` slug prefix is marked `aria-hidden="true"`; the input has a visible label `"Workspace URL"` plus a screen-reader-only suffix announcing the host.
- Read-only Time & region controls and the Danger zone control include `aria-disabled="true"` and `title`/`aria-describedby` explaining why.
- Toasts use `role="status"` (success) or `role="alert"` (error) per platform conventions.

### i18n

- New namespace: `workspaceSettings.*` (e.g. `workspaceSettings.title`, `workspaceSettings.identity.name.label`, `workspaceSettings.dangerZone.deleteDisabled.helper`, `workspaceSettings.errors.slugTaken`).
- No runtime locale switching is introduced.
- Reused namespaces include `common.*` (Cancel) and `errors.*` (generic mutation failure).

## Test Plan

Backend test coverage is already provided by 0001's `updateWorkspace` integration tests. The dashboard test surface is minimal and critical per [operating-manual.md §13](../dev/operating-manual.md) and the dashboard testing rules in [`apps/dashboard/CLAUDE.md`](../../apps/dashboard/CLAUDE.md): use Vitest `*.test.ts` for pure logic, hooks, decision helpers, and error mapping co-located beside the helper. Do not add `*.test.tsx`, React Testing Library, jsdom, route integration tests, or MSW unless the dashboard testing convention changes. Destructive-safety and read-only/security gating are verified manually via the preview workflow against the acceptance criteria below.

- **Dashboard unit (Vitest, pure logic)** — co-located beside the helper as `*.test.ts` (e.g. `apps/dashboard/src/modules/workspaces/settings/lib/*.test.ts`):
  - Autosave decision/payload computation: a field with the same trimmed value as the saved record does not queue autosave; a valid changed field returns the single-field `updateWorkspace` payload.
  - Error mapping: `workspace_slug_taken`, `workspace_slug_invalid`, `workspace_slug_reserved` → field-error keys; unknown → generic destructive toast key.
- **Backend (already covered in 0001):**
  - Name change records `workspace.updated` with metadata `{ "name": { "from": "...", "to": "..." } }`. No `workspace.created` or other types fire.

All rendered behaviors — visual fidelity against the design, autosave states, slug confirmation dialog open / cancel / confirm flow, Time & region behavior per [0016-workspace-default-preferences.md](0016-workspace-default-preferences.md), Danger zone destructive safety, read-only state for viewers without `workspace.update`, logo attach / replace / remove — are verified manually via the preview workflow against the acceptance criteria below.

Backend integration tests in `apps/api/src/modules/workspaces/workspace/resolvers.integration.test.ts` cover validation, permission denial, slug uniqueness, and activity write per [0001-core-foundation.md §Test Plan](0001-core-foundation.md). No new backend tests are required by this spec.

### Acceptance Criteria

1. Settings page renders at `/:workspaceSlug/settings` behind the workspace boundary from 0002.
2. A member with `workspace.update` can rename the workspace via autosave on blur or Enter; the change persists and a `workspace.updated` activity row is created with the `{field:{from,to}}` metadata shape.
3. A member with `workspace.update` can change the slug via autosave after confirming the destructive-URL warning; the route replaces to the new slug; existing invitation links remain valid.
4. A member with `workspace.update` can attach, replace, and remove the workspace logo through 0004's flow; `workspaces.logo_file_id` reflects the change.
5. A member without `workspace.update` sees inputs as read-only, no Save button, no sticky save footer, and Danger zone rows governed by their owning specs.
6. The Time & region section follows [0016-workspace-default-preferences.md](0016-workspace-default-preferences.md): editable for users with `workspace.update`, read-only for users without it, and announced correctly to assistive technology.
7. The Danger zone "Deactivate workspace..." action follows
   [0015-workspace-deactivation-and-deletion.md](0015-workspace-deactivation-and-deletion.md):
   Owner-only, single typed-name confirmation, reversible, and no
   hard-delete promise.
8. Slug collision returns a field-level error; slug invalid format returns a field-level error; unknown errors surface a generic toast.
9. Activity metadata for `workspace.updated` never contains raw tokens, hashes, storage keys, URLs, or file content.
10. New copy is localized under `workspaceSettings.*` in `@runsheet/i18n`.
11. In-scope page layout, spacing, density, typography, and control treatment match `docs/designs/workspace/settings.png` unless an intentional spec difference is documented in the implementation handoff.

## Open Questions

The following are deferred. Each is acceptable to defer for task generation; the spec is stable without them.

- **First month of fiscal year.** Deferred pending a reporting-domain decision. Workspace default timezone and start of week are resolved via [0016-workspace-default-preferences.md](0016-workspace-default-preferences.md).
- **Workspace hard delete.** Hard deletion, billing termination, data
  retention, and destructive cleanup remain future work outside this
  spec. The reversible deactivation flow is owned by
  [0015-workspace-deactivation-and-deletion.md](0015-workspace-deactivation-and-deletion.md).
- **Additional settings sub-routes.** Future settings (billing, integrations, security) will land as new children under the `/:workspaceSlug/settings` layout introduced here. The Workspace identity page may move to `/:workspaceSlug/settings/workspace` if the index slot is reused for a settings overview; out of scope for this spec.

## Rollout/Migration Notes

- **Dependency on 0004**: the logo upload section depends on the file flow defined in [0004-files-and-media.md](0004-files-and-media.md) and the `Workspace.logo: File` SDL field. If this spec is implemented before 0004 ships, the Identity section renders the logo placeholder copy ("Logo uploads coming soon") and the rest of the page ships unaffected.
- **Independent of 0006 and 0007**: this spec can ship in parallel with the members and roles specs.
- **No migrations**: no schema changes.
- **i18n keys**: add the `workspaceSettings.*` namespace to `packages/i18n/src/locales/en/` (and any active locales) in the implementation task; key list is enumerated by the implementation, not by this spec.
- **No feature flag is required** for this spec.
