# Attendee Remarks redesign + workspace-member title

> The feature was subsequently renamed from "Notes" to **Remarks** (entity
> `AttendeeRemark`, table `attendee_remarks`, permissions `attendee.remarks.*`,
> mutations `createAttendeeRemark` / `updateAttendeeRemark` /
> `deleteAttendeeRemark`, tab + section title "Remarks"). Older "Notes" wording
> below and in the spec slug is the original as-built record; "Remarks" is the
> canonical visible label. See `docs/domains/attendees.md` § Remark.

## Status

shipped

Shipped via WP-17 (Verified 2026-06-18): the dashboard `notes`→`remarks` rename is
complete end-to-end (visible labels, view-model identifiers, URL segment, hooks,
helpers, permission constants) with the pre-rename `/notes` URL kept as a documented
read-only parse alias; the same-day remark timestamp ships in the event timezone.

## Context

The attendee detail drawer already has a working internal Notes tab (spec 0029):
DB table `attendee_notes`, the `addAttendeeNote` / `updateAttendeeNote` /
`deleteAttendeeNote` mutations, and a backend `attendee.remarks.view` /
`attendee.remarks.manage` permission gate at the note field resolver. New visual
designs (`docs/designs/attendees/notes/*.png`) rename the tab to "Notes /
Remarks" and add a richer, internal-only presentation: a lock-badged header with
a note count, a composer with a "Visible to your team only" footer, and author
cards showing an avatar, name, **team/title**, timestamp, an "Edited" pill, and a
"Show more" clamp for long bodies.

The author team/title has no home in the data model today — workspace members
only carry an RBAC role (Admin/Editor/Owner), which is the wrong semantics for
the design's "Production" / "Credentials" labels. This spec adds a real
free-text **title** to workspace memberships and surfaces it on notes.

## Goals

- Redesign the attendee Notes / Remarks tab to match the five PNG references
  (list, empty, read-only, inline-edit, long-list).
- Add an optional free-text workspace-member `title`, editable in member
  settings, surfaced read-only as the note author's team.
- Keep notes strictly internal-only across every surface.

## Non-Goals / Out of Scope

- The per-note related-attendee pill shown in some PNGs (deferred).
- A dedicated activity type for member-title changes (no existing type fits;
  not invented here).
- Localizing the timestamp formatter beyond the existing English-only behavior.

## Domain Docs Consulted

- `docs/domains/attendees.md` (Internal Note, internal-only invariant)
- `docs/domains/users-roles-and-permissions.md` (Workspace Membership)

## Decisions Applied

- "Internal notes are not visible to portal users by default."
  (`docs/domains/attendees.md`) — exclusion reaffirmed; no new surface renders
  notes.
- Workspace membership gains a display-only `title`; it is not a permission
  (`docs/domains/users-roles-and-permissions.md` §Workspace Membership).

## Data Model Changes

- `workspace_memberships.title varchar(80)` nullable, no default. Migration via
  `pnpm db:generate` (`0003_*`). No backfill (null = unset).

## API or Handler Changes

- `WorkspaceMember.title: String` (default-resolved from the membership parent).
- `updateWorkspaceMember(memberId, input: { title: String })` mutation —
  trims, max 80, `""` clears to null; authorized by `workspace.members.update`;
  workspace derived from the loaded membership (cross-workspace → FORBIDDEN).
- `AttendeeNote.createdByTitle: String` — field resolver loads the author's
  membership in the note's workspace via
  `ctx.loaders.workspaceMembershipByUserAndWorkspace` and returns its title.
  Inherits the existing `attendee.remarks.view` gate.

## Permissions

- `workspace.members.update` (workspace-scoped) — set/clear member title.
- `attendee.remarks.view` / `attendee.remarks.manage` (event-scoped) — unchanged;
  still gate note read and add/edit/delete.

## Activity Log

None added. Member-title changes are non-sensitive display metadata and no
existing member activity type covers a generic update (documented gap).

## Validation Rules

- Member title: trimmed, ≤ 80 chars; `null`/`""` clears. `updateWorkspaceMember`
  requires the `title` field to be present.

## UI Notes

- Visible product label is "Remarks" (tab + section title), matching the
  view-model identifiers and API vocabulary after the WP-17 rename. The pre-rename
  `/notes` URL segment is kept as a documented read-only parse alias (shared links
  still open the Remarks tab). The create-attendee "Internal note" composer keeps
  its distinct `note` copy (it maps to a remark on submit).
- Tab "Notes" carries an internal-only lock indicator + count.
- Section header: "Internal Notes" + lock "Internal only" badge; right-aligned
  count ("3 notes" / "1 note" / "No notes"). View-only viewers see an inline
  notice "You have read-only access to internal notes." instead of the composer.
- Composer (managers): textarea + "Visible to your team only" footer, Cancel +
  Add note (disabled while empty); collapsed behind "Add the first note" when the
  list is empty.
- Note card: avatar + name + title, timestamp ("Today · HH:mm" same-day),
  "Edited" pill, body with a 3-line "Show more" clamp; edit reveals on
  hover/focus and opens an inline Delete (confirmed) · Cancel · Save footer.
- Member settings: a "Title" field in the member details tab gated by
  `workspace.members.update`.
- Tab-without-view-permission keeps the existing access-limited body (not hidden).

## Test Plan

- Unit (`*.test.ts`): `formatNoteTimestamp` Today/dated/label; member title
  validation schema (trim, max 80, nullable, required field).
- Integration (`*.integration.test.ts`): `updateWorkspaceMember` set/clear,
  over-length INVALID_INPUT, `workspace.members.update` FORBIDDEN, cross-workspace
  FORBIDDEN; `AttendeeNote.createdByTitle` resolves the author title and is null
  until set.
- Storybook: `AttendeeNotesTab` stories Default / Empty / ReadOnly / InlineEdit /
  LongList with play assertions; existing drawer + member list stories updated
  for the new fields.

## Open Questions

None.

## Rollout/Migration Notes

Additive column, no backfill. `pnpm db:generate` + `pnpm codegen` regenerate the
migration and types.
