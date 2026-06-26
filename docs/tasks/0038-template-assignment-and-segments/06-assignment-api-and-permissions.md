# 06. Assignment API and permissions (0038A)

## Objective

Expose assignment management over GraphQL — `setTemplateAssignment`, `clearTemplateAssignment`, and a
per-event/type list — gated by the existing `event.templates.manage` permission, with
`template.assignment_set` / `template.assignment_cleared` activity. No order/partner targets. This is the
**replacement interface** for the removed `Guestlist.briefingTemplateId` field (removal owned by task 04).

## Scope

1. SDL: `AssignmentMode` enum, `SetTemplateAssignmentInput`, mutations + list query.
2. Resolvers gated by `event.templates.manage`; mapper; activity recording.
3. Codegen (future implementation step; not run during task authoring).

## Files likely touched

- `apps/api/schema/template-assignment.schema.graphql` (new SDL).
- `apps/api/src/modules/templates/…` resolvers + mapper + activity recorder.
- Generated: `apps/api/generated/**`, `apps/dashboard/graphql-env.d.ts` (via `pnpm codegen` — **never hand-edited**).

## Implementation steps

1. **SDL:** `enum AssignmentMode { USE_TEMPLATE DISABLED }`; `input SetTemplateAssignmentInput { templateType: TemplateType!, guestlistId: ID, segmentId: ID, templateId: ID }` (mode inferred: `templateId` present → `use_template`, explicit disable → `disabled`); `setTemplateAssignment(eventId: ID!, input: SetTemplateAssignmentInput!)`, `clearTemplateAssignment(eventId: ID!, templateType: TemplateType!, guestlistId: ID, segmentId: ID)`, `templateAssignments(eventId: ID!, templateType: TemplateType!): [TemplateAssignment!]!`.
2. **Resolvers:** `requireAuth` + `requireEventPermission(ctx, { workspaceId, eventId, requiredKey:'event.templates.manage' })`; validate same-event + `briefing_page` + `active` (the same checks the old `assertSelectableBriefingTemplate` performed, now applied to the assignment write); upsert/delete via the repo.
3. **Activity:** `template.assignment_set` (metadata `{template_type, guestlist_id?, segment_id?, mode, template_id?}`), `template.assignment_cleared`; target `event`/`guestlist`; **no secrets**.
4. Run `pnpm codegen` (future implementation step); never hand-edit generated files.

## Acceptance criteria

- [ ] `set`/`clear`/list mutations + query gated by `event.templates.manage` (no new permission family; `event.templates.view` does not exist).
- [ ] `segmentId` accepted in SDL but **rejected/ignored** until 0038C (no segment behavior in 0038A).
- [ ] Activity strings recorded with non-secret metadata.
- [ ] `codegen:check` clean; generated files not hand-edited.
- [ ] No order/partner target in the input or table.

## Tests

- Covered in task 08 (integration: permission enforcement, set/clear/list, activity; negative: cross-workspace/cross-event).

## Dependencies

- **Depends on:** 02, 03. **Blocks:** 07, 08.

## Non-goals

- Segment CRUD mutations (0038B, task 10); attendee `segmentId` input (0038C).
- Order/partner assignment targets.

## Safety checks

- Backend permission check is **mandatory** on every mutation/query (`event.templates.manage`).
- Workspace isolation enforced; cross-workspace rows never resolved.
- No `access_key`/secret in activity metadata; no order/partner targets; no `briefing_pages`.
- Never hand-edit generated GraphQL artifacts — regenerate with `pnpm codegen`.
