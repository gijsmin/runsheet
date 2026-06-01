# Storybook component checklist

Every reusable UI component should have stories for the states that apply. This list is the reference used during `/ui-component-audit` runs (see [`.claude/skills/ui-component-audit/SKILL.md`](../.claude/skills/ui-component-audit/SKILL.md)).

Tokens, anti-patterns, and folder taxonomy live in [`packages/ui/CLAUDE.md`](../packages/ui/CLAUDE.md) and [`docs/designs/design-system.md`](designs/design-system.md). This checklist only covers **which states to expect**, not how to style them.

## Recommended states (any component)

- Default
- Mobile or responsive layout (validate at 320 / 414 / 768 / 1024 / 1440 — match the named viewports in `apps/dashboard/.storybook/preview.tsx`)
- Long content
- Empty
- Loading
- Error
- Disabled
- Focused
- With icon
- Without optional content
- Dense layout
- Dark mode (toggle via the theme switcher; both themes ship from `packages/ui/src/styles.css`)
- Interactive behavior via `play`, if applicable

## Form components

- Default
- With label
- With description
- Required
- Invalid (error message rendered)
- Disabled
- Readonly, if supported
- Long value
- Mobile width

Field assembly notes live in [`packages/ui/src/components/ui/field.tsx`](../packages/ui/src/components/ui/field.tsx) and [`label.tsx`](../packages/ui/src/components/ui/label.tsx).

## Data-display components

- Default
- Empty
- Loading
- Error
- Long text
- Many rows / items
- Narrow container
- With actions
- Mobile layout

Status-bearing primitives must also cover the seven lifecycle states surfaced by `StatusCircle` (`invited` / `submitted` / `pending` / `approved` / `issued` / `checked-in` / `declined`).

## Layout components

- Default
- Nested content
- Long content
- Narrow viewport
- Overflow behavior
- Keyboard / focus behavior

## Notes

- Stories live colocated with the component file (e.g., `packages/ui/src/components/feedback/alert-message.tsx` + `alert-message.stories.tsx`).
- Story titles follow the canonical sort order in [`apps/dashboard/.storybook/preview.tsx`](../apps/dashboard/.storybook/preview.tsx): `UI > [Feedback, Forms, Data Display, Layout]` for primitives, then `Dashboard > [...]`.
- Do not introduce `*.test.tsx`, jsdom, or React Testing Library to cover these states in the dashboard. Storybook stories + `@storybook/addon-vitest` are the sanctioned component-test surface ([`apps/dashboard/CLAUDE.md`](../apps/dashboard/CLAUDE.md)).
