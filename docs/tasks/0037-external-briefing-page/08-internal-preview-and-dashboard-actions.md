# 08. Internal preview and dashboard actions

> **Update (`2026-06-26`):** this task is **deferred and not implemented.** The template renderer was
> un-shared into `apps/external` (no longer a shared `@runsheet/ui` module — see the
> [spec Approval Record](../../specs/0037-external-briefing-page.md)), so a future dashboard preview would
> need its **own** renderer or a re-share of the app-local one. References to "the shared renderer" below
> predate that change.
>
> **Update (`2026-07-06`):** the React renderer is re-shared as
> `@runsheet/template-renderer/react`; the dashboard preview dialog should use
> that shared renderer rather than a compact fork.

## Objective

Give authorized members an internal way to preview a briefing and to issue/regenerate briefing links from
the attendee detail page, using the **same backend render path** as the public app and the shared
`@runsheet/template-renderer/react` renderer, gated by new event-scoped permissions.

## Source files & docs

- Render path: `apps/api/src/modules/briefing/render/` (task 04). Shared renderer: the module from
  task 07 (decision I).
- Attendee detail page (dashboard): `apps/dashboard/src/modules/attendees/` /
  `apps/dashboard/.../attendee-detail-page/` (the live attendee-detail family; see the attendee-detail
  memory note). Guestlist settings (briefing template selector) from 0031/0026.
- Permissions: register `attendee.briefing.view` / `attendee.briefing.manage` in
  [`packages/validation/src/operational-event-permissions.ts`](../../../packages/validation/src/operational-event-permissions.ts)
  (+ its `.test.ts`) and
  [`packages/auth/src/permissions/permissions.constants.ts`](../../../packages/auth/src/permissions/permissions.constants.ts);
  dashboard copy/visibility in [`apps/dashboard/src/lib/permissions.ts`](../../../apps/dashboard/src/lib/permissions.ts)
  and `apps/dashboard/src/modules/workspaces/roles/lib/permission-copy.ts`.
- Issuance/regenerate helpers from task 02; GraphQL module pattern from
  `apps/api/src/modules/attendees/`.
- Design (the "Briefing access" area + preview parity): [`briefing.png`](../../designs/external/briefing/briefing.png),
  [`briefing.mobile.png`](../../designs/external/briefing/briefing.mobile.png).
- Spec §"Permissions", §"UI Notes", §"User Flows" (2, 4), §"API or Handler Changes" (2, 3).

## Scope

1. **Permissions:** register two new **event-scoped** keys — `attendee.briefing.view` (preview) and
   `attendee.briefing.manage` (generate/regenerate) — in the permission constants + operational-event
   permissions (+ test) and surface their copy in the dashboard role UI. Template CRUD continues to use
   the existing `event.templates.manage`. **Do not** reference a non-existent `event.templates.view`.
2. **Internal preview query** (`attendee.briefing.view`): resolve + render via the **same** task-04
   path (no code required), returning the same resolved model, rendered with the **same shared
   renderer** (task 07) so preview and the public page are visually identical. Label it clearly as an
   internal preview.
3. **GraphQL mutations** `generateAttendeeAccessKey(attendeeId)` / `regenerateAttendeeAccessKey(attendeeId)`
   (`attendee.briefing.manage`), backed by task 02's helpers: issue (existing attendee) or regenerate,
   return the new briefing link, invalidate prior links, and (task 09) record
   `attendee.access_key_regenerated` on regeneration.
4. **Attendee detail "Briefing access" area:**
   - Status: **link active** vs **not published yet** (the latter when the guestlist has no briefing
     template).
   - **Generate / Regenerate briefing link** (`attendee.briefing.manage`): surfaces the briefing link
     (never shown in lists/exports) with an explicit **"this invalidates previous links"** warning.
   - **Preview briefing** (`attendee.briefing.view`).
   - **Last accessed** / **access count** (read from `accessed_at` / `access_count`).
5. **Entry-point gating:** when the guestlist has **no** briefing template, hide/disable the
   generate/preview entry points and show "not published yet" (the code may still be stored, but no
   link is surfaced). Respect the two permissions for visibility.

## Out of scope

- The public endpoint/app (tasks 03/06/07) — preview reuses their renderer but needs no
  access key and no public origin.
- Activity logging internals (task 09) — this task **invokes** regeneration logging via task 02/09 seams.
- Guestlist briefing-template selection UI itself (owned by 0031/0026; here we only react to whether a
  template is set).

## Implementation notes

- **Reuse, don't fork.** The preview must call the same `resolveBriefingTemplateForAttendee` + render
  pipeline (task 04) and the shared `@runsheet/template-renderer/react` renderer. Divergence here would let preview and
  the live page drift.
- **Show-on-generate semantics.** The briefing link returned by generate/regenerate is surfaced once in
  the UI at that moment and is never shown in dashboard lists/exports; the dashboard must not persist it.
  Regenerate carries the invalidation warning before confirming.
- **Permission-aware UI:** use the dashboard permission helpers so buttons are hidden/disabled per
  `attendee.briefing.view` / `.manage`; backend mutations/queries enforce the same keys server-side
  (frontend gating is not the authorization).
- Follow the live attendee-detail component family (see the attendee-detail memory note); place
  "Briefing access" consistently with the existing detail sections.

## Acceptance criteria

- [ ] `attendee.briefing.view` and `attendee.briefing.manage` are registered (constants + operational
      permissions + test) and shown in role copy; no `event.templates.view` is referenced.
- [ ] Internal preview renders the briefing via the same task-04 path +
      `@runsheet/template-renderer/react`, requires `attendee.briefing.view`,
      and needs no access key.
- [ ] `generateAttendeeAccessKey` / `regenerateAttendeeAccessKey` require `attendee.briefing.manage`,
      surface the briefing link, and regenerate invalidates prior links.
- [ ] The "Briefing access" area shows status (active / not published yet), generate/regenerate (with
      invalidation warning, link surfaced at generate time), preview, and last-accessed/access-count.
- [ ] When the guestlist has no briefing template, entry points are hidden/disabled and "not published
      yet" is shown.
- [ ] Backend enforces both permissions server-side (frontend gating is not the authorization).

## Tests

- **Integration (`*.integration.test.ts`, `TEST_DATABASE_URL`):** preview requires
  `attendee.briefing.view`; generate/regenerate require `attendee.briefing.manage`; regenerate returns a
  new link and kills the old; preview output matches the public render for the same attendee;
  permission denial paths.
- **Frontend logic-only (`*.test.ts`):** "Briefing access" state mapping (active / not-published /
  permission-gated), surfaced-link handling, regenerate-warning flow.

## Dependencies & order

- **Depends on:** 04 (render path), 05 (blocks), 07 (template renderer). Uses 02 (issuance helpers) and
  09 (regeneration activity). **Blocks:** 10 (acceptance).
