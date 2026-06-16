# Runsheet — Design System v2.5

> Handoff document for continuing design work in Claude. Self-contained: contains everything needed to build the next view without re-explaining context. Last visual artifact: `runsheet-brand-v2.5-linear.html`.

---

## 1. Quick orientation

**Runsheet** is a SaaS for managing guest lists, accreditation, briefings, and check-in for events — festivals, conferences, brand events, productions. It replaces spreadsheets and email chains for event ops teams.

**This document covers** the *internal operator app* — the dense, keyboard-driven control room used by event managers and ops staff. Other contexts (external list-owner page, mobile check-in app, marketing site, dark mode) will derive from this language but are scoped separately.

**Visual reference**: Linear (linear.app). Not "Linear-inspired with twists" — explicit visual mimicry. The status-first UI maps near-1:1 to our domain (Linear's Issue → our Attendee, status circles → lifecycle, label pills → items, project → list).

---

## 2. Product context

### Entity model

```
Organization
└── Event (e.g., "Mainstage Fest 2026")
    └── List (e.g., "Guests", "Crew", "Press")
        └── Attendee (a person, named or unnamed)
            └── Items (passes, wristbands, parking, +1, briefings, etc.)
```

Lists are scoped to an event. Attendees belong to one list. Items are credentials/things attached to an attendee.

### Lifecycle (the most important model in the product)

```
Invited → Submitted → Pending → Approved → Issued → Checked-in
                          ↓
                       Declined  (also: Revoked from any state)
```

- **Invited** — list owner sent the form, attendee hasn't filled it out
- **Submitted** — attendee submitted their info, hasn't been reviewed
- **Pending** — review in progress
- **Approved** — cleared, but no pass yet
- **Issued** — pass/credential is in their hand (or their email)
- **Checked-in** — they walked through the gate
- **Declined / Revoked** — terminal negative state

### Terminology preferences

- "Attendee" not "guest" or "registrant" (covers crew, press, sponsors, etc. uniformly)
- "List" not "tag" or "group" (each list has an owner, deadline, items config)
- "Item" not "credential" or "perk" (covers passes, parking, +1, briefings uniformly)
- "Check-in" not "attendance" or "scan"

### Who it's for

- **Event manager** — drives the whole event, owns the timeline
- **List owner** — typically a department/agency lead managing one list (e.g., the agency handling press, the booking agent handling artists)
- **Gate ops staff** — at the door, mostly mobile, bigger touch targets needed
- **Attendee** — fills out forms via external page (different surface entirely)

The internal app is built for the first two. Different surfaces serve the latter two.

---

## 3. Design philosophy

### Principles

1. **Status-first** — every row, every detail view, every list shows lifecycle status before any other attribute. Color and shape encode state without text needing to be read.
2. **Calm density** — operators look at hundreds of attendees per session. UI cannot be loud or decorative. Information density is high; visual noise is low.
3. **Color does the talking** — neutral surfaces + saturated status colors. The chrome should be invisible until the status colors hit the eye.
4. **Keyboard-friendly** — every action that ops staff repeat (approve, issue, check-in) needs a hotkey. Visual affordances (`C` next to Create) cue this.
5. **No flourish** — no gradients, no shadows beyond functional, no animations beyond functional, no rounded-everything. Restraint reads as professional.
6. **Linear's exact look** — when in doubt, copy Linear. Linear's restraint is deliberate, well-tested, and maps cleanly to ops tools.

### What this is NOT

- Not a marketing product. No hero images, no big bold type, no gradients.
- Not a CRM. Not optimized for browsing/discovery. Optimized for repeat tasks.
- Not Notion/Airtable. Not optimized for flexible schemas. Schemas are domain-specific (lists, items, lifecycle) and baked in.

---

## 4. Design tokens

Drop these directly into a stylesheet as CSS custom properties.

```css
:root {
  /* SURFACES */
  --sb-bg:      #F3F3F4;   /* sidebar */
  --sb-hover:   #EBEBED;
  --sb-active:  #E4E4E6;
  --bg:         #FCFCFD;   /* main content area */
  --surface:    #FFFFFF;   /* cards, popovers, raised */
  --surface-2:  #fcfcfd;   /* slightly tinted */
  --surface-3:  #F7F7F8;   /* tinted (e.g., active tab) */
  --hover:      #F5F5F6;   /* row hover, button hover */

  /* TEXT */
  --text-1:     #1C1C1D;   /* primary */
  --text-2:     #5E5E5E;   /* secondary */
  --text-3:     #6F6F6F;   /* tertiary, muted IDs; AA-safe on app surfaces */
  --text-4:     #B0B0B0;   /* quaternary, separators */

  /* BORDERS */
  --border-1:   rgba(0,0,0,0.06);   /* row dividers */
  --border-2:   rgba(0,0,0,0.09);   /* button outlines */
  --border-3:   rgba(0,0,0,0.14);   /* emphasis borders, vertical guides */

  /* ACCENT (Linear's exact indigo) */
  --accent:         #4F5BC4;
  --accent-hover:   #4348A8;
  --accent-soft:    #EBECFB;
  --accent-soft-fg: #4348A8;

  /* STATUS COLORS */
  --s-gray:    #95A2B3;   /* invited, submitted, declined fill */
  --s-yellow:  #F2C94C;   /* pending */
  --s-green:   #00B86C;   /* approved, issued */
  --s-red:     #EB5757;   /* errors, urgent */
  --s-orange:  #F2994A;   /* +1, parking, secondary highlights */
  --s-purple:  #BB6BD9;   /* sponsors, secondary categories */
  --s-blue:    #2D9CDB;   /* requested (allocation request, awaiting approval) */

  /* status soft variants (chips, tinted bg) */
  --s-yellow-soft: #FEF6DC;   --s-yellow-fg: #946800;
  --s-green-soft:  #E1F5EA;   --s-green-fg:  #0A6E40;
  --s-red-soft:    #FCEAEA;   --s-red-fg:    #A82A2A;
  --s-orange-soft: #FCEDD9;   --s-orange-fg: #8B4D10;
  --s-purple-soft: #F5E6FB;   --s-purple-fg: #6D2A8B;
  --s-blue-soft:   #E3F2FB;   --s-blue-fg:   #0B5F93;

  /* TYPE */
  --font-sans: 'Inter', -apple-system, BlinkMacSystemFont, system-ui, sans-serif;
  --font-mono: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;

  /* RADII */
  --radius-sm: 4px;   /* tight elements */
  --radius-md: 6px;   /* sidebar links, buttons */
  --radius-lg: 8px;   /* cards, popovers */
}
```

### Group header tints (very subtle)

```css
.group-head.pending    { background: rgba(242,201,76,0.07); }  /* yellow */
.group-head.approved   { background: rgba(0,184,108,0.05); }   /* green */
.group-head.issued     { background: rgba(0,184,108,0.05); }
.group-head.checkedin  { background: rgba(94,106,210,0.05); }  /* indigo */
.group-head.declined   { background: rgba(235,87,87,0.05); }   /* red */
```

These opacities are deliberately almost invisible. The status icon and text carry the meaning. The tint is just enough to register peripherally as "this is a status family." Yellow runs slightly higher than the rest because it's the lightest color and disappears fastest at low opacity.

---

## 5. Type system

```css
body {
  font-family: var(--font-sans);
  font-size: 13px;
  line-height: 1.45;
  letter-spacing: -0.005em;
  font-feature-settings: 'cv11', 'ss01', 'ss03';
  -webkit-font-smoothing: antialiased;
}
```

### Scale

| Use | Size | Weight | Letter-spacing |
|---|---|---|---|
| Body / row text | 13px | 400 | -0.005em |
| Row meta (email after name) | 11.5px | 400 | normal |
| Page heading (deprecated, see §10) | 18px | 600 | -0.015em |
| Group header label | 12.5px | 500 | normal |
| Tab label | 12.5px | 400 (500 active) | normal |
| Sidebar link | 13px | 400 (500 active) | normal |
| Sidebar section header | 11.5px | 500 | normal |
| Badge / count | 11px | 400 | normal |
| Label / pill | 11px | 400 | normal |
| Mono (IDs, kbd) | 11.5px | 400 | 0.01em |

### Use of mono

JetBrains Mono only for:
- Row IDs (`GST-291`)
- Keyboard shortcut hints (`C`, `⌘K`)
- Token labels in design references
- Timestamps in activity logs (when fully precise)

Never for body text, never for names, never for labels.

---

## 6. Layout chrome

### Outer frame

The app is a 2-column grid: fixed sidebar + flexible main. No top global nav above; the sidebar carries everything.

```
┌─ Sidebar (236px) ─┬─ Main ───────────────┐
│ Event switcher     │  Topbar              │
│ ← Events           │  Subhead (tabs)      │
│ Overview           │  List                │
│ Attendees ▾        │                      │
│   Crew, Guests…    │                      │
│ Resources          │                      │
│ Operations         │                      │
│ Manage             │                      │
│ ───────────        │                      │
│ User profile       │                      │
└────────────────────┴──────────────────────┘
```

### Sidebar

**Width:** 236px. Background `--sb-bg` (#F3F3F4).

**Top section:**
1. Event switcher pill (workspace-mark + event name + chevron) — full width
2. `← Events` back link directly below — small, muted, indented to align with the event name (margin-left: 30px)

**Main sections (in order):**
1. *No header* — Overview, Attendees (with nested sublists)
2. *"Resources"* — Items, Briefings, Templates
3. *"Operations"* — Check-in, Activity
4. *"Manage"* — Reports, Members, Settings

Section headers are 11.5px, weight 500, color `--text-3`, with a small caret prefix indicating expand/collapse (matching Linear's "Workspace ▾" / "Your teams ▾" pattern).

**Nav link spec:**
- Padding: `5px 8px`
- Border-radius: `--radius-md` (6px)
- Font: 13px
- Icon: 14px on the left, color `--text-2` (active: `--text-1`)
- Optional badge on the right: count in `--text-3`, 11px, tabular-nums
- Hover: `--sb-hover` background
- Active: `--sb-active` background, weight 500

**Sublists (e.g., under Attendees):**
- Indented under parent with `margin-left: 14px; padding-left: 12px`
- A 1px `--border-3` vertical line at the indent (`::before` pseudo-element)
- Each child is a regular `.sb-link` at smaller padding
- A muted "Show all N lists" link at the end (color `--text-3`, 12px) that opens a flyout (planned)

**Footer:**
- User profile pill: avatar + name + 3-dot menu, with a top border separator
- Linear's actual app doesn't have this; we keep it for now until we design the workspace switcher dropdown which would absorb account access

### Topbar

42px height. Bottom border `--border-1`. Padding `6px 12px`.

**Left:** breadcrumb `Attendees > Guests`. Active crumb is `--text-1` weight 500. Star icon button immediately follows the active crumb (favorite this list).

**Right:**
- Bell icon button (notifications)
- "Create" button — bordered, with `+` icon, "Create" label, and a `C` kbd hint pill in monospace at the right edge

**No page heading.** Removed in v2.4 to match Linear's Issues view. The breadcrumb carries context. List metadata (deadline, owner, "28/124 issued") needs to live somewhere eventually — likely a popover from the star/more button area or the right-rail when no row is selected.

### Subhead (tabs row)

42px height. Bottom border `--border-1`. Padding `8px 12px`. Gap between tabs: 6px.

**Tab spec:**
```css
.tab {
  padding: 3px 11px;
  border-radius: 999px;        /* full pill */
  border: 1px solid var(--border-2);
  background: transparent;
  color: var(--text-2);
  font-size: 12.5px;
  line-height: 1.5;
}
.tab:hover  { background: var(--surface); color: var(--text-1); }
.tab.active { background: var(--surface-3); color: var(--text-1);
              font-weight: 500; border-color: var(--border-3); }
```

All tabs share the same outlined-pill shape — only fill density differentiates active from inactive. This is the key Linear pattern: shape consistency, fill differentiation.

**Tabs for the Attendees list view:**
`All` · `Pending` · `Approved` · `Issued` · `Checked in` · `Declined`

Each shows a count after the label in `--text-3`, weight 400.

**Right side of subhead:** filter button (outlined, with filter-lines icon), display options icon button (4-dot grid).

---

## 7. List view components

### Group headers (rounded inset cards)

```css
.group-head {
  display: flex; align-items: center; gap: 8px;
  padding: 7px 12px;
  margin: 8px 12px 2px;        /* inset 12px from container */
  border-radius: 7px;
  font-size: 12.5px;
  background: <subtle-tint>;   /* see §4 */
}
```

Layout: `[status icon] [name (weight 500)] [count (--text-3, weight 400)] [+ button (right-aligned)]`

The `+` button on the right adds a new attendee to that status bucket directly (e.g., creates a new approved attendee).

### Rows

```css
.row {
  display: grid;
  grid-template-columns: 22px 62px 16px 1fr auto;
  /*                    chk    id    stat title row-end       */
  gap: 10px;
  align-items: center;
  padding: 0 12px;
  height: 36px;
  border-bottom: 1px solid var(--border-1);
  cursor: pointer;
  font-size: 12.5px;
}
.row:hover { background: var(--hover); }
```

**Column 1 (22px) — checkbox.** Always visible. Empty state is `--text-4` (very muted). Hover state `--text-2`. Selected state filled indigo.

**Column 2 (62px) — ID.** Mono, `--text-3`, 11.5px, tabular-nums. Format: `LIST-NNN` (see §8).

**Column 3 (16px) — status indicator.** SVG circle, see §9.

**Column 4 (1fr) — title.** Attendee name, primary text. After a 6px gap, secondary text in `--text-3` 11.5px (typically email or "+ N attendees" for groups).

**Column 5 (auto) — row-end.** Flex container (`gap: 6px`) holding all right-aligned content: labels, meta pills, date. Right-aligned because labels stranded between title and date felt orphaned.

```html
<div class="row-end">
  <span class="label"><span class="dot"></span>VIP</span>
  <span class="label"><span class="dot"></span>+1 plus-one</span>
  <span class="meta-pill"><svg>clock</svg> 2d</span>
  <span class="date">Mar 14</span>
</div>
```

### Status indicators (the key visual system)

7 states, all rendered as 14×14px SVG circles. The fill metaphor is "fill the glass" — clockwise progression from empty to full as the attendee moves through the lifecycle.

| State | Visual | SVG approach |
|---|---|---|
| Invited | dashed gray outline | `<circle stroke="#95A2B3" stroke-dasharray="2 1.6">` |
| Submitted | solid gray outline | `<circle stroke="#95A2B3">` |
| Pending | 25% yellow fill in yellow outline | outline + `<path d="M 7 1 A 6 6 0 0 1 13 7 L 7 7 Z" fill="#F2C94C">` |
| Approved | 75% green fill in green outline | outline + `<path d="M 7 1 A 6 6 0 1 1 1 7 L 7 7 Z" fill="#00B86C">` |
| Issued | full green with white check | `<circle fill="#00B86C">` + check path |
| Checked-in | full indigo with white check | `<circle fill="#5E6AD2">` + check path |
| Declined | full gray with white X | `<circle fill="#95A2B3">` + X path |

**Key design call: Issued vs Checked-in is differentiated by COLOR (green → indigo), not by ICON.** Both use a white check. Peripheral vision reads color first. Same shape with different colors makes it easy to visually filter "everyone with a pass" vs "everyone in the venue."

### Labels (item pills)

```css
.label {
  display: inline-flex; align-items: center; gap: 5px;
  padding: 1px 8px 1px 6px;
  background: var(--surface);
  border: 1px solid var(--border-2);
  border-radius: 999px;
  font-size: 11px;
}
.label .dot { width: 7px; height: 7px; border-radius: 50%; }
```

Each label has a colored 7px dot prefix indicating item category, and a name. Linear's exact label pill pattern.

**Label dot colors:**
- Green dot = Standard / Crew pass
- Indigo dot = VIP
- Orange dot = +1 / Plus-one / Parking
- Purple dot = Sponsor
- Red dot = Press

**Tradeoff to be aware of:** labels show *which items* an attendee has but not the *state* of those items (issued vs. not). For most ops use cases the row-level status is enough; in attendee detail we'll show per-item state. Don't reintroduce per-item state colors in row labels — it creates a second status system that conflicts with the lifecycle circle.

### Meta pills

```css
.meta-pill {
  display: inline-flex; align-items: center; gap: 5px;
  padding: 1px 8px 1px 6px;
  border-radius: 999px;
  font-size: 11px;
  color: var(--text-2);
  background: var(--surface);
  border: 1px solid var(--border-2);
}
.meta-pill .ic { color: var(--text-3); }
```

Used for "time since" indicators (`2d`, `3d`, `1w`) with a clock icon, or check-in timestamps (`14:32`) with a stopwatch icon. Same shape as labels but no dot — neutral content.

### Date column (rightmost)

```css
.row .date {
  color: var(--text-3);
  font-size: 11.5px;
  font-variant-numeric: tabular-nums;
  margin-left: 4px;
  min-width: 52px;
  text-align: right;
}
```

Format: `Mar 14` for dates, `Today` for today, `Yesterday` for yesterday. Always tabular-nums.

---

## 8. Patterns

### ID format

Attendees get IDs of the form `LIST-NNN` where `LIST` is a 3-letter list code:

| List | Code |
|---|---|
| Crew | `CRW` |
| Guests | `GST` |
| Artists | `ART` |
| Press | `PRS` |
| Sponsors | `SPN` |
| Volunteers | `VOL` |

Example: `GST-291` is the 291st guest ever registered to this list.

**Numbers persist across deletion.** If guest 291 is removed, that number is not reissued. So the highest number can exceed the current count.

**Custom lists** (when a customer creates a non-default list) require a 3-char identifier on creation. Either auto-suggest from the list name and let the user override, or require explicit user input. Linear's pattern is the latter — every team must define an identifier — and that's probably the right call here too.

### Selection / hover

- Checkboxes are always visible (decision in v2.5)
- Empty checkbox: `--text-4` (very muted)
- Hover row: row bg becomes `--hover`, checkbox color becomes `--text-2`
- Selected row: checkbox filled indigo with white check; row gets no special bg (keeps the list scannable when bulk-selecting)
- Multi-select via shift-click on checkboxes (planned interaction)

### Color semantics (lifecycle)

- **Gray** — neutral, awaiting input, terminal-negative (declined)
- **Yellow** — needs attention from the operator (pending review)
- **Green** — positive forward motion (approved, issued)
- **Indigo** — completion / actively-on-site (checked-in)
- **Red** — errors, urgent, do-not-admit

Don't reuse these colors for non-lifecycle purposes in the operator app. The whole point is that color is a strong signal — diluting it weakens the system.

### Spacing rhythm

The interface uses a 4px base grid:
- Tight: 4px (badge to text)
- Default: 6-8px (between elements within a row)
- Section: 12-16px (between sections, around cards)
- Outer: 24px+ (around the whole app)

Group cards inset 12px from the container edge. Row padding is 12px horizontal. Sidebar padding is 6-8px on the inside. Topbar/subhead padding is 12px horizontal.

---

## 9. What's been designed (artifacts)

| Version | File | What it shows |
|---|---|---|
| v1 | `runsheet-brand-v1.html` | Initial graphite + acid lime direction (abandoned) |
| v2 | `runsheet-brand-v2-linear.html` | Pivot to Linear-style with workspace+event mixed sidebar |
| v2.1 | `runsheet-brand-v2.1-linear.html` | Event-scoped sidebar |
| v2.2 | `runsheet-brand-v2.2-linear.html` | Attendees parent with nested list sublists |
| v2.3 | `runsheet-brand-v2.3-linear.html` | Rounded card group headers, sectioned sidebar, page heading, hover checkbox, right-aligned labels, no avatars, Create button |
| v2.4 | `runsheet-brand-v2.4-linear.html` | Page heading removed (per Linear pattern), GST-NNN row IDs, checkboxes always visible |
| **v2.5** | `runsheet-brand-v2.5-linear.html` | **Current.** Group tints reduced to 5-7%, tabs as outlined pills |

**The current v2.5 file is the canonical reference.** It contains the working sidebar + topbar + tabs + list with rounded group cards, all status circle variants, label and meta pill examples, and a tokens reference at the bottom.

The single view designed so far is the **event-scoped attendees list (filtered to Guests)**. Everything else listed in §10 is unbuilt.

---

## 10. What's NOT yet designed (queue)

In rough order of priority:

1. **Event switcher dropdown** — clicking the "Mainstage Fest 2026" pill expands a popover with:
   - Recent/starred events
   - Search
   - "Create new event" CTA
   - Link to org-level events index
2. **Attendee detail right-rail** — the panel that opens when you click a row. Per-attendee timeline, items with per-item state, communications history, edit affordances.
3. **Org-level layout** — the events index (one level above current view). Sidebar should be different (org-scoped, no event nav). Layout shows event cards or a list of events.
4. **Empty states** — "No attendees yet" with CTA, "No results match this filter," "List not yet configured."
5. **Filter dropdowns** — the popover that opens from the Filter button. Common filters: status, items held, deadline, owner, custom field.
6. **Display options popover** — "Group by" (status / list / item / owner), "Sort by", "Properties" (which columns to show).
7. **Inline create flow** — clicking the `+` on a group card or the topbar Create button. Quick-add row vs. full modal.
8. **Bulk actions** — what shows when you've checked multiple rows. Action bar at the bottom or contextual toolbar at the top.
9. **External list-owner page** — completely different surface. Friendlier, less dense, lighter. The "lite register" where a list owner manages their list without seeing the whole event.
10. **Mobile/tablet check-in view** — the "gate ops" surface. Bigger touch targets. Probably dark mode (low ambient light at gates). Minimal chrome. One-thumb operation.
11. **Dark mode (control room)** — for ops staff in dimly lit production rooms. Same component language, inverted surfaces.
12. **Marketing homepage** — the public website. Different surface entirely, doesn't follow this system.

---

## 11. Open design questions

- **Per-list custom colors/icons.** Linear lets each project have its own icon and color. Should each list (Crew, Guests, etc.) get one? If yes, how does that interact with the green Attendees parent icon?
- **"Show all 14 lists" interaction.** Flyout (Linear pattern, recommended), separate `/lists` page, or expand inline?
- **Click-on-Attendees-parent behavior.** Navigate to all-attendees AND expand sublists, or just toggle the chevron? Linear's pattern is both — click the link, it navigates and expands.
- **Where does list metadata live now that the page heading is gone?** Owner, deadline, "28/124 issued" need a home. Candidates: popover from star/more in topbar, right-rail when nothing's selected, list settings page.
- **Activity vs Audit log.** Is "Activity" the right name? Festivals with security obligations may need a stricter "Audit log" framing. Could be one concept with two presentation modes.
- **Templates as one item or many.** Currently a single nav item. Should it fan out into briefing templates, email templates, list templates? Decision can wait until we design the templates view.
- **Display options ↔ Filter ↔ Group by.** These three are conceptually overlapping. Linear separates them clearly (filter = subset, group = visual grouping, display = column visibility). Match Linear's separation.

---

## 12. Things to remember (gotchas, anti-patterns)

- **Don't reintroduce avatars in the row.** They were removed deliberately in v2.3. The assignee/owner concept exists but doesn't belong in the dense row view.
- **Don't reintroduce a per-row list pill** on filtered views. When you're viewing Guests, every row is a guest — adding a "Guests" pill is noise. The pill makes sense only on the All Attendees view.
- **Don't put status in label pills.** Status is the lifecycle circle. Labels are items. Don't merge the systems — they read as different categories of information.
- **Don't add shadows.** Linear uses shadows almost nowhere. Borders + bg fills do all the layering.
- **Don't add gradients anywhere.** Including on the workspace mark (M tile) — solid `--accent` only.
- **Don't pad rows out beyond 36px.** Density matters. Operators look at long lists. 36px is the height; adjust internals to fit.
- **Don't introduce a third surface tier between `--surface` and `--surface-3`.** Three surfaces (sidebar, content, card/tinted) is the limit. More creates noise.
- **Don't deviate from the status circle progression.** The fill-the-glass metaphor (25% → 75% → full) is doing real work for ops staff scanning a list.
- **Don't switch fonts.** Inter for everything except mono uses; JetBrains Mono only for IDs/kbd/timestamps.

---

## 13. How to continue from here

When picking up this design system in a new conversation:

1. Open the v2.5 HTML file as visual reference.
2. Use the tokens block from §4 verbatim.
3. Stay in the operator-app context unless explicitly working on another surface.
4. Pick a task from §10 and design it as a new HTML file or as additions to the existing v2.5 layout.
5. When making decisions, default to "what would Linear do" — and if the answer is unclear, refer to the Linear screenshots in the chat history.
6. New design decisions should be logged at the bottom of this doc when meaningful.

— end —
