# 09a. DataTable generic virtualization (packages/ui)

Status: **not started**

## Spec Section

[0029 §UI Notes](../../specs/0029-attendees-custom-field-values-and-basic-item-assignment.md)
(virtualized list; generic DataTable capability).

## Goal

Add **generic, opt-in virtualization** to the shared `DataTable` so any high-volume
screen (attendees now; orders / activity / check-in / reports later) can render
thousands of loaded rows without mounting them all — implemented in
`packages/ui/src/data-table/`, not in any feature module.

## Dependencies

- Existing `DataTable` (`packages/ui/src/data-table/`). Gates 09b, 10.

## Scope

- Add **`@tanstack/react-virtual`** to `packages/ui/package.json`.
- Add an optional `virtualization` config to the DataTable instance/options
  (`lib/types.ts`): `enabled: boolean`, `estimateRowHeight`,
  `estimateGroupHeaderHeight`, `overscan`, `getRowKey`, `scrollContainerRef?` (else an
  internally-managed scroll container).
- Wire that config to TanStack Virtual's React API deliberately: stable scroll element
  via `getScrollElement`, row/header size estimates via `estimateSize`, `overscan`,
  `enabled` for SSR/test-safe fallback behavior, stable flattened-item keys via
  `getItemKey`, and `measureElement` for dynamic row vs group-header heights.
- Introduce an internal **flattened render model** consumed by the virtualizer —
  `{ type: "row"; row; groupKey? }` now (and `{ type: "group"; … }` once 09b lands).
  Rewrite `components/generated-table.tsx` so the virtualizer renders the flattened
  model rather than mapping raw `rows`. Non-virtualized mode keeps current behavior.
- **Variable item heights** (rows vs group headers) via measurement; **SSR/test-safe**
  (no DOM measurement at module load; keep hook usage stable and disable observers /
  fall back when no scroll element exists). Reset measurement cache + scroll **only**
  when the data/filter identity changes. **Never** use array index as the virtual key —
  always derive `getItemKey` from the flattened item's row id or group key.
- **Composes with paginated loading:** DataTable renders only the currently loaded
  flattened model and stays **data-source agnostic** (no GraphQL, cursors, or feature
  pagination). Expose an optional "approaching end of loaded range" signal/callback the
  consumer can use to load more; DataTable never fetches.
- Extract defaults (row height, group-header height, overscan) to a new
  `packages/ui/src/data-table/lib/constants.ts`; shared types to `lib/types.ts`. Export
  new public types from `index.ts`.

## Non-scope

- Grouping config and flattening of groups (Task 09b).
- Attendee wiring, GraphQL, status semantics, drawer/route, i18n (Task 10).

## Implementation Notes

- **Boundary:** DataTable owns virtualization, flattening, and row-identity mechanics; it
  does **not** own data fetching, GraphQL cursors, route updates, drawer state, i18n
  lookup, status semantics, or permissions — those stay in the consuming module.
- Keep files small and strictly typed; **no `any`**, no non-null assertions (biome).
- Preserve the existing density (36px attendee rows) and `card`/`full` variants.

## Likely Files / Modules

- `packages/ui/src/data-table/components/generated-table.tsx` (virtualized render path).
- `packages/ui/src/data-table/lib/types.ts`, new `lib/constants.ts`.
- `packages/ui/src/data-table/hooks/use-data-table.ts`, `index.ts`,
  `packages/ui/package.json`.

## Acceptance Criteria

- [ ] `@tanstack/react-virtual` added to `packages/ui`.
- [ ] Optional `virtualization` config present; enabling it renders only visible items
      from a flattened model; disabled mode unchanged.
- [ ] TanStack Virtual options are wired with a stable scroll element, `estimateSize`,
      `overscan`, `enabled`, `getItemKey`, and `measureElement`; variable heights are
      handled; SSR/jsdom safe; measurement cache + scroll reset only on data/filter
      change; keys are stable ids, never indexes.
- [ ] Data-source agnostic; optional load-more signal exposed; defaults in
      `constants.ts`, types in `types.ts`; no `any`.

## Test Expectations

- [ ] Covered in Task 15: flattening render model, virtual-item key stability,
      load-more preserves scroll/active/drawer state. Add real package-level
      DataTable tests or Storybook interaction tests; the current no-op
      `@runsheet/ui` test script must not be treated as coverage.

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

- Task 09b adds grouping on top of this flattened model; Task 10 wires attendees.
