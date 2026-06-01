# Create Event Page Design Fidelity Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Refactor [apps/dashboard/src/modules/events/create-event/create-event-page.tsx](apps/dashboard/src/modules/events/create-event/create-event-page.tsx) so the rendered page matches the v13 design at [docs/designs/templates/create-event.html](docs/designs/templates/create-event.html) and the 5 screenshots in [docs/designs/create-event/](docs/designs/create-event/) — pixel-faithful empty/filled/validation states on desktop and mobile, without changing the existing GraphQL surface or business logic.

**Architecture:** Decompose the 743-line single-file page into a route-driven shell + per-section components matching the file layout in spec 0028 tasks 06–11. Build five small, page-local UI primitives (`SectionPill`, `ChipButton`, `ShowDayToggle`, `DateTimeField`, `CreateEventStatusPill`) under `apps/dashboard/src/modules/events/create-event/`. Section components stay presentational; the page container keeps owning form state, readiness, submit, and replace-navigation. No backend, mutation, validation-package, or codegen changes — those tasks (0028/02–05) already landed.

**Tech Stack:**
- TanStack Router file route (existing)
- React + TypeScript, urql via existing `useCreateEvent`
- `@runsheet/ui` v2.5 tokens (`bg-surface`, `border-border-1`, `text-text-1..4`, `bg-surface-2`, `bg-status-*`)
- Vitest unit tests for pure helpers only — no `*.test.tsx`, RTL, or jsdom (per `apps/dashboard/CLAUDE.md`)
- Lucide icons (`CalendarIcon`, `CheckIcon`, `CopyIcon`, `XIcon`, etc.) replacing custom SVG symbols from the template
- Existing `useRouteShell().setSlot("secondary", …)` for topbar status pill (pattern from [event-lifecycle-header-actions.tsx](apps/dashboard/src/modules/events/components/event-lifecycle-header-actions.tsx))

**Design source of truth ranked, in order:**
1. [docs/specs/0028-event-create-and-lifecycle.md](docs/specs/0028-event-create-and-lifecycle.md) — spec; supersedes screenshots where they conflict.
2. [docs/designs/templates/create-event.html](docs/designs/templates/create-event.html) v13 — verbatim copy + structural reference.
3. [docs/designs/create-event/*.png](docs/designs/create-event/) — visual reference for 5 states.
4. [packages/ui/CLAUDE.md](packages/ui/CLAUDE.md) — token vocabulary.

**Spec override note:** §Non-Goals defers create-time banner upload because live `event_image` upload needs an existing `eventId`. The design screenshots show a banner field — the spec wins. Do **not** render a banner row at create time even though the template HTML and PNGs include one. The spec also defers `Copy from existing` — render it as a disabled ghost only.

---

## File Structure

### New files

| File | Responsibility |
|------|----------------|
| `apps/dashboard/src/modules/events/create-event/components/section-pill.tsx` | Required/Optional pill (red-soft for Required, dashed for Optional) used in section titles |
| `apps/dashboard/src/modules/events/create-event/components/chip-button.tsx` | Small rounded chip-style button used in quick-add trays and as ghost "Copy from event" affordance |
| `apps/dashboard/src/modules/events/create-event/components/quick-add-tray.tsx` | Tray row container with `bg-surface-2`, "Add" label, and chip-button children |
| `apps/dashboard/src/modules/events/create-event/components/empty-section-row.tsx` | Empty-state row inside a card: icon tile + bold lab + lighter hint |
| `apps/dashboard/src/modules/events/create-event/components/show-day-toggle.tsx` | Pill toggle with off/on states (dashed tick → green filled tick) |
| `apps/dashboard/src/modules/events/create-event/components/datetime-field.tsx` | Button-style date+time field showing "Jun 3 18:00" with calendar icon; opens an inline native picker on click |
| `apps/dashboard/src/modules/events/create-event/components/row-actions.tsx` | Duplicate + Remove 32×32 icon buttons (replaces current text-labelled buttons) |
| `apps/dashboard/src/modules/events/create-event/components/create-event-status-pill.tsx` | Topbar readiness pill (Empty / Ready to create / Date validation / etc.) wired through `useRouteShell().setSlot("secondary", …)` |
| `apps/dashboard/src/modules/events/create-event/components/create-event-footer.tsx` | Footer that renders inline-bordered on desktop and sticky bottom on mobile, with state dot + readiness copy + Create event button |
| `apps/dashboard/src/modules/events/create-event/components/event-create-basics-section.tsx` | Event basics card |
| `apps/dashboard/src/modules/events/create-event/components/event-create-dates-section.tsx` | Dates card (header + card + tray) |
| `apps/dashboard/src/modules/events/create-event/components/event-create-date-row.tsx` | Single dates row |
| `apps/dashboard/src/modules/events/create-event/components/event-create-guestlists-section.tsx` | Guestlists card |
| `apps/dashboard/src/modules/events/create-event/components/event-create-guestlist-row.tsx` | Single guestlist row |
| `apps/dashboard/src/modules/events/create-event/components/event-create-items-section.tsx` | Items card |
| `apps/dashboard/src/modules/events/create-event/components/event-create-item-row.tsx` | Single item row |
| `apps/dashboard/src/modules/events/create-event/components/applies-to-control.tsx` | Items applies-to chip + popover with date multi-select |
| `apps/dashboard/src/modules/events/create-event/lib/format-row-datetime.ts` | Formats an ISO/datetime-local value as `{ date: "Jun 3", time: "18:00" }` for `DateTimeField` |
| `apps/dashboard/src/modules/events/create-event/lib/format-row-datetime.test.ts` | Pure unit tests for above |
| `apps/dashboard/src/modules/events/create-event/lib/mobile-readiness-copy.ts` | Shorter copy variants for the mobile sticky footer status line |
| `apps/dashboard/src/modules/events/create-event/lib/mobile-readiness-copy.test.ts` | Pure unit tests |
| `apps/dashboard/src/modules/events/create-event/lib/item-category-icon.ts` | Maps an item template seed (`"ticket"|"badge"|"utensils"|"parking-circle"|"box"`) to a Lucide icon component |

### Modified files

| File | Change |
|------|--------|
| `apps/dashboard/src/modules/events/create-event/create-event-page.tsx` | Becomes a thin container; sections move out; footer + topbar pill wired in; layout container uses design's max-width and padding |
| `apps/dashboard/src/modules/events/create-event/constants.ts` | Add design-matched palette + item template seeds; readiness copy unchanged (already matches spec §UI Notes) |
| `apps/dashboard/src/modules/events/create-event/types.ts` | No behavioral change; add a `mobileReadinessCopy` map if exported |
| `apps/dashboard/src/routes/_app/$workspaceSlug/events/new.tsx` | Update `routeShell.title` from stale `events.placeholder.createTitle` to a new `events.create.title` key |
| `packages/i18n/src/locales/en/events.ts` | Add `events.create.title` = "Create event"; keep `placeholder.*` for any unrelated uses |

### Untouched (existing functional surface)

- `apps/dashboard/src/modules/events/api/use-create-event.ts` — already correct.
- `apps/dashboard/src/graphql/mutations/create-event.ts` — already correct.
- `apps/dashboard/src/modules/events/create-event/create-event-payload.ts` + `.test.ts` — payload shape stays.
- `apps/dashboard/src/modules/events/create-event/create-event-readiness.ts` + `.test.ts` — readiness logic stays.
- `apps/dashboard/src/modules/events/create-event/create-event-date-overlaps.ts` + `.test.ts` — overlap logic stays.
- All backend, validation, and codegen — unchanged.

---

## Coding standards reminders for this plan

- Default to **shadcn-named** tokens (`bg-background`, `text-foreground`, `border-border`); reach for v2.5 utilities (`text-text-3`, `bg-surface-2`, `bg-status-green-soft`) only where shadcn vocabulary doesn't cover the operator-app concept.
- Use `cn` from `@runsheet/ui/lib/utils` for class merging.
- Components: arrow function + named export + a short JSDoc explaining intent.
- No `useEffect` for derived state — compute during render.
- Touch targets ≥44px on row-actions for mobile (`md:size-8 size-11`).
- Per `packages/ui/CLAUDE.md` anti-patterns: **no shadows, no gradients** beyond the brand-soft already in tokens, row height stays close to 36–60 px depending on context. The template's gradient banner preview is moot because banner is deferred.

---

## Task index

| # | Task | Depends on |
|---|------|------------|
| 1 | Add `events.create.title` i18n + fix route shell title | — |
| 2 | Add `SectionPill` primitive | — |
| 3 | Add `ChipButton` + `QuickAddTray` primitives | — |
| 4 | Add `EmptySectionRow` primitive | — |
| 5 | Add `RowActions` primitive (32×32 duplicate + remove icons) | — |
| 6 | Add `ShowDayToggle` primitive | — |
| 7 | Add `format-row-datetime.ts` + tests | — |
| 8 | Add `DateTimeField` primitive | 7 |
| 9 | Add `mobile-readiness-copy.ts` + tests | — |
| 10 | Add `CreateEventStatusPill` for topbar slot | 1 |
| 11 | Add `CreateEventFooter` (inline desktop + sticky mobile) | 9 |
| 12 | Refactor page container to mount sections, footer, and status pill | 10, 11 |
| 13 | Build `event-create-basics-section.tsx` | 2, 12 |
| 14 | Build `event-create-date-row.tsx` | 5, 6, 8 |
| 15 | Build `event-create-dates-section.tsx` | 3, 4, 14 |
| 16 | Build `event-create-guestlist-row.tsx` | 5 |
| 17 | Build `event-create-guestlists-section.tsx` | 3, 4, 16 |
| 18 | Add `item-category-icon.ts` map | — |
| 19 | Add `AppliesToControl` chip+popover | — |
| 20 | Build `event-create-item-row.tsx` | 5, 18, 19 |
| 21 | Build `event-create-items-section.tsx` | 3, 4, 20 |
| 22 | Wire mobile breakpoint behavior + sticky footer + 44px touch targets | 11, 15, 17, 21 |
| 23 | Browser verification against 5 design screenshots | 22 |
| 24 | Run typecheck/codegen/tests/verify and clean up | 23 |

---

## Task 1: Update route shell title

**Files:**
- Modify: `packages/i18n/src/locales/en/events.ts`
- Modify: `apps/dashboard/src/routes/_app/$workspaceSlug/events/new.tsx`

The current `events.placeholder.createTitle` is "Event creation is not ready yet" — that's stale; we ship a real create page. Add a fresh key and switch the route to it.

- [ ] **Step 1: Add the new i18n key.**

Open `packages/i18n/src/locales/en/events.ts`. Insert a new `create` block above `placeholder`:

```ts
  create: {
    title: "Create event",
  },
```

- [ ] **Step 2: Update the route to use the new key.**

In `apps/dashboard/src/routes/_app/$workspaceSlug/events/new.tsx`, replace both occurrences of `translate("events.placeholder.createTitle")` with `translate("events.create.title")`. The `breadcrumbs` array crumb label uses the same translate call.

- [ ] **Step 3: Run codegen + typecheck.**

Run:
```bash
pnpm --filter @runsheet/i18n typecheck && pnpm --filter @runsheet/dashboard typecheck
```
Expected: both pass.

- [ ] **Step 4: Commit.**

```bash
git add packages/i18n/src/locales/en/events.ts apps/dashboard/src/routes/_app/$workspaceSlug/events/new.tsx
git commit -m "feat(events): real i18n title for create-event route"
```

---

## Task 2: Add `SectionPill` primitive

**Files:**
- Create: `apps/dashboard/src/modules/events/create-event/components/section-pill.tsx`

Replaces the current ad-hoc `<SectionBadge>` in `create-event-page.tsx` with two design-accurate variants.

Design reference (template lines 180–194): `.pill.req` = red-soft chip with `--danger` text; `.pill.opt` = transparent chip with dashed border. Sits inline next to section titles.

- [ ] **Step 1: Write the component.**

Create `apps/dashboard/src/modules/events/create-event/components/section-pill.tsx`:

```tsx
import { cn } from "@runsheet/ui/lib/utils";

type SectionPillProps = {
  variant: "required" | "optional";
  children: string;
};

/** Required/Optional badge used in create-event section headers (v13 design §2). */
export const SectionPill = ({ variant, children }: SectionPillProps) => (
  <span
    className={cn(
      "inline-flex h-[22px] items-center gap-1 rounded-full px-2.5 text-[11px] font-medium tracking-wide whitespace-nowrap",
      variant === "required"
        ? "bg-status-red-soft text-status-red-fg border border-status-red-fg/20"
        : "border border-dashed border-border-3 text-text-3",
    )}
  >
    {children}
  </span>
);
```

- [ ] **Step 2: Confirm tokens exist.**

Verify `bg-status-red-soft`, `text-status-red-fg`, `border-border-3`, and `text-text-3` exist in `packages/ui/src/styles.css`. They do (status palette and border ladder are in v2.5 tokens). If `status-red-soft` resolves to something other than the design's `--danger-soft` (#FBECEB), use the v2.5-only utility `bg-status-red-soft` — that's the intended mapping.

Run:
```bash
grep -n "status-red\|border-3" packages/ui/src/styles.css | head -10
```
Expected: hits for both.

- [ ] **Step 3: Commit.**

```bash
git add apps/dashboard/src/modules/events/create-event/components/section-pill.tsx
git commit -m "feat(events): SectionPill primitive for create-event"
```

---

## Task 3: Add `ChipButton` + `QuickAddTray` primitives

**Files:**
- Create: `apps/dashboard/src/modules/events/create-event/components/chip-button.tsx`
- Create: `apps/dashboard/src/modules/events/create-event/components/quick-add-tray.tsx`

The template's `.chip-btn` (lines 698–714) and `.schedule-tray` (lines 688–697) define the rounded pill add buttons that appear in every section's tray. Background of the tray is `--surface-2` and chip-buttons sit on top of it.

- [ ] **Step 1: Write `ChipButton`.**

Create `apps/dashboard/src/modules/events/create-event/components/chip-button.tsx`:

```tsx
import { cn } from "@runsheet/ui/lib/utils";
import { PlusIcon } from "lucide-react";
import * as React from "react";

type ChipButtonProps = React.ComponentPropsWithoutRef<"button"> & {
  variant?: "default" | "ghost";
  icon?: React.ReactNode;
};

/** Quick-add chip button used in create-event trays (v13 design §schedule-tray). */
export const ChipButton = React.forwardRef<HTMLButtonElement, ChipButtonProps>(
  (
    { children, className, type = "button", variant = "default", icon, ...props },
    ref,
  ) => (
    <button
      ref={ref}
      type={type}
      className={cn(
        "inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-[11.5px] font-medium whitespace-nowrap transition-colors",
        variant === "default"
          ? "border border-border-2 bg-surface text-text-2 hover:bg-hover hover:text-foreground hover:border-border-3"
          : "border border-transparent bg-transparent text-text-3 hover:bg-hover hover:text-foreground",
        className,
      )}
      {...props}
    >
      {icon ?? <PlusIcon aria-hidden="true" className="size-2.5 text-text-3" />}
      {children}
    </button>
  ),
);
ChipButton.displayName = "ChipButton";
```

- [ ] **Step 2: Write `QuickAddTray`.**

Create `apps/dashboard/src/modules/events/create-event/components/quick-add-tray.tsx`:

```tsx
import { cn } from "@runsheet/ui/lib/utils";
import * as React from "react";

type QuickAddTrayProps = React.ComponentPropsWithoutRef<"div"> & {
  /** Pushes trailing children to the right via a flex spacer. Defaults to true. */
  rightAlignTail?: boolean;
};

/** Tray of quick-add chip buttons used inside create-event cards. */
export const QuickAddTray = ({
  children,
  className,
  rightAlignTail = false,
  ...props
}: QuickAddTrayProps) => (
  <div
    className={cn(
      "flex flex-wrap items-center gap-1.5 bg-surface-2 px-4.5 py-3 border-t border-border-1",
      className,
    )}
    {...props}
  >
    <span className="mr-1 text-[11.5px] text-text-3">Add</span>
    {children}
    {rightAlignTail ? <span className="ml-auto" /> : null}
  </div>
);
```

- [ ] **Step 3: Commit.**

```bash
git add apps/dashboard/src/modules/events/create-event/components/chip-button.tsx apps/dashboard/src/modules/events/create-event/components/quick-add-tray.tsx
git commit -m "feat(events): ChipButton and QuickAddTray primitives"
```

---

## Task 4: Add `EmptySectionRow` primitive

**Files:**
- Create: `apps/dashboard/src/modules/events/create-event/components/empty-section-row.tsx`

The design's `.schedule-empty` (template lines 670–685) is reused for empty Dates / Guestlists / Items: a small icon tile + bold label + lighter hint, sitting INSIDE the card above the tray.

- [ ] **Step 1: Write the component.**

Create `apps/dashboard/src/modules/events/create-event/components/empty-section-row.tsx`:

```tsx
import { cn } from "@runsheet/ui/lib/utils";
import type { LucideIcon } from "lucide-react";

type EmptySectionRowProps = {
  icon: LucideIcon;
  title: string;
  hint: string;
  className?: string;
};

/** Empty-state row used inside create-event Dates/Guestlists/Items cards. */
export const EmptySectionRow = ({
  icon: Icon,
  title,
  hint,
  className,
}: EmptySectionRowProps) => (
  <div
    className={cn(
      "flex items-center gap-2.5 px-5.5 py-5 text-[12.5px]",
      className,
    )}
  >
    <div className="grid size-6.5 place-items-center rounded-md bg-surface-3 text-text-3">
      <Icon aria-hidden="true" className="size-3.5" />
    </div>
    <div className="min-w-0">
      <div className="font-medium text-text-2">{title}</div>
      <div className="text-text-4">{hint}</div>
    </div>
  </div>
);
```

- [ ] **Step 2: Commit.**

```bash
git add apps/dashboard/src/modules/events/create-event/components/empty-section-row.tsx
git commit -m "feat(events): EmptySectionRow primitive"
```

---

## Task 5: Add `RowActions` primitive

**Files:**
- Create: `apps/dashboard/src/modules/events/create-event/components/row-actions.tsx`

Replaces the current text-labelled `Duplicate` + `Remove` buttons with the template's 32×32 icon buttons (`.row-act`, lines 624–641). Touch target grows to 44×44 on mobile.

- [ ] **Step 1: Write the component.**

Create `apps/dashboard/src/modules/events/create-event/components/row-actions.tsx`:

```tsx
import { cn } from "@runsheet/ui/lib/utils";
import { CopyIcon, XIcon } from "lucide-react";

type RowActionsProps = {
  onDuplicate: () => void;
  onRemove: () => void;
  duplicateLabel?: string;
  removeLabel?: string;
  className?: string;
};

/** Duplicate + Remove icon buttons used on every create-event editable row. */
export const RowActions = ({
  onDuplicate,
  onRemove,
  duplicateLabel = "Duplicate",
  removeLabel = "Remove",
  className,
}: RowActionsProps) => (
  <div className={cn("inline-flex items-center gap-1", className)}>
    <button
      type="button"
      aria-label={duplicateLabel}
      title={duplicateLabel}
      onClick={onDuplicate}
      className="grid size-11 md:size-8 place-items-center rounded-md text-text-3 transition-colors hover:bg-hover hover:text-foreground"
    >
      <CopyIcon aria-hidden="true" className="size-3.5" />
    </button>
    <button
      type="button"
      aria-label={removeLabel}
      title={removeLabel}
      onClick={onRemove}
      className="grid size-11 md:size-8 place-items-center rounded-md text-text-3 transition-colors hover:bg-status-red-soft hover:text-status-red-fg"
    >
      <XIcon aria-hidden="true" className="size-3.5" />
    </button>
  </div>
);
```

- [ ] **Step 2: Commit.**

```bash
git add apps/dashboard/src/modules/events/create-event/components/row-actions.tsx
git commit -m "feat(events): RowActions icon-button primitive"
```

---

## Task 6: Add `ShowDayToggle` primitive

**Files:**
- Create: `apps/dashboard/src/modules/events/create-event/components/show-day-toggle.tsx`

Template lines 482–519 define the pill: off = neutral outlined with dashed-circle tick well; on = green pill with solid-fill tick. Label is always "Show day".

- [ ] **Step 1: Write the component.**

Create `apps/dashboard/src/modules/events/create-event/components/show-day-toggle.tsx`:

```tsx
import { cn } from "@runsheet/ui/lib/utils";
import { CheckIcon } from "lucide-react";

type ShowDayToggleProps = {
  value: boolean;
  onChange: (value: boolean) => void;
  className?: string;
};

/** Pill toggle marking a date row as the event's Show day (v13 design §schedule). */
export const ShowDayToggle = ({
  value,
  onChange,
  className,
}: ShowDayToggleProps) => (
  <button
    type="button"
    aria-pressed={value}
    onClick={() => onChange(!value)}
    className={cn(
      "inline-flex h-7 items-center gap-1.5 rounded-full pl-2 pr-3 text-xs font-medium transition-colors whitespace-nowrap border",
      value
        ? "bg-status-green-soft text-status-green-fg border-status-green-fg/30 hover:bg-status-green-soft/80"
        : "bg-surface text-text-3 border-border-2 hover:text-foreground hover:border-border-3",
      className,
    )}
  >
    <span
      className={cn(
        "grid size-3.5 place-items-center rounded-full border",
        value
          ? "border-solid bg-status-green-fg border-status-green-fg text-white"
          : "border-dashed border-border-3 text-transparent",
      )}
    >
      <CheckIcon aria-hidden="true" className="size-2.5" />
    </span>
    Show day
  </button>
);
```

- [ ] **Step 2: Commit.**

```bash
git add apps/dashboard/src/modules/events/create-event/components/show-day-toggle.tsx
git commit -m "feat(events): ShowDayToggle pill primitive"
```

---

## Task 7: Add `format-row-datetime.ts` + tests

**Files:**
- Create: `apps/dashboard/src/modules/events/create-event/lib/format-row-datetime.ts`
- Create: `apps/dashboard/src/modules/events/create-event/lib/format-row-datetime.test.ts`

The design's dt-field shows two parts: `"May 31"` and `"08:00"`. We get a `YYYY-MM-DDTHH:mm` datetime-local string from form state.

- [ ] **Step 1: Write the failing test.**

Create `apps/dashboard/src/modules/events/create-event/lib/format-row-datetime.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { formatRowDatetime } from "./format-row-datetime";

describe("formatRowDatetime", () => {
  it("returns short date and 24h time for a valid datetime-local value", () => {
    expect(formatRowDatetime("2026-05-31T08:00")).toEqual({
      date: "May 31",
      time: "08:00",
      isEmpty: false,
    });
  });

  it("zero-pads single-digit hours", () => {
    expect(formatRowDatetime("2026-06-03T18:00")).toEqual({
      date: "Jun 3",
      time: "18:00",
      isEmpty: false,
    });
  });

  it("handles end-of-year dates", () => {
    expect(formatRowDatetime("2026-12-09T23:30")).toEqual({
      date: "Dec 9",
      time: "23:30",
      isEmpty: false,
    });
  });

  it("returns isEmpty for blank input", () => {
    expect(formatRowDatetime("")).toEqual({
      date: "",
      time: "",
      isEmpty: true,
    });
  });

  it("returns isEmpty for malformed input", () => {
    expect(formatRowDatetime("not-a-date")).toEqual({
      date: "",
      time: "",
      isEmpty: true,
    });
  });
});
```

- [ ] **Step 2: Run test to verify it fails.**

Run:
```bash
pnpm --filter @runsheet/dashboard test format-row-datetime
```
Expected: FAIL with "Cannot find module './format-row-datetime'".

- [ ] **Step 3: Write implementation.**

Create `apps/dashboard/src/modules/events/create-event/lib/format-row-datetime.ts`:

```ts
const MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

export type FormattedRowDatetime = {
  date: string;
  time: string;
  isEmpty: boolean;
};

/** Splits a `YYYY-MM-DDTHH:mm` value into the design's `Jun 3` + `18:00` parts. */
export const formatRowDatetime = (value: string): FormattedRowDatetime => {
  if (!value) return { date: "", time: "", isEmpty: true };
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value);
  if (!match) return { date: "", time: "", isEmpty: true };
  const [, , monthStr, dayStr, hours, minutes] = match;
  const monthIndex = Number(monthStr) - 1;
  const day = Number(dayStr);
  const monthName = MONTH_NAMES[monthIndex];
  if (!monthName || Number.isNaN(day)) {
    return { date: "", time: "", isEmpty: true };
  }
  return {
    date: `${monthName} ${day}`,
    time: `${hours}:${minutes}`,
    isEmpty: false,
  };
};
```

- [ ] **Step 4: Run test to verify it passes.**

Run:
```bash
pnpm --filter @runsheet/dashboard test format-row-datetime
```
Expected: PASS, 5 specs.

- [ ] **Step 5: Commit.**

```bash
git add apps/dashboard/src/modules/events/create-event/lib/format-row-datetime.ts apps/dashboard/src/modules/events/create-event/lib/format-row-datetime.test.ts
git commit -m "feat(events): formatRowDatetime helper for dt-field rendering"
```

---

## Task 8: Add `DateTimeField` primitive

**Files:**
- Create: `apps/dashboard/src/modules/events/create-event/components/datetime-field.tsx`

The template uses a button-shaped field that *looks* like a custom picker but in MVP we keep the native `<input type="datetime-local">` for actual editing (per `0028/08-dates-section.md`: "use HTML `datetime-local` input — pick whichever is cleaner; do not introduce a new picker library"). We render a visible button "shell" that shows formatted date+time and stacks an invisible native input on top to capture interaction.

- [ ] **Step 1: Write the component.**

Create `apps/dashboard/src/modules/events/create-event/components/datetime-field.tsx`:

```tsx
import { cn } from "@runsheet/ui/lib/utils";
import { CalendarIcon } from "lucide-react";
import { formatRowDatetime } from "../lib/format-row-datetime";

type DateTimeFieldProps = {
  value: string;
  onChange: (value: string) => void;
  ariaLabel: string;
  isError?: boolean;
  emptyPlaceholder?: string;
  className?: string;
  id?: string;
};

/** Read-as-button date+time input matching v13 design `.dt-field`. */
export const DateTimeField = ({
  value,
  onChange,
  ariaLabel,
  isError,
  emptyPlaceholder = "Pick a date",
  className,
  id,
}: DateTimeFieldProps) => {
  const formatted = formatRowDatetime(value);
  return (
    <label
      className={cn(
        "relative grid h-9 w-full grid-cols-[auto_1fr] items-center gap-2 rounded-md border bg-surface px-2.5 text-sm tabular-nums cursor-pointer transition-colors",
        isError
          ? "border-status-red-fg/45 bg-status-red-soft text-status-red-fg"
          : "border-border-2 text-foreground hover:border-border-3 focus-within:border-primary focus-within:ring-3 focus-within:ring-accent",
        className,
      )}
    >
      <CalendarIcon
        aria-hidden="true"
        className={cn("size-3.5", isError ? "text-status-red-fg" : "text-text-3")}
      />
      <span className="inline-flex min-w-0 items-baseline gap-1.5 truncate">
        {formatted.isEmpty ? (
          <span className="text-text-4">{emptyPlaceholder}</span>
        ) : (
          <>
            <span className={isError ? "text-status-red-fg" : "text-foreground"}>
              {formatted.date}
            </span>
            <span
              className={cn(
                "text-xs",
                isError ? "text-status-red-fg" : "text-text-2",
              )}
            >
              {formatted.time}
            </span>
          </>
        )}
      </span>
      <input
        id={id}
        type="datetime-local"
        aria-label={ariaLabel}
        value={value}
        onChange={(event) => onChange(event.currentTarget.value)}
        className="absolute inset-0 cursor-pointer opacity-0"
      />
    </label>
  );
};
```

- [ ] **Step 2: Commit.**

```bash
git add apps/dashboard/src/modules/events/create-event/components/datetime-field.tsx
git commit -m "feat(events): DateTimeField primitive with formatted display"
```

---

## Task 9: Add `mobile-readiness-copy.ts` + tests

**Files:**
- Create: `apps/dashboard/src/modules/events/create-event/lib/mobile-readiness-copy.ts`
- Create: `apps/dashboard/src/modules/events/create-event/lib/mobile-readiness-copy.test.ts`

The template (lines 2173–2184) has shorter copy for the mobile sticky footbar.

- [ ] **Step 1: Write the failing test.**

Create `apps/dashboard/src/modules/events/create-event/lib/mobile-readiness-copy.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { mobileReadinessCopy } from "./mobile-readiness-copy";

describe("mobileReadinessCopy", () => {
  it("returns short empty copy", () => {
    expect(mobileReadinessCopy("empty")).toBe(
      "Add a name, Show day, and guestlist",
    );
  });
  it("returns basics copy when missing show day", () => {
    expect(mobileReadinessCopy("basics")).toBe("Add at least one Show day");
  });
  it("returns dates copy when missing guestlist", () => {
    expect(mobileReadinessCopy("dates")).toBe("Add at least one guestlist");
  });
  it("returns validation copy", () => {
    expect(mobileReadinessCopy("validation")).toBe("Fix the date issues");
  });
  it("returns ready copy for ready, items", () => {
    expect(mobileReadinessCopy("ready")).toBe("Ready to create");
    expect(mobileReadinessCopy("items")).toBe("Ready to create");
  });
});
```

- [ ] **Step 2: Run test to verify it fails.**

Run:
```bash
pnpm --filter @runsheet/dashboard test mobile-readiness-copy
```
Expected: FAIL.

- [ ] **Step 3: Write implementation.**

Create `apps/dashboard/src/modules/events/create-event/lib/mobile-readiness-copy.ts`:

```ts
import type { CreateEventReadiness } from "../types";

const COPY: Record<CreateEventReadiness, string> = {
  empty: "Add a name, Show day, and guestlist",
  basics: "Add at least one Show day",
  dates: "Add at least one guestlist",
  validation: "Fix the date issues",
  ready: "Ready to create",
  items: "Ready to create",
};

export const mobileReadinessCopy = (state: CreateEventReadiness): string =>
  COPY[state];
```

- [ ] **Step 4: Run test to verify it passes.**

Run:
```bash
pnpm --filter @runsheet/dashboard test mobile-readiness-copy
```
Expected: PASS.

- [ ] **Step 5: Commit.**

```bash
git add apps/dashboard/src/modules/events/create-event/lib/mobile-readiness-copy.ts apps/dashboard/src/modules/events/create-event/lib/mobile-readiness-copy.test.ts
git commit -m "feat(events): mobile readiness short-copy helper"
```

---

## Task 10: Add `CreateEventStatusPill` topbar slot

**Files:**
- Create: `apps/dashboard/src/modules/events/create-event/components/create-event-status-pill.tsx`

Renders the topbar pill via `useRouteShell().setSlot("secondary", …)`. State → label + dot color mapping (template lines 2135–2143 + 1099–1109):
- `empty` → "Empty", neutral dot (`bg-text-4`).
- `basics` → "Filled basics", neutral dot.
- `dates` → "Missing guestlist", neutral dot.
- `validation` → "Date validation", red dot (`bg-status-red-fg`).
- `ready` / `items` → "Ready to create", green dot with soft halo (`bg-status-green-fg`).

- [ ] **Step 1: Write the component.**

Create `apps/dashboard/src/modules/events/create-event/components/create-event-status-pill.tsx`:

```tsx
import { cn } from "@runsheet/ui/lib/utils";
import { useEffect, useMemo } from "react";
import { useRouteShell } from "@/components/shell/route-shell/provider";
import type { CreateEventReadiness } from "../types";

const LABELS: Record<CreateEventReadiness, string> = {
  empty: "Empty",
  basics: "Filled basics",
  dates: "Missing guestlist",
  validation: "Date validation",
  ready: "Ready to create",
  items: "Ready to create",
};

const DOT_CLASSES: Record<CreateEventReadiness, string> = {
  empty: "bg-text-4",
  basics: "bg-text-4",
  dates: "bg-text-4",
  validation: "bg-status-red-fg ring-3 ring-status-red-fg/15",
  ready: "bg-status-green-fg ring-3 ring-status-green-fg/15",
  items: "bg-status-green-fg ring-3 ring-status-green-fg/15",
};

type CreateEventStatusPillProps = {
  readiness: CreateEventReadiness;
};

/** Topbar readiness pill mounted into the route-shell secondary slot. */
export const CreateEventStatusPill = ({
  readiness,
}: CreateEventStatusPillProps) => {
  const { setSlot } = useRouteShell();

  const node = useMemo(
    () => (
      <span className="inline-flex h-6 items-center gap-1.5 rounded-full border border-dashed border-border-3 px-2.5 text-[11.5px] text-text-3">
        <span className={cn("size-1.5 rounded-full", DOT_CLASSES[readiness])} />
        {LABELS[readiness]}
      </span>
    ),
    [readiness],
  );

  useEffect(() => {
    setSlot("secondary", "create-event-status-pill", node);
    return () => setSlot("secondary", "create-event-status-pill", null);
  }, [node, setSlot]);

  return null;
};
```

- [ ] **Step 2: Confirm slot ordering.**

`apps/dashboard/src/components/shell/dashboard-topbar.tsx` renders `slots.primary` then `slots.secondary`. Our pill is secondary so it sits to the right of any action buttons but before the help/notifications. That matches the design.

- [ ] **Step 3: Commit.**

```bash
git add apps/dashboard/src/modules/events/create-event/components/create-event-status-pill.tsx
git commit -m "feat(events): CreateEventStatusPill topbar slot"
```

---

## Task 11: Add `CreateEventFooter`

**Files:**
- Create: `apps/dashboard/src/modules/events/create-event/components/create-event-footer.tsx`

Replaces the fixed footer in the current page. Desktop: inline bordered footer at the end of the scroll content (template `.action-footer`, lines 1080–1116). Mobile: sticky bottom inside the scroll container with safe-area inset and a 44px primary button.

- [ ] **Step 1: Write the component.**

Create `apps/dashboard/src/modules/events/create-event/components/create-event-footer.tsx`:

```tsx
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import { Button } from "@runsheet/ui/components/ui/button";
import { Spinner } from "@runsheet/ui/components/ui/spinner";
import { cn } from "@runsheet/ui/lib/utils";
import { ArrowRightIcon } from "lucide-react";
import { CREATE_EVENT_READINESS_COPY } from "../constants";
import { mobileReadinessCopy } from "../lib/mobile-readiness-copy";
import type { CreateEventReadiness } from "../types";

type CreateEventFooterProps = {
  readiness: CreateEventReadiness;
  canSubmit: boolean;
  fetching: boolean;
  submitError: string | null;
  onSubmit: () => void;
};

const dotClass = (readiness: CreateEventReadiness) => {
  if (readiness === "validation") {
    return "bg-status-red-fg ring-3 ring-status-red-fg/15";
  }
  if (readiness === "ready" || readiness === "items") {
    return "bg-status-green-fg ring-3 ring-status-green-fg/15";
  }
  return "bg-text-4";
};

/** Bottom action footer: inline-bordered on desktop, sticky on mobile. */
export const CreateEventFooter = ({
  readiness,
  canSubmit,
  fetching,
  submitError,
  onSubmit,
}: CreateEventFooterProps) => (
  <>
    {/* Desktop footer */}
    <section className="hidden md:block">
      <div className="mt-10 flex flex-wrap items-center gap-3.5 border-t border-border-1 px-0.5 pt-4.5 pb-2">
        <span className="inline-flex items-center gap-2 text-[12.5px] text-text-2">
          <span className={cn("size-1.5 rounded-full", dotClass(readiness))} />
          {submitError ? (
            <AlertMessage tone="error" size="sm">
              {submitError}
            </AlertMessage>
          ) : (
            CREATE_EVENT_READINESS_COPY[readiness]
          )}
        </span>
        <span className="flex-1" />
        <Button
          type="button"
          disabled={!canSubmit || fetching}
          onClick={onSubmit}
        >
          {fetching ? <Spinner aria-hidden="true" /> : null}
          Create event
          <ArrowRightIcon aria-hidden="true" />
        </Button>
      </div>
    </section>

    {/* Mobile sticky footbar */}
    <div
      role="region"
      aria-label="Create event actions"
      className="md:hidden sticky bottom-0 left-0 right-0 z-30 -mx-4 mt-8 border-t border-border-2 bg-background/95 backdrop-blur supports-[padding:max(0px)]:pb-[env(safe-area-inset-bottom)]"
    >
      <div className="px-4 pt-2.5 text-[11.5px] text-text-3 flex items-center gap-1.5">
        <span className={cn("size-1.5 rounded-full", dotClass(readiness))} />
        {submitError ?? mobileReadinessCopy(readiness)}
      </div>
      <div className="px-4 pb-3 pt-2.5 flex items-center gap-2.5">
        <Button
          type="button"
          className="h-11 flex-1 text-sm"
          disabled={!canSubmit || fetching}
          onClick={onSubmit}
        >
          {fetching ? <Spinner aria-hidden="true" /> : null}
          Create event
        </Button>
      </div>
    </div>
  </>
);
```

- [ ] **Step 2: Commit.**

```bash
git add apps/dashboard/src/modules/events/create-event/components/create-event-footer.tsx
git commit -m "feat(events): CreateEventFooter with desktop+mobile variants"
```

---

## Task 12: Refactor page container

**Files:**
- Modify: `apps/dashboard/src/modules/events/create-event/create-event-page.tsx`

Drops all inline section JSX and replaces them with the section component placeholders we'll fill in Tasks 13–21. Updates the outer layout to match the design: `max-w-205` (~820px), `px-10 pt-14 pb-16`, `lg:px-10` etc., removes the old fixed footer wrapper.

- [ ] **Step 1: Rewrite the page container.**

Replace the entire body of `create-event-page.tsx` with:

```tsx
import { Button } from "@runsheet/ui/components/ui/button";
import { useNavigate } from "@tanstack/react-router";
import { CopyIcon } from "lucide-react";
import { useMemo, useState } from "react";
import { useCreateEvent } from "@/modules/events/api/use-create-event";
import type { ActiveWorkspace } from "@/modules/workspaces/context/workspace-context";
import { CreateEventFooter } from "./components/create-event-footer";
import { CreateEventStatusPill } from "./components/create-event-status-pill";
import { EventCreateBasicsSection } from "./components/event-create-basics-section";
import { EventCreateDatesSection } from "./components/event-create-dates-section";
import { EventCreateGuestlistsSection } from "./components/event-create-guestlists-section";
import { EventCreateItemsSection } from "./components/event-create-items-section";
import { findDateOverlapWarnings } from "./create-event-date-overlaps";
import { buildCreateEventPayload } from "./create-event-payload";
import { getCreateEventReadiness } from "./create-event-readiness";
import type { CreateEventFormState } from "./types";

type CreateEventPageProps = {
  workspace: ActiveWorkspace;
};

const browserTimezone = (): string => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
};

export const CreateEventPage = ({ workspace }: CreateEventPageProps) => {
  const navigate = useNavigate();
  const [form, setForm] = useState<CreateEventFormState>({
    name: "",
    description: "",
    location: "",
    timezone: workspace.defaultTimezone ?? browserTimezone(),
    slug: "",
    dates: [],
    guestlists: [],
    items: [],
  });
  const [submitError, setSubmitError] = useState<string | null>(null);
  const { fetching, mutate } = useCreateEvent(workspace.id);

  const readiness = getCreateEventReadiness(form);
  const canSubmit = readiness === "ready" || readiness === "items";
  const overlaps = useMemo(
    () => findDateOverlapWarnings(form.dates),
    [form.dates],
  );

  const patch = (next: Partial<CreateEventFormState>) =>
    setForm((current) => ({ ...current, ...next }));

  const submit = async () => {
    setSubmitError(null);
    try {
      const event = await mutate(buildCreateEventPayload(form));
      if (!event) throw new Error("Unable to create event.");
      await navigate({
        to: "/$workspaceSlug/events/$eventSlug",
        params: { workspaceSlug: workspace.slug, eventSlug: event.slug },
        replace: true,
      });
    } catch (error) {
      setSubmitError(
        error instanceof Error ? error.message : "Unable to create event.",
      );
    }
  };

  return (
    <div className="mx-auto w-full max-w-205 px-4 pt-7 pb-8 md:px-10 md:pt-14 md:pb-16">
      <CreateEventStatusPill readiness={readiness} />

      <header className="mb-9 flex flex-wrap items-center gap-3">
        <h1 className="text-[21px] font-semibold tracking-tight md:text-2xl">
          Create event
        </h1>
        <span className="flex-1" />
        <Button type="button" variant="outline" size="sm" disabled>
          <CopyIcon aria-hidden="true" />
          Copy from existing
        </Button>
      </header>

      <div className="flex flex-col gap-12">
        <EventCreateBasicsSection form={form} patch={patch} />
        <EventCreateDatesSection
          rows={form.dates}
          overlaps={overlaps}
          onChange={(dates) => patch({ dates })}
        />
        <EventCreateGuestlistsSection
          rows={form.guestlists}
          onChange={(guestlists) => patch({ guestlists })}
        />
        <EventCreateItemsSection
          dates={form.dates}
          rows={form.items}
          onChange={(items) => patch({ items })}
        />
      </div>

      <CreateEventFooter
        readiness={readiness}
        canSubmit={canSubmit}
        fetching={fetching}
        submitError={submitError}
        onSubmit={() => void submit()}
      />
    </div>
  );
};
```

- [ ] **Step 2: Don't run typecheck yet — section components don't exist.**

Tasks 13–21 create the imported components. Expect the build to fail until Task 21 completes; we'll commit each section as it lands.

- [ ] **Step 3: Commit (broken build).**

```bash
git add apps/dashboard/src/modules/events/create-event/create-event-page.tsx
git commit -m "refactor(events): shrink create-event page container to compose sections"
```

> **Build-break note:** This commit intentionally leaves the dashboard in a non-building state until Tasks 13–21 complete. If you need to keep `main` green at every commit, stash this change and reapply it after Task 21. The remaining tasks assume the page imports are already in place.

---

## Task 13: Build `event-create-basics-section.tsx`

**Files:**
- Create: `apps/dashboard/src/modules/events/create-event/components/event-create-basics-section.tsx`

The five rows in the design: Event name, Internal description (Optional), Banner (Optional — **skipped per spec**), Location (Optional), Timezone. Section title + helper sit ABOVE the card. Each row has a left text column (label + help) and a right control column with the design's widths (~280px input, ~220px select).

- [ ] **Step 1: Write the section.**

Create `apps/dashboard/src/modules/events/create-event/components/event-create-basics-section.tsx`:

```tsx
import { Input } from "@runsheet/ui/components/ui/input";
import { Textarea } from "@runsheet/ui/components/ui/textarea";
import { EventTimezoneSelect } from "@/modules/events/components/event-timezone-field";
import type { CreateEventFormState } from "../types";
import { SectionPill } from "./section-pill";

type EventCreateBasicsSectionProps = {
  form: CreateEventFormState;
  patch: (next: Partial<CreateEventFormState>) => void;
};

/** Event basics card matching v13 design — banner upload deferred per spec 0028. */
export const EventCreateBasicsSection = ({
  form,
  patch,
}: EventCreateBasicsSectionProps) => (
  <section aria-labelledby="create-event-basics">
    <div className="mb-3.5 flex flex-wrap items-baseline gap-3.5 px-0.5">
      <span
        id="create-event-basics"
        className="text-[13px] font-semibold tracking-tight text-foreground"
      >
        Event basics
      </span>
      <span className="text-[12.5px] text-text-3">
        The minimum to recognise the event across Runsheet.
      </span>
    </div>

    <div className="overflow-hidden rounded-xl border border-border-2 bg-surface">
      <BasicsRow
        label="Event name"
        help="Shown in lists, briefings, and attendee-facing pages."
      >
        <Input
          id="create-event-name"
          value={form.name}
          onChange={(event) => patch({ name: event.currentTarget.value })}
          placeholder="e.g. Product Launch Night"
          className="md:w-70"
        />
      </BasicsRow>

      <BasicsRow
        label="Internal description"
        labelTag={<SectionPill variant="optional">Optional</SectionPill>}
        help="Visible to your workspace only. Not shown to attendees."
        stacked
      >
        <Textarea
          id="create-event-description"
          value={form.description}
          onChange={(event) =>
            patch({ description: event.currentTarget.value })
          }
          placeholder="A short note for your team — themes, key contacts, what makes this one different."
          rows={2}
        />
      </BasicsRow>

      <BasicsRow
        label="Location"
        labelTag={<SectionPill variant="optional">Optional</SectionPill>}
        help="Used for attendee information and timezone suggestions."
      >
        <Input
          id="create-event-location"
          value={form.location}
          onChange={(event) => patch({ location: event.currentTarget.value })}
          placeholder="Venue, address, or city"
          className="md:w-70"
        />
      </BasicsRow>

      <BasicsRow
        label="Timezone"
        help="All event dates use this timezone unless changed later."
      >
        <div className="md:w-55">
          <EventTimezoneSelect
            id="create-event-timezone"
            value={form.timezone}
            onValueChange={(timezone) => patch({ timezone })}
          />
        </div>
      </BasicsRow>
    </div>
  </section>
);

type BasicsRowProps = {
  label: string;
  help: string;
  labelTag?: React.ReactNode;
  stacked?: boolean;
  children: React.ReactNode;
};

const BasicsRow = ({
  label,
  help,
  labelTag,
  stacked,
  children,
}: BasicsRowProps) => (
  <div
    className={`grid gap-4 px-5.5 py-4.5 border-t border-border-1 first:border-t-0 md:grid-cols-[minmax(0,1fr)_minmax(0,320px)] md:items-center md:gap-7 ${
      stacked ? "md:grid-cols-1 md:items-start md:gap-2.5" : ""
    }`}
  >
    <div>
      <p className="flex items-center gap-2 text-[13px] font-medium text-foreground">
        {label}
        {labelTag}
      </p>
      <p className="mt-1 max-w-110 text-xs text-text-3">{help}</p>
    </div>
    <div className="md:justify-self-end">{children}</div>
  </div>
);
```

> **Banner row note:** The design shows a banner row between Internal description and Location. Spec 0028 §Non-Goals defers create-time banner upload. Leave it out entirely — do not render a placeholder card.

- [ ] **Step 2: Commit.**

```bash
git add apps/dashboard/src/modules/events/create-event/components/event-create-basics-section.tsx
git commit -m "feat(events): EventCreateBasicsSection with design-matched copy"
```

---

## Task 14: Build `event-create-date-row.tsx`

**Files:**
- Create: `apps/dashboard/src/modules/events/create-event/components/event-create-date-row.tsx`

Single date row, designed for the desktop grid `[name] minmax(0,1fr) [starts] 168px [ends] 168px [show] 120px [actions] 88px`. Includes inline error + overlap-warning meta line.

- [ ] **Step 1: Write the component.**

Create `apps/dashboard/src/modules/events/create-event/components/event-create-date-row.tsx`:

```tsx
import { cn } from "@runsheet/ui/lib/utils";
import { AlertTriangleIcon } from "lucide-react";
import { hasDateError } from "../create-event-readiness";
import type { CreateEventDateRow } from "../types";
import { DateTimeField } from "./datetime-field";
import { RowActions } from "./row-actions";
import { ShowDayToggle } from "./show-day-toggle";

type EventCreateDateRowProps = {
  row: CreateEventDateRow;
  overlapsWith?: string | undefined;
  onChange: (patch: Partial<CreateEventDateRow>) => void;
  onDuplicate: () => void;
  onRemove: () => void;
};

const errorMessage = (row: CreateEventDateRow): string | null => {
  if (!row.startsAt && !row.endsAt) return "Add a start date and time.";
  if (!row.startsAt) return "Add a start date and time.";
  if (!row.endsAt) return "Add an end date and time.";
  if (new Date(row.endsAt).getTime() <= new Date(row.startsAt).getTime()) {
    return "End must be after start.";
  }
  return null;
};

/** Editable date row inside the Dates card — desktop grid + mobile stacking. */
export const EventCreateDateRow = ({
  row,
  overlapsWith,
  onChange,
  onDuplicate,
  onRemove,
}: EventCreateDateRowProps) => {
  const error = errorMessage(row);
  const startEmpty = !row.startsAt;
  const endEmpty = !row.endsAt;
  const startError = Boolean(error) && (startEmpty || hasDateError(row));
  const endError = Boolean(error) && (endEmpty || error === "End must be after start.");

  return (
    <div
      className={cn(
        "relative grid items-center gap-3 border-t border-border-1 px-5 py-3.5 first:border-t-0",
        "md:grid-cols-[minmax(0,1fr)_168px_168px_120px_auto] md:gap-4",
        "grid-cols-[minmax(0,1fr)_auto]",
        error ? "bg-status-red-soft/30" : null,
        !error && overlapsWith ? "bg-status-yellow-soft/30" : null,
      )}
    >
      <input
        type="text"
        value={row.name}
        onChange={(event) => onChange({ name: event.currentTarget.value })}
        aria-label="Date name"
        className="rounded-md bg-transparent px-1.5 py-1 text-[13px] font-medium text-foreground placeholder:text-text-4 hover:bg-hover focus:bg-surface focus:outline-none focus:ring-1 focus:ring-primary"
      />
      <div className="col-span-2 row-start-2 md:col-span-1 md:row-start-1">
        <DateTimeField
          value={row.startsAt}
          onChange={(value) => onChange({ startsAt: value })}
          ariaLabel="Starts"
          emptyPlaceholder="Pick a date"
          isError={startError}
        />
      </div>
      <div className="col-span-2 row-start-3 md:col-span-1 md:row-start-1">
        <DateTimeField
          value={row.endsAt}
          onChange={(value) => onChange({ endsAt: value })}
          ariaLabel="Ends"
          emptyPlaceholder="Pick an end"
          isError={endError}
        />
      </div>
      <div className="col-span-2 row-start-4 md:col-span-1 md:row-start-1 md:justify-self-start">
        <ShowDayToggle
          value={row.isShowDay}
          onChange={(value) => onChange({ isShowDay: value })}
        />
      </div>
      <div className="col-start-2 row-start-1 justify-self-end md:col-start-5">
        <RowActions onDuplicate={onDuplicate} onRemove={onRemove} />
      </div>
      {error || overlapsWith ? (
        <div className="col-span-2 row-start-5 mt-1 flex items-center gap-2 text-[11.5px] md:col-span-5 md:row-auto md:col-start-1">
          {error ? (
            <span className="inline-flex items-center gap-1.5 text-status-red-fg">
              <AlertTriangleIcon aria-hidden="true" className="size-3" />
              {error}
            </span>
          ) : null}
          {!error && overlapsWith ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-status-yellow-soft px-2 py-0.5 text-status-yellow-fg">
              <AlertTriangleIcon aria-hidden="true" className="size-2.5" />
              Overlaps with “{overlapsWith}”
            </span>
          ) : null}
        </div>
      ) : null}
    </div>
  );
};
```

- [ ] **Step 2: Commit.**

```bash
git add apps/dashboard/src/modules/events/create-event/components/event-create-date-row.tsx
git commit -m "feat(events): EventCreateDateRow with show-day pill, dt-fields, and meta"
```

---

## Task 15: Build `event-create-dates-section.tsx`

**Files:**
- Create: `apps/dashboard/src/modules/events/create-event/components/event-create-dates-section.tsx`

Composes section title + card. Empty state shows `EmptySectionRow`; populated state lists `EventCreateDateRow`s; the `QuickAddTray` with all 5 chip-buttons appears at the bottom of the card in both states.

- [ ] **Step 1: Write the component.**

Create `apps/dashboard/src/modules/events/create-event/components/event-create-dates-section.tsx`:

```tsx
import { CalendarIcon } from "lucide-react";
import type { DateOverlapWarning } from "../create-event-date-overlaps";
import type { CreateEventDateRow } from "../types";
import { ChipButton } from "./chip-button";
import { EmptySectionRow } from "./empty-section-row";
import { EventCreateDateRow } from "./event-create-date-row";
import { QuickAddTray } from "./quick-add-tray";
import { SectionPill } from "./section-pill";

type EventCreateDatesSectionProps = {
  rows: CreateEventDateRow[];
  overlaps: DateOverlapWarning[];
  onChange: (rows: CreateEventDateRow[]) => void;
};

const QUICK_ADDS: ReadonlyArray<{ label: string; isShowDay: boolean }> = [
  { label: "Show day", isShowDay: true },
  { label: "Load-in", isShowDay: false },
  { label: "Load-out", isShowDay: false },
  { label: "Rehearsal", isShowDay: false },
  { label: "Other", isShowDay: false },
];

const makeId = (): string =>
  `date-${globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2)}`;

const nextDateWindow = (): { startsAt: string; endsAt: string } => {
  const startsAt = new Date();
  startsAt.setMinutes(0, 0, 0);
  startsAt.setHours(startsAt.getHours() + 24);
  const endsAt = new Date(startsAt);
  endsAt.setHours(startsAt.getHours() + 8);
  return {
    startsAt: toLocal(startsAt),
    endsAt: toLocal(endsAt),
  };
};

const toLocal = (date: Date): string => {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

/** Dates card: empty state, populated rows, and quick-add tray at the bottom. */
export const EventCreateDatesSection = ({
  rows,
  overlaps,
  onChange,
}: EventCreateDatesSectionProps) => {
  const updateRow = (id: string, patch: Partial<CreateEventDateRow>) =>
    onChange(rows.map((row) => (row.id === id ? { ...row, ...patch } : row)));
  const overlapByRow = new Map(
    overlaps.map((warning) => [warning.rowId, warning.overlapsWithName]),
  );

  return (
    <section aria-labelledby="create-event-dates">
      <div className="mb-3.5 flex flex-wrap items-baseline gap-3.5 px-0.5">
        <span
          id="create-event-dates"
          className="inline-flex items-center gap-2 text-[13px] font-semibold tracking-tight text-foreground"
        >
          Dates
          <SectionPill variant="required">Required</SectionPill>
        </span>
        <span className="text-[12.5px] text-text-3">
          At least one Show day is needed before the event can be created.
        </span>
      </div>

      <div className="overflow-hidden rounded-xl border border-border-2 bg-surface">
        {rows.length === 0 ? (
          <EmptySectionRow
            icon={CalendarIcon}
            title="Add at least one Show day."
            hint="Load-in, load-out, rehearsals and travel can be added too."
          />
        ) : (
          rows.map((row) => (
            <EventCreateDateRow
              key={row.id}
              row={row}
              overlapsWith={overlapByRow.get(row.id)}
              onChange={(patch) => updateRow(row.id, patch)}
              onDuplicate={() =>
                onChange([
                  ...rows,
                  { ...row, id: makeId() },
                ])
              }
              onRemove={() =>
                onChange(rows.filter((item) => item.id !== row.id))
              }
            />
          ))
        )}

        <QuickAddTray>
          {QUICK_ADDS.map((entry) => (
            <ChipButton
              key={entry.label}
              onClick={() =>
                onChange([
                  ...rows,
                  {
                    id: makeId(),
                    name: entry.label,
                    ...nextDateWindow(),
                    isShowDay: entry.isShowDay,
                  },
                ])
              }
            >
              {entry.label}
            </ChipButton>
          ))}
        </QuickAddTray>
      </div>
    </section>
  );
};
```

- [ ] **Step 2: Commit.**

```bash
git add apps/dashboard/src/modules/events/create-event/components/event-create-dates-section.tsx
git commit -m "feat(events): EventCreateDatesSection with empty state and quick-add tray"
```

---

## Task 16: Build `event-create-guestlist-row.tsx`

**Files:**
- Create: `apps/dashboard/src/modules/events/create-event/components/event-create-guestlist-row.tsx`

Design row (template lines 758–815): swatch button + name input as one cell, description input as the next cell, actions on the right. On mobile the description moves to row 2.

- [ ] **Step 1: Write the component.**

Create `apps/dashboard/src/modules/events/create-event/components/event-create-guestlist-row.tsx`:

```tsx
import { useState } from "react";
import { GUESTLIST_COLORS } from "../constants";
import type { CreateEventGuestlistRow } from "../types";
import { RowActions } from "./row-actions";

type EventCreateGuestlistRowProps = {
  row: CreateEventGuestlistRow;
  onChange: (patch: Partial<CreateEventGuestlistRow>) => void;
  onDuplicate: () => void;
  onRemove: () => void;
};

/** Editable guestlist row matching design `.list-row`. */
export const EventCreateGuestlistRow = ({
  row,
  onChange,
  onDuplicate,
  onRemove,
}: EventCreateGuestlistRowProps) => {
  const [paletteOpen, setPaletteOpen] = useState(false);
  return (
    <div className="relative grid items-center gap-3 border-t border-border-1 px-5 py-3.5 first:border-t-0 grid-cols-[minmax(0,1fr)_auto] md:grid-cols-[minmax(160px,1fr)_minmax(0,1.6fr)_auto] md:gap-5">
      <div className="flex items-center gap-2 min-w-0">
        <div className="relative">
          <button
            type="button"
            aria-label="Pick guestlist color"
            onClick={() => setPaletteOpen((open) => !open)}
            className="size-4 rounded border border-black/5 transition-shadow hover:ring-3 hover:ring-foreground/5"
            style={{ backgroundColor: row.color || GUESTLIST_COLORS[0] }}
          />
          {paletteOpen ? (
            <div
              role="dialog"
              aria-label="Guestlist colors"
              className="absolute left-0 top-6 z-20 flex gap-1.5 rounded-md border border-border-2 bg-surface p-1.5 shadow-xs"
            >
              {GUESTLIST_COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  aria-label={`Use color ${color}`}
                  onClick={() => {
                    onChange({ color });
                    setPaletteOpen(false);
                  }}
                  className="size-4 rounded border border-black/5"
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
          ) : null}
        </div>
        <input
          type="text"
          value={row.name}
          onChange={(event) => onChange({ name: event.currentTarget.value })}
          aria-label="Guestlist name"
          className="min-w-0 rounded-md bg-transparent px-1.5 py-1 text-[13px] font-medium text-foreground placeholder:text-text-4 hover:bg-hover focus:bg-surface focus:outline-none focus:ring-1 focus:ring-primary"
        />
      </div>
      <input
        type="text"
        value={row.description}
        onChange={(event) =>
          onChange({ description: event.currentTarget.value })
        }
        aria-label="Guestlist description"
        placeholder="Describe this list (optional)"
        className="col-span-2 row-start-2 min-w-0 rounded-md bg-transparent px-1.5 py-1 text-[12.5px] text-text-2 placeholder:text-text-4 hover:bg-hover focus:bg-surface focus:text-foreground focus:outline-none focus:ring-1 focus:ring-primary md:col-span-1 md:row-start-1"
      />
      <div className="col-start-2 row-start-1 justify-self-end md:col-start-3">
        <RowActions onDuplicate={onDuplicate} onRemove={onRemove} />
      </div>
    </div>
  );
};
```

- [ ] **Step 2: Commit.**

```bash
git add apps/dashboard/src/modules/events/create-event/components/event-create-guestlist-row.tsx
git commit -m "feat(events): EventCreateGuestlistRow with inline palette popover"
```

---

## Task 17: Build `event-create-guestlists-section.tsx`

**Files:**
- Create: `apps/dashboard/src/modules/events/create-event/components/event-create-guestlists-section.tsx`

Quick-add tray has 5 chip buttons + a ghost "Copy from event" pushed to the right.

- [ ] **Step 1: Write the component.**

Create `apps/dashboard/src/modules/events/create-event/components/event-create-guestlists-section.tsx`:

```tsx
import { CopyIcon, UsersIcon } from "lucide-react";
import { GUESTLIST_COLORS } from "../constants";
import type { CreateEventGuestlistRow } from "../types";
import { ChipButton } from "./chip-button";
import { EmptySectionRow } from "./empty-section-row";
import { EventCreateGuestlistRow } from "./event-create-guestlist-row";
import { QuickAddTray } from "./quick-add-tray";
import { SectionPill } from "./section-pill";

type EventCreateGuestlistsSectionProps = {
  rows: CreateEventGuestlistRow[];
  onChange: (rows: CreateEventGuestlistRow[]) => void;
};

const QUICK_ADDS = ["Guests", "Crew", "Artists", "Press", "Custom list"] as const;

const makeId = (): string =>
  `guestlist-${globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2)}`;

export const EventCreateGuestlistsSection = ({
  rows,
  onChange,
}: EventCreateGuestlistsSectionProps) => {
  const updateRow = (id: string, patch: Partial<CreateEventGuestlistRow>) =>
    onChange(rows.map((row) => (row.id === id ? { ...row, ...patch } : row)));

  return (
    <section aria-labelledby="create-event-guestlists">
      <div className="mb-3.5 flex flex-wrap items-baseline gap-3.5 px-0.5">
        <span
          id="create-event-guestlists"
          className="inline-flex items-center gap-2 text-[13px] font-semibold tracking-tight text-foreground"
        >
          Guestlists
          <SectionPill variant="required">Required</SectionPill>
        </span>
        <span className="text-[12.5px] text-text-3">
          At least one guestlist is needed before the event can be created.
        </span>
      </div>

      <div className="overflow-hidden rounded-xl border border-border-2 bg-surface">
        {rows.length === 0 ? (
          <EmptySectionRow
            icon={UsersIcon}
            title="Add at least one guestlist."
            hint="Use guestlists to group attendees by audience, team, or access level."
          />
        ) : (
          rows.map((row) => (
            <EventCreateGuestlistRow
              key={row.id}
              row={row}
              onChange={(patch) => updateRow(row.id, patch)}
              onDuplicate={() =>
                onChange([...rows, { ...row, id: makeId() }])
              }
              onRemove={() =>
                onChange(rows.filter((item) => item.id !== row.id))
              }
            />
          ))
        )}

        <QuickAddTray>
          {QUICK_ADDS.map((label, index) => (
            <ChipButton
              key={label}
              onClick={() =>
                onChange([
                  ...rows,
                  {
                    id: makeId(),
                    name: label,
                    description: "",
                    color:
                      GUESTLIST_COLORS[
                        (rows.length + index) % GUESTLIST_COLORS.length
                      ] ?? GUESTLIST_COLORS[0],
                  },
                ])
              }
            >
              {label}
            </ChipButton>
          ))}
          <span className="ml-auto" />
          <ChipButton
            variant="ghost"
            icon={<CopyIcon aria-hidden="true" className="size-2.5" />}
            disabled
            title="Copy from event — coming soon"
          >
            Copy from event
          </ChipButton>
        </QuickAddTray>
      </div>
    </section>
  );
};
```

- [ ] **Step 2: Commit.**

```bash
git add apps/dashboard/src/modules/events/create-event/components/event-create-guestlists-section.tsx
git commit -m "feat(events): EventCreateGuestlistsSection with quick-add tray"
```

---

## Task 18: Add `item-category-icon.ts`

**Files:**
- Create: `apps/dashboard/src/modules/events/create-event/lib/item-category-icon.ts`

Maps the existing item template seed string (already produced by `newItemRow` for `"ticket" | "badge" | "utensils" | "parking-circle" | "box"`) to a Lucide component. We extend the template to keep semantic icons consistent with the design.

- [ ] **Step 1: Write the helper.**

Create `apps/dashboard/src/modules/events/create-event/lib/item-category-icon.ts`:

```ts
import {
  BadgeIcon,
  BoxIcon,
  CupSodaIcon,
  type LucideIcon,
  ParkingCircleIcon,
  TicketIcon,
  UtensilsIcon,
} from "lucide-react";

const MAP: Record<string, LucideIcon> = {
  ticket: TicketIcon,
  badge: BadgeIcon,
  utensils: UtensilsIcon,
  "parking-circle": ParkingCircleIcon,
  box: BoxIcon,
  drink: CupSodaIcon,
};

export const itemCategoryIcon = (key: string): LucideIcon =>
  MAP[key] ?? BoxIcon;
```

- [ ] **Step 2: Commit.**

```bash
git add apps/dashboard/src/modules/events/create-event/lib/item-category-icon.ts
git commit -m "feat(events): item-category-icon map"
```

---

## Task 19: Add `AppliesToControl`

**Files:**
- Create: `apps/dashboard/src/modules/events/create-event/components/applies-to-control.tsx`

Single chip with chev. Clicking opens a popover with two radio rows (Specific dates… / Not date-specific). When "Specific dates…" is selected, a list of checkboxes for each date row appears below. Display label: dates joined with `, ` (e.g., `Jun 3, Jun 4`) or `Not date-specific` or `Pick dates…`.

> **Guestlist targeting note:** The design row UI does **not** expose guestlist targeting per item. Per spec 0028 the create flow can optionally include `guestlistIndices` (empty = all guestlists). For MVP, omit per-item guestlist scoping from the create-event UI and always send empty indices — the existing `buildCreateEventPayload` already handles this case (skips writing item_guestlists rows). The container drops the `guestlistRowIds` field from the form state.

- [ ] **Step 1: Write the component.**

Create `apps/dashboard/src/modules/events/create-event/components/applies-to-control.tsx`:

```tsx
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@runsheet/ui/components/ui/popover";
import { cn } from "@runsheet/ui/lib/utils";
import { CheckIcon, ChevronDownIcon } from "lucide-react";
import { formatRowDatetime } from "../lib/format-row-datetime";
import type { CreateEventDateRow, CreateEventItemRow } from "../types";

type AppliesToControlProps = {
  mode: CreateEventItemRow["appliesToMode"];
  dateRowIds: string[];
  dates: CreateEventDateRow[];
  onChange: (patch: Partial<CreateEventItemRow>) => void;
};

const formatLabel = (
  mode: CreateEventItemRow["appliesToMode"],
  dateRowIds: string[],
  dates: CreateEventDateRow[],
): string => {
  if (mode === "NOT_DATE_SPECIFIC") return "Not date-specific";
  const labels = dates
    .filter((date) => dateRowIds.includes(date.id))
    .map((date) => formatRowDatetime(date.startsAt).date || date.name || "Date");
  if (labels.length === 0) return "Pick dates…";
  return labels.join(", ");
};

/** Applies-to chip + popover used in create-event item rows (v13 design §item-row). */
export const AppliesToControl = ({
  mode,
  dateRowIds,
  dates,
  onChange,
}: AppliesToControlProps) => {
  const isSelectingDates = mode === "SPECIFIC_DATES";
  const label = formatLabel(mode, dateRowIds, dates);

  return (
    <Popover>
      <PopoverTrigger
        className={cn(
          "inline-flex h-6.5 max-w-full items-center gap-1.5 rounded-md border border-transparent px-2 text-xs transition-colors",
          "hover:bg-hover hover:text-foreground",
          "data-[state=open]:border-primary data-[state=open]:bg-surface data-[state=open]:ring-3 data-[state=open]:ring-accent",
          isSelectingDates && dateRowIds.length > 0
            ? "text-brand-soft-fg"
            : mode === "NOT_DATE_SPECIFIC"
              ? "text-text-3"
              : "text-foreground",
        )}
      >
        <span className="truncate text-xs">{label}</span>
        <ChevronDownIcon
          aria-hidden="true"
          className="size-2.5 text-text-3 shrink-0"
        />
      </PopoverTrigger>
      <PopoverContent align="end" className="w-64 p-2">
        <div className="flex flex-col">
          <ModeRow
            label="Specific dates…"
            checked={isSelectingDates}
            onClick={() =>
              onChange({
                appliesToMode: "SPECIFIC_DATES",
                dateRowIds: dateRowIds.length > 0 ? dateRowIds : [],
              })
            }
          />
          <ModeRow
            label="Not date-specific"
            checked={mode === "NOT_DATE_SPECIFIC"}
            onClick={() =>
              onChange({ appliesToMode: "NOT_DATE_SPECIFIC", dateRowIds: [] })
            }
          />
        </div>
        {isSelectingDates ? (
          <>
            <div className="my-2 border-t border-border-1" />
            <div className="max-h-56 flex-col gap-0.5 overflow-auto">
              {dates.length === 0 ? (
                <p className="px-2 py-2 text-xs text-text-3">
                  Add a date first.
                </p>
              ) : (
                dates.map((date) => {
                  const checked = dateRowIds.includes(date.id);
                  const formatted = formatRowDatetime(date.startsAt);
                  return (
                    <button
                      key={date.id}
                      type="button"
                      onClick={() =>
                        onChange({
                          dateRowIds: checked
                            ? dateRowIds.filter((id) => id !== date.id)
                            : [...dateRowIds, date.id],
                        })
                      }
                      className="flex items-center justify-between rounded-md px-2 py-1.5 text-xs hover:bg-hover"
                    >
                      <span className="truncate">
                        {date.name || formatted.date || "Date"}
                      </span>
                      {checked ? (
                        <CheckIcon
                          aria-hidden="true"
                          className="size-3 text-primary"
                        />
                      ) : null}
                    </button>
                  );
                })
              )}
            </div>
          </>
        ) : null}
      </PopoverContent>
    </Popover>
  );
};

const ModeRow = ({
  label,
  checked,
  onClick,
}: {
  label: string;
  checked: boolean;
  onClick: () => void;
}) => (
  <button
    type="button"
    onClick={onClick}
    className="flex items-center justify-between rounded-md px-2 py-1.5 text-xs hover:bg-hover"
  >
    <span>{label}</span>
    {checked ? (
      <CheckIcon aria-hidden="true" className="size-3 text-primary" />
    ) : null}
  </button>
);
```

- [ ] **Step 2: Commit.**

```bash
git add apps/dashboard/src/modules/events/create-event/components/applies-to-control.tsx
git commit -m "feat(events): AppliesToControl popover for item rows"
```

---

## Task 20: Build `event-create-item-row.tsx`

**Files:**
- Create: `apps/dashboard/src/modules/events/create-event/components/event-create-item-row.tsx`

Desktop grid `[name] 1.4fr [cat] 140px [app] 220px [act] 88px`; mobile stacks name→category→applies-to.

- [ ] **Step 1: Write the component.**

Create `apps/dashboard/src/modules/events/create-event/components/event-create-item-row.tsx`:

```tsx
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@runsheet/ui/components/ui/select";
import { itemCategoryIcon } from "../lib/item-category-icon";
import type { CreateEventDateRow, CreateEventItemRow } from "../types";
import { AppliesToControl } from "./applies-to-control";
import { RowActions } from "./row-actions";

type EventCreateItemRowProps = {
  row: CreateEventItemRow;
  dates: CreateEventDateRow[];
  onChange: (patch: Partial<CreateEventItemRow>) => void;
  onDuplicate: () => void;
  onRemove: () => void;
};

/** Editable item row matching design `.item-row`. */
export const EventCreateItemRow = ({
  row,
  dates,
  onChange,
  onDuplicate,
  onRemove,
}: EventCreateItemRowProps) => {
  const Icon = itemCategoryIcon(row.icon);
  return (
    <div className="relative grid items-center gap-3 border-t border-border-1 px-5 py-3.5 first:border-t-0 grid-cols-[minmax(0,1fr)_auto] md:grid-cols-[minmax(180px,1.4fr)_140px_220px_auto] md:gap-5">
      <div className="flex items-center gap-2 min-w-0">
        <button
          type="button"
          aria-label="Customize item icon"
          className="grid size-5.5 place-items-center rounded-md bg-surface-3 text-text-2 hover:bg-surface hover:text-foreground hover:ring-1 hover:ring-border-3"
        >
          <Icon aria-hidden="true" className="size-3" />
        </button>
        <input
          type="text"
          value={row.name}
          onChange={(event) => onChange({ name: event.currentTarget.value })}
          aria-label="Item name"
          className="min-w-0 rounded-md bg-transparent px-1.5 py-1 text-[13px] font-medium text-foreground placeholder:text-text-4 hover:bg-hover focus:bg-surface focus:outline-none focus:ring-1 focus:ring-primary"
        />
      </div>

      <div className="col-span-2 row-start-2 md:col-span-1 md:row-start-1">
        <Select
          value={row.category}
          onValueChange={(value) =>
            onChange({ category: value as CreateEventItemRow["category"] })
          }
        >
          <SelectTrigger
            size="sm"
            className="h-7 border-transparent bg-transparent text-[12.5px] text-text-2 hover:bg-hover"
            aria-label="Item category"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ACCESS">Access</SelectItem>
            <SelectItem value="VOUCHER">Voucher</SelectItem>
            <SelectItem value="LOGISTICS">Logistics</SelectItem>
            <SelectItem value="MERCH">Merch</SelectItem>
            <SelectItem value="OTHER">Other</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="col-span-2 row-start-3 md:col-span-1 md:row-start-1">
        <AppliesToControl
          mode={row.appliesToMode}
          dateRowIds={row.dateRowIds}
          dates={dates}
          onChange={onChange}
        />
      </div>

      <div className="col-start-2 row-start-1 justify-self-end md:col-start-4">
        <RowActions onDuplicate={onDuplicate} onRemove={onRemove} />
      </div>
    </div>
  );
};
```

- [ ] **Step 2: Confirm the existing UI `Select` component supports `size="sm"`.**

Run:
```bash
grep -n "size:" packages/ui/src/components/ui/select.tsx | head
```
If `size` isn't a Select prop in this codebase, fall back to a class-only height. Adjust to `className="h-7 …"` and remove the `size` prop.

- [ ] **Step 3: Commit.**

```bash
git add apps/dashboard/src/modules/events/create-event/components/event-create-item-row.tsx
git commit -m "feat(events): EventCreateItemRow with compact category select"
```

---

## Task 21: Build `event-create-items-section.tsx`

**Files:**
- Create: `apps/dashboard/src/modules/events/create-event/components/event-create-items-section.tsx`
- Modify: `apps/dashboard/src/modules/events/create-event/types.ts` (drop unused `guestlistRowIds` from row state — see note in Task 19)
- Modify: `apps/dashboard/src/modules/events/create-event/create-event-payload.test.ts` (update fixtures if any depend on `guestlistRowIds`)

> **Form-state simplification:** Per the design + Task 19 note, the row UI doesn't expose per-item guestlist scoping in create flow. Keep the field on `CreateEventItemRow` only if existing tests depend on it; if they don't, drop it and let `buildCreateEventPayload` produce no `guestlistIndices` (= all guestlists semantic, matches spec).

- [ ] **Step 1: Audit existing tests for `guestlistRowIds`.**

Run:
```bash
grep -rn "guestlistRowIds" apps/dashboard/src
```
If only `create-event-payload.ts`, `create-event-page.tsx`, `types.ts` reference it, you can simplify. The current `create-event-payload.test.ts` does NOT use `guestlistRowIds` in any assertion (verified during plan creation; double-check first). Choose **one** of:

(a) Keep `guestlistRowIds: string[]` on the type, set to `[]` in every `newItemRow`. No risk. Skip Step 2.
(b) Remove the field entirely. More churn but cleaner.

Prefer (a) for minimum surface change.

- [ ] **Step 2 (optional, skip if (a) chosen): Remove `guestlistRowIds`.**

Edit `apps/dashboard/src/modules/events/create-event/types.ts` to remove the field; edit `create-event-payload.ts` to remove the lookup path; ensure tests still pass.

- [ ] **Step 3: Write the items section.**

Create `apps/dashboard/src/modules/events/create-event/components/event-create-items-section.tsx`:

```tsx
import { CopyIcon, TicketIcon } from "lucide-react";
import type { CreateEventDateRow, CreateEventItemRow } from "../types";
import { ChipButton } from "./chip-button";
import { EmptySectionRow } from "./empty-section-row";
import { EventCreateItemRow } from "./event-create-item-row";
import { QuickAddTray } from "./quick-add-tray";
import { SectionPill } from "./section-pill";

type EventCreateItemsSectionProps = {
  dates: CreateEventDateRow[];
  rows: CreateEventItemRow[];
  onChange: (rows: CreateEventItemRow[]) => void;
};

type QuickAdd = {
  label: string;
  category: CreateEventItemRow["category"];
  icon: CreateEventItemRow["icon"];
};

const QUICK_ADDS: ReadonlyArray<QuickAdd> = [
  { label: "Ticket", category: "ACCESS", icon: "ticket" },
  { label: "Crew wristband", category: "ACCESS", icon: "badge" },
  { label: "Meal voucher", category: "VOUCHER", icon: "utensils" },
  { label: "Parking pass", category: "LOGISTICS", icon: "parking-circle" },
  { label: "Custom item", category: "OTHER", icon: "box" },
];

const makeId = (): string =>
  `item-${globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2)}`;

const blankRow = (preset: QuickAdd): CreateEventItemRow => ({
  id: makeId(),
  name: preset.label,
  description: "",
  category: preset.category,
  appliesToMode: "NOT_DATE_SPECIFIC",
  dateRowIds: [],
  guestlistRowIds: [],
  quantityLimit: "",
  color: "",
  icon: preset.icon,
});

export const EventCreateItemsSection = ({
  dates,
  rows,
  onChange,
}: EventCreateItemsSectionProps) => {
  const updateRow = (id: string, patch: Partial<CreateEventItemRow>) =>
    onChange(rows.map((row) => (row.id === id ? { ...row, ...patch } : row)));

  return (
    <section aria-labelledby="create-event-items">
      <div className="mb-3.5 flex flex-wrap items-baseline gap-3.5 px-0.5">
        <span
          id="create-event-items"
          className="inline-flex items-center gap-2 text-[13px] font-semibold tracking-tight text-foreground"
        >
          Items
          <SectionPill variant="optional">Optional</SectionPill>
        </span>
        <span className="text-[12.5px] text-text-3">
          Tickets, wristbands, vouchers, passes, and other check-in entitlements.
        </span>
      </div>

      <div className="overflow-hidden rounded-xl border border-border-2 bg-surface">
        {rows.length === 0 ? (
          <EmptySectionRow
            icon={TicketIcon}
            title="Add items if attendees need tickets, wristbands, vouchers, or passes."
            hint="Items are optional and can be added later."
          />
        ) : (
          rows.map((row) => (
            <EventCreateItemRow
              key={row.id}
              row={row}
              dates={dates}
              onChange={(patch) => updateRow(row.id, patch)}
              onDuplicate={() =>
                onChange([...rows, { ...row, id: makeId() }])
              }
              onRemove={() =>
                onChange(rows.filter((item) => item.id !== row.id))
              }
            />
          ))
        )}

        <QuickAddTray>
          {QUICK_ADDS.map((preset) => (
            <ChipButton
              key={preset.label}
              onClick={() => onChange([...rows, blankRow(preset)])}
            >
              {preset.label}
            </ChipButton>
          ))}
          <span className="ml-auto" />
          <ChipButton
            variant="ghost"
            icon={<CopyIcon aria-hidden="true" className="size-2.5" />}
            disabled
            title="Copy from event — coming soon"
          >
            Copy from event
          </ChipButton>
        </QuickAddTray>
      </div>
    </section>
  );
};
```

- [ ] **Step 4: Commit.**

```bash
git add apps/dashboard/src/modules/events/create-event/components/event-create-items-section.tsx apps/dashboard/src/modules/events/create-event/types.ts apps/dashboard/src/modules/events/create-event/create-event-payload.ts
git commit -m "feat(events): EventCreateItemsSection and minor item-row simplification"
```

---

## Task 22: Wire mobile breakpoint + sticky footer + 44px touch targets

**Files:**
- No new files; verify each section's mobile behavior against the design.

Run a build + open the dev server. For each breakpoint (320px, 375px, 414px, 768px+) verify:

- [ ] **Step 1: Run dev server.**

Use the project's `run` workflow (already available) or:
```bash
pnpm --filter @runsheet/dashboard dev
```

- [ ] **Step 2: Open create event page at `/$workspaceSlug/events/new`.**

- [ ] **Step 3: Spot check the desktop empty view against [create-event.empty.png](docs/designs/create-event/create-event.empty.png).**

Confirm:
- Section title + helper sit above the card.
- Each card has empty state + tray at the bottom.
- Footer is inline-bordered at the end (NOT fixed).
- Topbar shows the "Empty" pill on the right.

- [ ] **Step 4: Add three dates, set one as Show day, add three guestlists, add five items — compare to [create-event.filled.png](docs/designs/create-event/create-event.filled.png).**

- [ ] **Step 5: Force date-validation state — compare to [create-event.dates-validation.png](docs/designs/create-event/create-event.dates-validation.png).**

- [ ] **Step 6: DevTools resize to 375px width — compare to [create-event.filled.mobile.png](docs/designs/create-event/create-event.filled.mobile.png).**

Confirm:
- Single column.
- Each date row stacks: name+actions row → start dt-field → end dt-field → show-toggle → meta.
- Sticky mobile footer with state dot + short copy + 44px Create event button.
- No horizontal scroll at 320px.

- [ ] **Step 7: Fix any deltas as you find them.** Don't move on with unresolved visual deltas. Common gotchas:
- `bg-surface-2` vs the design's `--surface-2 #FAFAFB` — verify the token resolves correctly.
- `border-border-1` vs the design's `--border-1` — should be the row-divider variant.
- `text-text-3` vs `text-muted-foreground` — use `text-text-3` for the tertiary tier (helpers, hints, chip labels) because v2.5 has a 4-tier text scale shadcn doesn't cover.

- [ ] **Step 8: Commit any visual fixes.**

```bash
git add -p
git commit -m "fix(events): mobile breakpoint polish for create-event"
```

---

## Task 23: Browser verification against 5 design screenshots

**Files:**
- No code changes.

- [ ] **Step 1: Use `preview_screenshot` to capture the create-event page in each of the 5 states.**

Empty desktop, filled desktop, dates-validation desktop, empty mobile, filled mobile. Save under a temp dir (or hold in memory) and compare side-by-side with the originals.

- [ ] **Step 2: Open `preview_snapshot` and verify all design copy strings are present and exact:**

- Page title: `Create event`
- Page action: `Copy from existing`
- Section helpers: `The minimum to recognise the event across Runsheet.` / `At least one Show day is needed before the event can be created.` / `At least one guestlist is needed before the event can be created.` / `Tickets, wristbands, vouchers, passes, and other check-in entitlements.`
- Empty hints: `Load-in, load-out, rehearsals and travel can be added too.` / `Use guestlists to group attendees by audience, team, or access level.` / `Items are optional and can be added later.`
- Empty titles: `Add at least one Show day.` / `Add at least one guestlist.` / `Add items if attendees need tickets, wristbands, vouchers, or passes.`
- Field labels: `Event name`, `Internal description`, `Location`, `Timezone`.
- Field help copy: per spec §UI Notes (Task 13 contains all).
- Quick-add chip labels: dates `+Show day +Load-in +Load-out +Rehearsal +Other`; guestlists `+Guests +Crew +Artists +Press +Custom list`; items `+Ticket +Crew wristband +Meal voucher +Parking pass +Custom item`.
- Readiness footer copy: `Add an event name, one Show day, and one guestlist to create this event.` / `Fix the date issues above to create this event.` / `Add at least one guestlist to create this event.` / `Ready to create. Items can be changed later.`
- Topbar pill labels: `Empty`, `Filled basics`, `Missing guestlist`, `Date validation`, `Ready to create`.

- [ ] **Step 3: Use `preview_console_logs` to confirm no warnings/errors.**

- [ ] **Step 4: If any string drift exists, fix and recommit.**

---

## Task 24: Final typecheck / codegen / tests / verify

**Files:**
- No code changes (only verification).

- [ ] **Step 1: Run codegen.**

Run:
```bash
pnpm codegen
```
Expected: no diff (we didn't change SDL).

- [ ] **Step 2: Run typecheck.**

Run:
```bash
pnpm typecheck
```
Expected: clean.

- [ ] **Step 3: Run all unit tests.**

Run:
```bash
pnpm --filter @runsheet/dashboard test
```
Expected: all pass, including new `format-row-datetime.test.ts` and `mobile-readiness-copy.test.ts`, plus existing `create-event-payload.test.ts`, `create-event-readiness.test.ts`, `create-event-date-overlaps.test.ts`.

- [ ] **Step 4: Run the workspace `verify` script.**

Run:
```bash
pnpm verify
```
Expected: green.

- [ ] **Step 5: Manual acceptance sweep (spec 0028 §Test Plan):**

- Minimum create (name + one Show day + one guestlist + zero items) succeeds → replace-navigates to `/$workspaceSlug/events/$slug`.
- Items with `SPECIFIC_DATES` and `NOT_DATE_SPECIFIC` succeed.
- Items omit `guestlistIndices` → backend writes no `item_guestlists` rows.
- Failure preserves form state (force a name conflict and check inputs stay populated).
- Creator has access after navigation.

- [ ] **Step 6: Commit any final fixes and clean up.**

```bash
git add -p
git commit -m "chore(events): finalize create-event design fidelity pass"
```

---

## Self-review checklist

**1. Spec coverage** — every design element in [docs/specs/0028-event-create-and-lifecycle.md](docs/specs/0028-event-create-and-lifecycle.md) §UI Notes plus the 5 screenshots is implemented:

- Route `/$workspaceSlug/events/new` ✅ (existing).
- Single page, single submit, no autosave ✅ (existing logic preserved).
- Sections in order Basics → Dates → Guestlists → Items ✅ (Tasks 13/15/17/21).
- Required pills on Dates + Guestlists, Optional pill on Items ✅ (Task 2 + Tasks 15/17/21).
- Empty copy matches design ✅ (Task 4 + Tasks 15/17/21).
- Quick-add chip labels match design ✅ (Tasks 15/17/21).
- Banner deferred ✅ (Task 13).
- Copy-from-event deferred & ghost ✅ (Tasks 12/17/21).
- Row duplicate + remove always visible ✅ (Task 5).
- Bottom footer sticky on mobile + safe-area aware ✅ (Task 11/22).
- Readiness states exactly `empty/basics/validation/dates/ready/items` ✅ (existing).
- Readiness copy verbatim ✅ (existing constants).
- Mobile single column + ≥44px touch targets ✅ (Tasks 5/11/22).
- Lifecycle header actions → out of scope for this plan (already lives at [event-lifecycle-header-actions.tsx](apps/dashboard/src/modules/events/components/event-lifecycle-header-actions.tsx) and applies to event pages, not the create page).

**2. Placeholders** — every step contains full code or full commands; no `TODO`s, no `…fill in details…`, no `similar to Task N` lazy references.

**3. Type consistency** — `CreateEventDateRow`, `CreateEventGuestlistRow`, `CreateEventItemRow`, `CreateEventFormState`, `CreateEventReadiness`, `DateOverlapWarning` referenced consistently across tasks; `formatRowDatetime` signature consistent between Task 7 and its consumers (Tasks 8, 19); `ChipButton` props consistent between Task 3 and Tasks 15/17/21.

**4. Banner-vs-spec conflict** — the design PNG and template HTML show a banner; the spec defers it. The plan follows the spec (no banner row). Called out in Task 13.

**5. Guestlist-targeting-per-item conflict** — the design row UI doesn't expose this; the spec mentions `guestlistIndices` exists. The plan defaults to "all guestlists" (empty indices) and notes this in Task 19. Existing `buildCreateEventPayload` already handles the all-guestlists case correctly.

---

## Notes for future tasks (not in scope here)

- **Copy from existing** — when implemented (spec 0028 task 14), wire the ghost chip buttons in Tasks 17/21 to open a "Copy from event" picker and pre-populate form state.
- **Banner upload at create-time** — only after backend supports pre-event-id file ownership.
- **Per-item guestlist scoping** — needs a UI extension that the v13 design does not include; defer to a follow-up design.
- **Custom field editor on guestlists** — explicitly out of scope for create-event (spec §Non-Goals).
- **Multi-step / drawer-based create** — explicitly out of scope (spec §Non-Goals).
