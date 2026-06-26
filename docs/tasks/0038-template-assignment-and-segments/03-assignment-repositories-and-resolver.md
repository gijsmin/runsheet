# 03. Assignment repositories and generic resolver (0038A)

## Objective

Implement the workspace-scoped `template_assignments` repository methods and the **generic
`resolveTemplate`** precedence resolver. The resolver is the new engine the briefing seam (05) will
delegate to; **event-default is excluded by default** so briefing exposure cannot regress.

## Scope

1. Repo methods: `findAssignmentBySlot`, `listAssignmentsForEventType`, batched resolve, upsert-by-slot (incl. `disabled`), delete — all workspace-scoped.
2. `resolveTemplate(repos, ctx)` precedence + usable-check + `disabled` stop + `includeEventDefault` (default `false`) + resolution-source value. **No legacy fallback** — `template_assignments` is the only source.

## Files likely touched

- `packages/database/src/repositories/template-assignments/{read,write}.ts` (+ types).
- `apps/api/src/modules/templates/resolve/resolve-template.ts` (new generic resolver helper).

## Implementation steps

1. **Repo (read):** `findAssignmentBySlot({ workspaceId, eventId, templateType, guestlistId, segmentId })`; `listAssignmentsForEventType({ workspaceId, eventId, templateType })`; a batched variant for lists. Every query filters by `workspace_id` **and** `event_id`.
2. **Repo (write):** `upsertAssignmentBySlot` (set template or `disabled`), `deleteAssignmentBySlot` — slot-keyed, idempotent.
3. **Resolver** (`apps/api/src/modules/templates/resolve/resolve-template.ts`): build the ordered slot list from `ctx` (guestlist+segment [0038C] → guestlist → event-default *only if `includeEventDefault`*); for each slot, fetch the assignment; `mode='disabled'` → return `{ template:null, source:'disabled' }` (no fall-through); load template and **usable-check** (`!deleted && status==='active' && type===templateType && event_id===eventId && workspace_id===workspaceId`) else log `unusable_assignment_fallthrough` and continue; on no match → `{ null, source:'none' }` (**no legacy fallback**; never reads `briefing_template_id`).
4. **Signature:** `resolveTemplate(repos, { workspaceId, eventId, templateType, guestlistId, segmentId?, includeEventDefault = false })`. `segmentId` + the segment slot are wired in **0038C** (task 11) — leave the param accepted-but-unused or omit until then.

## Acceptance criteria

- [ ] Returns the **most-specific usable** template; `disabled` stops resolution without fall-through.
- [ ] Falls through archived/deleted/wrong-type/cross-event/cross-workspace templates (logs `unusable_assignment_fallthrough`).
- [ ] `includeEventDefault` **defaults to `false`**; omitting it excludes the event-default slot.
- [ ] All reads are workspace-scoped — **cross-workspace and cross-event rows are never returned**.
- [ ] Resolution source is reported (`segment|guestlist|event_default|disabled|unusable_assignment_fallthrough|none`); **no `legacy_column`**; no secrets logged.

## Tests

- Covered in task 08 (unit: precedence/fall-through/`disabled` matrix, includeEventDefault default; integration: workspace isolation).

## Dependencies

- **Depends on:** 02. **Blocks:** 04, 05, 06, 08.

## Non-goals

- The seam swap (05) and GraphQL (06).
- The segment slot / `segmentId` use (0038C, task 11).

## Safety checks

- **Event-default excluded by default** (`includeEventDefault=false`); no env/config flips it on.
- Workspace isolation enforced on every query; usable-check includes `event_id` + `workspace_id`.
- **No legacy fallback / no `legacy_column`** — the resolver reads `template_assignments` only and never `briefing_template_id`.
- No service/facade/DI layer — a repo-backed helper only.
