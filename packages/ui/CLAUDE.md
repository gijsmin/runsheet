# @runsheet/ui — design system guide

Read first when building any UI in this monorepo. Canonical visual reference: [`docs/designs/design-system.md`](../../docs/designs/design-system.md) (Runsheet v2.5, operator app). Tokens & primitives implemented here.

## Two themes, one token surface

| Theme | Source spec | When |
|---|---|---|
| Light | Runsheet v2.5 operator app | Default |
| Dark  | Linear marketing dark | `.dark` class on `<html>` or any ancestor |

Body typography (Inter, 13px, -0.005em letter-spacing) and operator-app density (36px rows, status-first) stay v2.5 in **both** themes. Only colors switch.

## Token map — use shadcn names by default

Every shadcn primitive in `src/components/ui/` reads shadcn's canonical variables. Shared non-shadcn components live one level up in `src/components/`, **categorized into four subfolders** (see [Components folder taxonomy](#components-folder-taxonomy) below). The v2.5 layer drives both. **Prefer shadcn-named utilities** (`bg-background`, `text-foreground`, `border-border`, `bg-primary`, `text-muted-foreground`) — they automatically work in both themes.

| Shadcn var (use this) | Light source | Dark source |
|---|---|---|
| `--background` | `#FFFFFF` | Linear canvas (`--bg`) |
| `--foreground` | v2.5 `--text-1` `#1C1C1D` | Linear ink `#F7F8F8` |
| `--card`, `--popover` | v2.5 `--surface` `#FFFFFF` | Linear surface-1 `#08090C` |
| `--primary` | v2.5 `--brand` `#4F5BC4` | Linear primary darkened for WCAG AA on light app surfaces |
| `--secondary` | v2.5 `--surface-3` `#F7F7F8` | Linear surface-2 `#0E1117` |
| `--muted` | v2.5 `--surface-2` `#FAFAFB` | Linear surface-2 `#0E1117` |
| `--muted-foreground` | v2.5 `--text-2` `#5E5E5E` | Linear ink-subtle `#8A8F98` |
| `--accent` | v2.5 `--brand-soft` `#EBECFB` | Linear surface-3 `#16191F` |
| `--destructive` | v2.5 `--s-red` `#EB5757` | same `#EB5757` |
| `--border`, `--input` | v2.5 `--border-2` rgba(0,0,0,0.09) | Linear hairline `#23252A` |
| `--ring` | v2.5 `--brand` | Linear primary-focus `#5E69D1` |
| `--sidebar*` | v2.5 `--sb-*` | Linear surface-1..3 |

## v2.5-only utilities (no shadcn counterpart)

Reach for these when shadcn's vocabulary doesn't cover the v2.5 concept:

- **Text scale**: `text-text-1` (primary) · `text-text-2` (secondary) · `text-text-3` (tertiary/muted IDs) · `text-text-4` (separators). Maps to v2.5 §5 in light, Linear ink/ink-muted/ink-subtle/ink-tertiary in dark.
- **Border emphasis**: `border-border-1` (row dividers) · `border-border-2` (button outlines, default) · `border-border-3` (vertical guides, active emphasis). Light = rgba alphas; dark = Linear hairlines.
- **Surface tiers**: `bg-bg` · `bg-surface` · `bg-surface-2` · `bg-surface-3` · `bg-hover`. Same idea as shadcn's `--card`/`--muted` but with v2.5's three-tier rhythm.
- **Canvas surface**: `bg-canvas` (`--canvas`) — the surface for content / floating panels (the dashboard `SidebarInset` and the `Workspace*` panes). Currently mirrors `--sidebar-inset` (off-white in light, the page-canvas tone in dark); a dedicated token so the canvas can evolve independently.
- **Sidebar surface ladder**: `bg-sb-bg` · `bg-sb-hover` · `bg-sb-active`. Use when composing custom sidebar nav links — the existing `Sidebar` component already wires these via shadcn's `--sidebar-*`.
- **Brand**: `bg-brand` · `bg-brand-hover` · `bg-brand-soft` · `text-brand-soft-fg`. Same hex as `--primary` but expresses brand intent explicitly.
- **Status (information system)**: `bg-status-{gray,yellow,green,red,orange,purple}` and the soft/fg chip variants (`bg-status-yellow-soft`, `text-status-yellow-fg`, …). Solid hex stable across themes; soft chip variants re-derived for each theme. **Never reuse status colors for non-lifecycle purposes** (v2.5 §8).

## Component catalog

Generic shadcn primitives (`button.tsx`, `card.tsx`, `dialog.tsx`, `input.tsx`, `badge.tsx`, `sidebar.tsx`, `dropdown-menu.tsx`, `popover.tsx`, `sheet.tsx`, `tooltip.tsx`, `avatar.tsx`, `field.tsx`, `label.tsx`, `separator.tsx`, `skeleton.tsx`, `spinner.tsx`, `empty.tsx`, `table.tsx`, `kbd.tsx`) — use as documented by shadcn. They inherit v2.5 visuals from tokens; no additional setup needed.

Restyled / v2.5-specific:

| Component | Use when |
|---|---|
| `AlertMessage` | Shared inline alert for form and action feedback with error, warning, and success tones. |
| `ImagePlaceholder` | Deterministic image fallback surface derived from a stable seed. |
| `Tabs` with `variant="pill"` on `TabsList` | Operator-app subhead tabs (`All · Pending · Approved · …`). Outlined-pill shape per v2.5 §6. The default and `line` variants are still available for non-operator surfaces. |
| `StatusCircle` | Anywhere an attendee's lifecycle state needs to be visible. 7 states: `invited` / `submitted` / `pending` / `approved` / `issued` / `checked-in` / `declined`. Don't substitute icons or color swaps — the fill-the-glass progression is doing real work for scanning. |

For image-or-initials avatars, compose `Avatar`, `AvatarImage`, and
`AvatarFallback` from `src/components/ui/avatar.tsx`. Use `getAvatarInitials`
for initials and `seedToColors(seed)` when the fallback should keep a stable
entity colour.

### Patterns deferred to call sites

These v2.5 visuals are simple enough to compose inline; build them when a real consumer needs one. Each maps to a v2.5 section:

- **Group header** (v2.5 §7) — rounded inset card, status-tinted background, name + count + optional `+` action. Tint classes are pre-shipped: `class="group-head pending|approved|issued|checkedin|declined"` already carries the right background opacity for light and dark. Compose around `<StatusCircle>` for the leading icon.
- **Item label** (v2.5 §7) — outlined pill with a 7px colored dot prefix. Dot colors signal item category: `--s-green` standard/crew, `--brand` VIP, `--s-orange` +1/parking, `--s-purple` sponsor, `--s-red` press. Don't use for lifecycle status — that's `StatusCircle`.
- **Meta pill** (v2.5 §7) — same outlined-pill shape but no dot. For "time since" / timestamp content (`2d`, `14:32`), optional leading icon.
- **Attendee row** (v2.5 §7) — 5-column CSS grid: `22px 62px 16px 1fr auto` (checkbox, ID, status, title, row-end). Row height 36px, `border-b border-border-1`, hover `bg-hover`.

If two views end up building the same one of these, *then* promote it to `src/components/`.

## Anti-patterns (v2.5 §12)

Before adding new components or styles, read these:

- **No avatars in row views.** Removed deliberately in v2.3.
- **No per-row list pill on filtered views.** Adding a "Guests" pill while filtered to Guests is noise.
- **No status in label pills.** Status = StatusCircle. Labels = items.
- **No shadows.** Borders + bg fills carry all layering.
- **No gradients.** Including on brand marks — solid `--brand` only.
- **Row height stays 36px.** Adjust internals to fit; don't pad out.
- **Don't introduce a third surface tier** between `--surface` and `--surface-3`. Three tiers is the ceiling.
- **Don't break the status circle progression.** 25% → 75% → full encodes meaning.
- **Don't switch fonts.** Inter everywhere; JetBrains Mono only for IDs / `kbd` / activity timestamps.

## Components folder taxonomy

`src/components/` is split into four subfolders, matching the canonical Storybook sort order (`UI > [Feedback, Forms, Data Display, Layout]`) and the story-title prefixes used by every component story:

| Subfolder | Used for | Current members |
|---|---|---|
| `feedback/` | alerts, empty/loading/error states, confirmation-like surfaces | `alert-message`, `empty-state-card`, `error-state`, `pending-state` |
| `forms/` | input/form controls that are app-agnostic | `colorpicker`, `datepicker` |
| `data-display/` | badges, status indicators, visual representations, media/display helpers | `image-placeholder`, `payment-card-brand-icon`, `status-badge`, `status-circle` |
| `layout/` | generic panels/sections/layout surfaces | `settings-panel` |
| `ui/` | shadcn primitives, unchanged (flat under `ui/`) | shadcn-generated files |

**Do not introduce a fifth category casually.** If a new component does not fit one of the four, raise it as a structural decision before adding the file. Five is the ceiling unless deliberately revised.

Story files stay colocated with the component they document (e.g. `feedback/alert-message.tsx` and `feedback/alert-message.stories.tsx`). No aggregator `index.ts` is introduced — the exports map in `package.json` is the public surface.

`packages/ui` must not import dashboard code, router (`@tanstack/react-router`), GraphQL (`urql`, `gql.tada`, generated types), or `@runsheet/i18n`. Copy is a prop, not a dependency. Inside `packages/ui/src/**`, import other UI package files **relatively** (`../ui/button`, `../../lib/utils`) — never through `@runsheet/ui/...`. Apps and other packages should still consume the public package path.

## When adding a new component

1. If shadcn already covers it, install via `pnpm --filter @runsheet/ui exec shadcn add <component>` and verify it inherits v2.5 via tokens. Shadcn primitives stay under `src/components/ui/`.
2. If it's v2.5-specific, shared, and not a shadcn primitive, pick the matching subfolder (`feedback`, `forms`, `data-display`, or `layout`) and add it there. Match the existing arrow-function + JSDoc pattern. Export from the file directly (no aggregator index). Add a colocated `.stories.tsx`.
3. Token references inside components prefer shadcn-named utilities (`bg-background`) over v2.5-named (`bg-bg`) unless you need the v2.5 intent — the only reason to reach for v2.5 names is when shadcn's vocabulary doesn't fit the operator-app concept (e.g., the status palette).
4. Add a one-line JSDoc explaining intent, and a short note where the v2.5 spec lives (`v2.5 §X`).
5. If the component encodes an anti-pattern guard, mention it in JSDoc so the next caller doesn't have to re-derive it.

## File pointers

- Tokens: [`src/styles.css`](src/styles.css)
- Shared components (by category): [`src/components/feedback/`](src/components/feedback/), [`src/components/forms/`](src/components/forms/), [`src/components/data-display/`](src/components/data-display/), [`src/components/layout/`](src/components/layout/)
- Shadcn primitives: [`src/components/ui/`](src/components/ui/)
- Visual reference (canonical): [`docs/designs/design-system.md`](../../docs/designs/design-system.md)
- v2.5 HTML artifact (when published): `runsheet-brand-v2.5-linear.html`

## UI component optimization with Storybook

Primitives in this package are exercised through Storybook stories that live
alongside the components (`feedback/alert-message.stories.tsx`, etc.). The
Storybook instance itself runs in `apps/dashboard` — there is no separate
Storybook here. The reusable audit workflow is in
[`.claude/skills/ui-component-audit/SKILL.md`](../../.claude/skills/ui-component-audit/SKILL.md),
the per-state checklist in
[`docs/storybook-component-checklist.md`](../../docs/storybook-component-checklist.md),
and the copy-into-chat prompt in
[`.claude/prompts/ui-component-audit.md`](../../.claude/prompts/ui-component-audit.md).

When auditing or polishing a primitive here:

**Tokens**: the only sources of truth are `src/styles.css` and
`docs/designs/design-system.md`. Default to shadcn-named utilities
(`bg-background`, `text-foreground`, `border-border`, `bg-primary`). Reach for
v2.5-only utilities (`text-text-1..4`, `bg-border-1..3`, `bg-status-*`,
`bg-sb-*`, `bg-brand-soft`, `bg-bg`, `bg-surface*`) only when the operator-app
concept has no shadcn counterpart — the status palette is the canonical case.

**Folder taxonomy**: every primitive must fit one of the four subfolders
(`feedback/`, `forms/`, `data-display/`, `layout/`). Do not introduce a fifth
category. Stories must title-prefix their category so the canonical sort order
in `apps/dashboard/.storybook/preview.tsx` keeps working
(`UI > [Feedback, Forms, Data Display, Layout]`).

**Anti-patterns to enforce during audits** (full list in v2.5 §12 above):

- No avatars in row views.
- No status colors in label pills (status = `StatusCircle`; labels = items).
- No shadows. No gradients (including on brand marks).
- Row height stays 36px — adjust internals to fit.
- No third surface tier between `--surface` and `--surface-3`.
- Don't break the `StatusCircle` 25% → 75% → full progression.
- Inter everywhere; JetBrains Mono only for IDs / `kbd` / activity timestamps.

**Import boundary** (do not weaken during a "small audit fix"):

`packages/ui` must not import from dashboard, router (`@tanstack/react-router`),
GraphQL (`urql`, `gql.tada`, generated types), or `@runsheet/i18n`. Copy stays
a prop. Inside `packages/ui/src/**`, sibling imports are relative
(`../ui/button`), never `@runsheet/ui/...`.

**Viewport widths** to walk for any primitive under review — match the named
viewports configured in `apps/dashboard/.storybook/preview.tsx`:

- 320 (`mobileSm`)
- 414 (`mobileLg`)
- 768 (`tablet`)
- 1024 (`desktop`)
- 1440 (`desktopLg`)

**Validation** (run from the repo root):

- `pnpm --filter @runsheet/dashboard typecheck`
- `pnpm lint`
- `pnpm --filter @runsheet/dashboard storybook:test`
- `pnpm --filter @runsheet/dashboard storybook:build`
