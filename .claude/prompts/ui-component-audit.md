# UI component audit prompt

Audit and improve the following component using Storybook + Playwright MCP.

Component:

```txt
[COMPONENT_NAME]
```

Scope:

- visual design quality
- responsive behavior
- mobile friendliness
- spacing
- alignment
- font sizes
- wrapping and truncation
- touch targets
- accessibility
- loading, empty, disabled, and error states

Instructions:

1. Read the closest CLAUDE.md (`packages/ui/CLAUDE.md` for primitives, `apps/dashboard/CLAUDE.md` for dashboard surfaces) and `docs/designs/design-system.md`. Honor the v2.5 token vocabulary.
2. Use the Storybook MCP server (`storybook` in `.mcp.json`) to inspect the component stories, docs, and args. Storybook must be running: `pnpm --filter @runsheet/dashboard storybook`.
3. Use the Playwright MCP server (`playwright` in `.mcp.json`) to view each relevant story at 320, 414, 768, 1024, and 1440px widths — these match the named viewports in `apps/dashboard/.storybook/preview.tsx`.
4. Fix concrete visual and responsive issues only.
5. Do not change the public component API unless unavoidable. Surface any required API change before editing.
6. Do not remove existing behavior.
7. Prefer shadcn-named Tailwind utilities; reach for v2.5-only utilities (`text-text-1..4`, `bg-status-*`, `bg-sb-*`, `bg-brand-soft`) only when shadcn's vocabulary doesn't fit.
8. Keep TypeScript strict — no `any`. No new test files (`*.test.tsx` is banned in the dashboard; story states are the test surface).
9. `packages/ui` must not import from dashboard, router, GraphQL, or `@runsheet/i18n`. Copy is a prop.
10. Add or improve stories when required states are missing (`docs/storybook-component-checklist.md`).
11. Run validation commands:
    - `pnpm --filter @runsheet/dashboard typecheck`
    - `pnpm lint`
    - `pnpm --filter @runsheet/dashboard storybook:test`
    - `pnpm --filter @runsheet/dashboard storybook:build`
    - `pnpm verify:fast`
12. Summarize: components checked, stories inspected, fixes (file paths + one-line each), stories added/updated, commands run + pass/fail, deferred items, remaining risks.

See `.claude/skills/ui-component-audit/SKILL.md` for the full workflow contract.
