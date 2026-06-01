---
name: ui-component-audit
description: Audit and improve a React UI component in this repo using Storybook MCP and Playwright MCP. Use when asked to improve component design, responsiveness, alignment, spacing, typography, mobile behavior, visual consistency, or per-state polish (loading, empty, disabled, error). Defaults to scoped fixes — no API or behavior changes without explicit approval.
---

Use this skill to drive Storybook-based component audits in the Runsheet monorepo. Storybook lives in `apps/dashboard/.storybook/` and serves both dashboard surfaces (`apps/dashboard/src/**`) and reusable primitives (`packages/ui/src/components/{feedback,forms,data-display,layout}/**`).

## Prerequisites

- Storybook dev must be running for the Storybook MCP to respond:
  - `pnpm --filter @runsheet/dashboard storybook` (port 6006)
- MCP endpoints registered in `.mcp.json`:
  - `storybook` → `http://localhost:6006/mcp` (HTTP)
  - `playwright` → `npx @playwright/mcp@latest` (stdio)
- Read first, every time:
  - `packages/ui/CLAUDE.md` — token map + anti-patterns
  - `apps/dashboard/CLAUDE.md` — dashboard UI section
  - `docs/designs/design-system.md` — v2.5 canonical spec

## Process

1. **Locate** the target component file and its colocated `*.stories.tsx`. Read both. Read the closest CLAUDE.md (`packages/ui/CLAUDE.md` for primitives, `apps/dashboard/CLAUDE.md` for dashboard).
2. **Inspect via Storybook MCP**: list the component's stories, their args, docs, and any interaction tests.
3. **Open via Playwright MCP**: navigate to the relevant story URLs in the running Storybook (e.g. `http://localhost:6006/?path=/story/<storyId>`).
4. **Walk five viewport widths** for each relevant story — match the values defined in `apps/dashboard/.storybook/preview.tsx`:
   - 320 (Mobile 320)
   - 414 (Mobile 414)
   - 768 (Tablet 768)
   - 1024 (Desktop 1024)
   - 1440 (Desktop 1440)
5. **Check at each width**:
   - horizontal overflow
   - alignment of icons, labels, inputs, buttons
   - spacing (Tailwind tokens, not arbitrary `px` values)
   - font sizes (Inter body, JetBrains Mono for IDs / `kbd` / activity timestamps)
   - visual hierarchy and text contrast
   - wrapping / truncation
   - touch target sizes (≥ 36px for primary actions, matches the v2.5 row height)
   - focus state visibility
   - disabled state clarity
   - loading / empty / error layouts
   - dark mode (toggle the `dark` class on `<html>` via theme switcher; check both themes)
6. **Fix only concrete issues** observed in the inspection. Prefer:
   - shadcn-named utilities (`bg-background`, `text-foreground`, `border-border`)
   - v2.5-only utilities (`text-text-1..4`, `bg-status-*`, `bg-sb-*`, `bg-brand-soft`) only when the operator-app concept has no shadcn counterpart
   - existing UI primitives (`packages/ui/src/components/**`) over new ones
7. **Preserve the public API** unless the user explicitly approves an API change. Do not remove props, rename exports, or change return types.
8. **Add or update stories** when a missing state blocks proper validation. Match the repo story style (CSF3, named exports, `meta.args`).
9. **Keep TypeScript strict**. No `any`. No casts unless unavoidable and justified inline.
10. **Never introduce `*.test.tsx`, jsdom, React Testing Library, MSW-in-test, or route integration tests in the dashboard** (`apps/dashboard/CLAUDE.md` test policy). Story states are the sanctioned component-testing surface here.
11. **Never let `packages/ui` import** from dashboard, router (`@tanstack/react-router`), GraphQL (`urql`, `gql.tada`, generated types), or `@runsheet/i18n`. Copy is a prop.

## Validation commands

Run only what applies to the changes you made.

```bash
# TypeScript across the dashboard (covers all consumed components)
pnpm --filter @runsheet/dashboard typecheck

# Biome lint over the repo (Storybook boundary check runs here too)
pnpm lint

# Storybook tests in the browser (Vitest + Playwright)
pnpm --filter @runsheet/dashboard storybook:test

# Storybook static build — proves the addon graph still resolves
pnpm --filter @runsheet/dashboard storybook:build

# Fast verify (workspace typecheck + lint)
pnpm verify:fast

# Agent/skill parity check (only if you touched .claude/agents/ or .codex/agents/)
pnpm ai:check
```

## Report at the end

- Components checked
- Stories inspected (by storyId)
- Viewport widths walked
- Issues found
- Fixes applied (file paths + a one-line description each)
- Commands run + pass/fail
- Stories added or updated
- Anything skipped or deferred, with the reason
- Remaining risks or manual-review points

## See also

- `docs/storybook-component-checklist.md` — which states to expect per component family
- `.claude/prompts/ui-component-audit.md` — copy-into-chat prompt template
