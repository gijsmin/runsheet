# 09b. DataTable generic grouping (packages/ui)

Status: **not started**

## Spec Section

[0029 §UI Notes](../../specs/0029-attendees-custom-field-values-and-basic-item-assignment.md)
(grouped rows, collapsible status sections; generic DataTable capability).

## Goal

Add **generic, opt-in row grouping** to the shared `DataTable` — section headers with
counts, collapsible groups, and rows rendered under their group — built on the 09a
flattened/virtualized model and **domain-agnostic** (no attendee-status knowledge).

## Dependencies

- 09a (virtualization + flattened render model). Gates 10.

## Scope

- Add an optional `grouping` config to the instance/options (`lib/types.ts`):
  `enabled: boolean`, `getGroupKey(row)`, `groups`/`groupOrder`,
  `getGroupLabel(groupKey)`, `getGroupMeta(groupKey)`, `renderGroupHeader`,
  `collapsible: boolean`, `defaultExpanded`, and controlled/uncontrolled
  expanded-group state.
- Domain-neutral group metadata (consumer may override the header via
  `renderGroupHeader`; otherwise DataTable renders a default header from this metadata):
  ```ts
  type DataTableGroupMeta = {
    count?: number;
    tone?: DataTableGroupTone;
    icon?: React.ReactNode;
    action?: React.ReactNode;
  };
  ```
- Flatten grouped rows into the render model feeding the 09a virtualizer:
  `{ type: "group"; groupKey; count; isExpanded }` and `{ type: "row"; row; groupKey }`.
  **Collapsing a group removes its child rows from the flattened model.** Wire the
  existing `components/data-table-group.tsx` `Group`/`GroupHeader` (status-tinted `tone`)
  for rendering.
- **Grouped vs user sort:** group order applies first; any user-selected sort applies
  inside each group, with `id` as the final tie-breaker.
- **Accessibility:** collapsible group headers are keyboard-operable, expose
  `aria-expanded`, carry an accessible label built from the provided group label, and do
  not move focus unexpectedly on toggle.
- Selection / hover / active-row / drawer-open state remain keyed on **real row ids**,
  never virtual indexes or group positions. Export new public types from `index.ts`.

## Non-scope

- Server-side counts (Task 06a supplies them; DataTable just renders the provided
  `count`). Attendee status labels/icons/colors and i18n (Task 10 passes them as props).
- Data fetching, GraphQL, routes, drawer state (consuming module).

## Implementation Notes

- **Boundary:** DataTable must not know about attendee statuses; labels, icons, colors,
  and counts arrive via config/props (honoring the `packages/ui` no-i18n / no-gql
  import boundary — copy is always a prop).
- Keep files small and strictly typed; **no `any`**.

## Likely Files / Modules

- `packages/ui/src/data-table/components/generated-table.tsx` (grouped flattening +
  header rows), `components/data-table-group.tsx` (header rendering).
- `packages/ui/src/data-table/lib/types.ts`, `hooks/use-data-table.ts`, `index.ts`.

## Acceptance Criteria

- [ ] Optional `grouping` config present; enabling it flattens rows into group + row
      items rendered through the 09a virtualizer.
- [ ] Collapsing a group removes its child rows from the flattened model; expand
      restores them; expanded state controllable + uncontrolled.
- [ ] `DataTableGroupMeta` drives a default header; `renderGroupHeader` can override.
- [ ] Group headers are keyboard-operable with `aria-expanded` + accessible label; no
      focus jump on toggle.
- [ ] Domain-agnostic (no status semantics); ids—not indexes—drive identity; no `any`.

## Test Expectations

- [ ] Covered in Task 15: grouped flattening, collapse/expand child-row presence,
      group-header a11y, key stability. Add real package-level DataTable tests or
      Storybook interaction tests; the current no-op `@runsheet/ui` test script must
      not be treated as coverage.

## Validation

- [ ] `pnpm --filter @runsheet/ui typecheck`
- [ ] `pnpm --filter @runsheet/ui test` after replacing/augmenting the current no-op
      script with real DataTable coverage, or an explicitly recorded Storybook test
      command that exercises the package-level DataTable stories.
- [ ] `pnpm lint`

## Permission / Security Notes

- None (presentational UI primitive).

## Activity Logging Notes

- None.

## Handoff Notes

- Task 10 supplies attendee grouping config (group by status; order; labels/icons; per-
  group `groupCounts`) and renders this in the event shell.
