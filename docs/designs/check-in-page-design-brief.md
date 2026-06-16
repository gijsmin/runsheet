# Check-in Page — Claude Design Brief

> Prompt for Claude Design to generate the dedicated **check-in page** (the future check-in-page spec that consumes spec `0035`'s backend). Grounded in `docs/domains/check-in.md`, `docs/specs/0035-attendee-check-in-and-item-issuing.md`, the attendee list/detail surfaces on `feature/attendee-detail-page`, and the token values in `packages/ui/src/styles.css`. Everything below the divider is the prompt — paste it into Claude Design as-is.

---

You are designing the **Check-in page** for **Runsheet**, an event-operations dashboard. This is the live "front door" tool: staff at an event entrance search for an attendee, verify their details, mark them present, and hand out their items (wristbands, parking passes, meal vouchers). It must be fast to scan, hard to misuse under pressure, and visually identical in language to the rest of the product.

Produce **high-fidelity mockups for desktop (1440×900) and mobile (390×844), in both light and dark themes**, covering the screens in §12 (priority order included). Use the exact design tokens in §4 and the realistic sample data in §13. This is a dense professional tool — zero marketing polish.

## 1. Product context

- A **workspace** contains **events**. An event has one or more **event dates** (e.g. "Fri Jun 12 · Show 1", "Crew day"), each optionally flagged as a *show day*.
- **Attendees** belong to exactly one **guestlist** (e.g. Crew, Artists, VIP, Press). A guestlist has a name, a 3-letter code prefix (CRW, ART…), and an **optional display color (any hex)**.
- An attendee has: **name** (always), optional **email**, a derived **display ID** `PREFIX-NUMBER` (e.g. `CRW-42`, monospace everywhere), and a source **status**.
- Each guestlist defines **custom fields** (text, select, date, checkbox…). Some are marked **sticky (pinned)** — these are the operationally important ones (Company, Role, License plate, Call time) and must be shown prominently; the rest are secondary.
- **Items** are assigned to attendees as individual rows, grouped for display ("3× Meal voucher"). Items have an optional **color** and **icon**, can be **date-scoped** (valid only on specific event dates) or event-wide, and can be limited to specific guestlists (affects what *can* be assigned).
- **Issuing** = marking an assigned item row as physically handed out. Issuing is tracked per row → groups show progress ("2 of 3 issued").
- **Check-in** = marking the attendee present. **There is exactly one active check-in per attendee for the whole event — never one per date.** A check-in optionally *records* the selected event date as context. Undo is supported and preserves history; re-check-in after undo is allowed.

### 1a. Status model — two separate concepts, never blur them

**Attendee source status** (set by approval workflow, not by this page): `Pending` / `Approved` / `Declined`.

**Derived check-in lifecycle** (what status circles and the header badge display), strict precedence:

`Declined` → `Pending` → `Checked-in` (has an active check-in) → `Issued` (everything issuable is issued) → `Approved`

Partial issuing is **not** a stage: an approved attendee with 2 of 3 items issued stays at `Approved`, with "2 of 3 issued" as subtext only (items section / header subline). The product's status-circle component family has seven states, but **only these five ever appear on this page** — do not invent others.

**Visual treatment per stage (one consistent system, used everywhere):**

| Stage | Status circle (14×14) | Text badge (header) |
|---|---|---|
| Pending | yellow ring + quarter slice | yellow outline "Pending" |
| Approved | green ring + three-quarter slice | green outline "Approved" |
| Issued | solid green + white check | neutral gray outline "Issued" |
| Checked-in | **solid brand-indigo + white check** | brand-soft indigo outline "Checked in" |
| Declined | gray ring + gray ✕ | red "Declined" |

Declined uses one fixed pair: **circles are always gray-✕** (calm peripheral scan in lists), **text surfaces are always red** (badge, warning band — the explicit blocker). Never mix these (no red circles, no gray "Declined" badges). Color carries the issued-vs-checked-in distinction — never icons.

### 1b. Two rules the design must never violate

1. **Check-in and issuing are independent.** An attendee can be checked in with nothing issued, or fully issued without being checked in. Never visually merge the two signals.
2. **Eligibility:** only `Approved` attendees can be checked in. `Pending` must be approved first (separate action + permission); `Declined` are ineligible. These attendees stay **visible** with clear warnings — never hidden.

### 1c. "Pending" means two different things — always disambiguate

- **Pending attendee** (source status): cannot be checked in. Gets the yellow **warning band** in the right pane ("Pending approval — approve before check-in") with inline Approve/Decline buttons when permitted, and a muted disabled CTA.
- **Pending item group** (an assigned item awaiting approval): cannot be issued. Gets a **local** yellow outline "Pending" badge on the item row with disabled issue actions and helper text/tooltip "Item must be approved before issuing".

The same word never appears without its context: attendee-level pending lives in the band/badge at the top; item-level pending lives only on the item row. An approved attendee can have pending items and vice versa.

## 2. Permission model — capability matrix

Hard rule: **a missing permission means the control does not exist** (at most a quiet helper line). **A permitted-but-ineligible action renders disabled with a visible reason** (warning band, local badge, tooltip). Never show a button the viewer cannot ever use; never hide state facts the viewer may read.

| Capability | Gate | When the viewer lacks it |
|---|---|---|
| Open the page | `checkin.view` | Route-level "access limited" state — no list, no counts |
| Check in | `checkin.perform` | CTA absent; quiet line "View only — you don't have check-in permission" |
| Undo check-in | `checkin.undo` | Undo buttons absent everywhere (checked-in facts panel and recent-list rows keep the facts) |
| Issue + undo issued | `item.issue` (one key gates both directions) | All issue/undo affordances absent; progress text and chips remain visible |
| Assign extra items | `item.assign` | "+ Add item" absent. In the add dialog, the primary is "Assign & issue N" only with `item.issue`, else "Assign N" |
| Approve / decline attendee | `attendee.approve` / `attendee.decline` | Inline Approve/Decline buttons absent; the warning band text remains |
| Related attendees section | `attendee.related.view` | Section absent |
| Activity section | `attendee.activity.view` | Section absent |
| Archived event | event state (not a permission) | Every action affordance absent; neutral band "This event is archived — check-in is read-only"; all facts stay readable |

## 3. Visual language

Runsheet deliberately mirrors **Linear**: a dense, calm, operator-control-room aesthetic.

- **Density:** 13px Inter body text, 40px list rows, compact paddings. Built for scanning hundreds of rows.
- **Flat layering:** borders + background fills only. **No shadows, no gradients.** Max three surface tiers above the canvas.
- **Status-first:** the 14×14 status circle (§1a) is the dominant signal. Color carries meaning; no decorative color.
- **Typography as chrome:** Inter Variable everywhere; **JetBrains Mono only** for display IDs, timestamps, and keyboard hints. Weight 500 marks active nav/tabs; 600 is rare (page-level names).
- **Icons:** Lucide, 14px, stroke style.
- **Tinted chips** (the only colored fills): derived from an entity's hex via color-mix — background = color at ~12% over transparent, border at ~22%, text = color at ~62% mixed toward the foreground. Used for item chips and the guestlist chip.

## 4. Design tokens (exact values)

| Token | Light | Dark |
|---|---|---|
| Canvas / page bg | `#FFFFFF` (app canvas has a faint lavender off-white tint) | `#0F0F10` |
| Sidebar bg | `#F3F3F4` | `#08090C` |
| Surface 1 / 2 / 3 | `#FFFFFF` / `#fcfcfd` / `#F7F7F8` | `#08090C` / `#0E1117` / `#16191F` |
| Row hover | `#F5F5F6` | `#0E1117` |
| Text 1 / 2 / 3 / 4 | `#1C1C1D` / `#5E5E5E` / `#6F6F6F` / `#B0B0B0` | `#F7F8F8` / `#D0D6E0` / `#8A8F98` / `#62666D` |
| Border 1 / 2 / 3 | black at 6% / 9% / 14% | `#1A1C1F` / `#23252A` / `#2D2F34` |
| Brand (primary) | `#4F5BC4` (hover `#4348A8`) | `#5E6AD2` (hover `#828FFF`) |
| Brand soft / its text | `#EBECFB` / `#4348A8` | indigo at 18% alpha / `#B0B6F0` |
| Status (stable across themes) | gray `#95A2B3` · yellow `#F2C94C` · green `#00B86C` · red `#EB5757` · orange `#F2994A` · purple `#BB6BD9` | same |

Radii: 4px chips/badges · 6px buttons/inputs · 8px cards/popovers · 12px page panels. Fonts: Inter Variable (body 13px, line-height ≈1.45, letter-spacing −0.005em), JetBrains Mono for IDs/times/kbd.

## 5. Desktop layout (design at 1440×900; also show 1280 if possible)

App shell: fixed left **sidebar ~240px** (workspace switcher top, event nav sections; "Check-in" item active under an "Operations" group, check-circle icon). Content is a rounded-xl inset panel on the canvas. The page itself is a **two-pane workspace**:

```
┌ Sidebar ─┬ MAIN PANE (flex-1, list) ────────────────┬ RIGHT PANE (≈712px @1440) ─────────────┐
│ Events   │ Topbar 42px: ☰ · Nova Festival › Check-in│ Context bar: ✕ · 3 of 142 · ‹ ›        │
│ …        │ Context strip 44px:                      │ ── pinned (never scrolls) ──           │
│ Opera-   │  [All dates][FRI 12][SAT 13][SUN 14]     │ Header: name · CRW-42 · lifecycle      │
│ tions    │      142/320 checked in for Sat 13 · …   │  badge · guestlist chip · email ⧉ · ⋯  │
│ ▸Check-in│ Toolbar: [🔍 Search name, email or ID  /]│ Warning band (conditional)             │
│  Activity│          [⚙ Filter ▾]                    │ CHECK-IN CTA block                     │
│          │ Chips row: (active filter chips · n of m)│ ── scrolls ──                          │
│          │ ───────── 40px rows, virtualized ─────── │ Details (sticky fields + Show more)    │
│          │  CRW-42 ● AB Anna Berg ·Crew  2×🎫  14:32│ Items (groups + issue controls)        │
│          │  ART-7  ◔ JD Jo Day  ·Artists 1×🅿       │ Related attendees                      │
│          │  …                                       │ Latest activity → View all             │
│          │ Footer: Showing 142 of 320               │                                        │
└──────────┴──────────────────────────────────────────┴────────────────────────────────────────┘
```

- The **right pane is always present on desktop** — when no attendee is selected it shows the *Door overview* resting state (§7). Both panes scroll independently; the page body never scrolls.
- **Context strip** (one 44px band under the topbar, hairline bottom border) holds page-level context:
  - Left — **event-date selector**, single-select chips: a leading **"All dates"** chip + one chip per date (chip = small check square + mono 10px uppercase weekday + 13px medium label, selected = brand-soft fill + brand border at 40%). 1 date → selector hidden entirely (the sole date is recorded automatically; no suffix anywhere); 2–5 dates → inline chips; >5 → one searchable dropdown chip with "Today" and "All dates" quick rows. Default: today's date preselected (if today matches multiple, the first show day; if none match, "All dates").
  - Right — **counts**, one line, 12px, tabular numerals. With a date selected: `142/320 checked in for Sat 13 · 12 pending · 3 declined`. On "All dates": `156/320 checked in · 12 pending · 3 declined` (event total). Each segment is subtly clickable (applies the matching filter).

**What the selected date does — and does not do.** It scopes: the checked-in count (a date-scoped count includes only check-ins *recorded for* that date; undated check-ins appear only in the event total), default item visibility in the Items section, item eligibility for "Issue all remaining", the CTA suffix, and the date recorded on a new check-in. It does **not** change who appears in the list, and it **never re-arms the check-in CTA**: one active check-in per attendee for the whole event — an attendee checked in under "Crew day" still shows the checked-in panel when the page is on "Show 2" (the panel always names the recorded date, or shows no date segment if none was recorded).

## 6. Left pane — attendee list

**Toolbar:** search input (h-32px, autofocused on page load, placeholder "Search name, email or ID…", a mono `/` keyboard hint chip right-aligned inside the field) + a **Filter** funnel button opening a menu of four selects: **Guestlist** (options show the guestlist color dot), **Item** (options show the item color dot), **Check-in state** (All / Checked in / Not checked in), **Status** (All / Pending / Approved / Declined). Active filters render as removable **chips in a row** under the toolbar with "n of m" count. No create button, no bulk select — this page only checks people in.

**Rows (40px, virtualized, flat A–Z by name — no group headers):**

| Slot | Spec |
|---|---|
| Display ID | mono 11px, text-3, fixed ~70px (`CRW-42`) |
| Status circle | 14×14 derived-lifecycle circle per §1a (the five states from §1a only) |
| Avatar | 22px seeded-initials circle (deterministic pastel per attendee) |
| Name | 13px medium, truncates |
| Guestlist | 6px color dot (guestlist hex; brand indigo fallback) + name, 12px text-3 — every row shows it (list spans all guestlists) |
| Item chips | up to 3 tinted chips (item color recipe from §3), 11px, "+N" overflow counter |
| Right edge | **check-in time** for checked-in rows: mono 11px `14:32` (today) / `Wed 14:32` (other day), text-3. Empty when not checked in |

Row states: hover (`hover` token); **selected** = brand-soft tint; keyboard-highlighted = focus ring; checked-in rows keep full opacity (staff must find them to undo — only the indigo circle + time differentiates); pending = yellow circle; declined = gray ✕ circle (visible, not dimmed out).

**Empty states (centered in the list area):** error + Retry · empty event ("No attendees yet" + hint that attendees are managed on the Attendees page) · no matches ("No matches" + *Reset filters* outline button) · celebratory: when filtered to "Not checked in" and zero remain — "Everyone's in — 320 of 320 checked in" (restrained, no confetti). Loading = skeleton rows.

## 7. Right pane — Door overview (no selection) and attendee card

**Resting state — "Door overview":** big tabular count `142 / 320` *checked in for Sat 13* + secondary clickable rows (Not checked in · Pending · Declined) → then a **"Recent check-ins"** section header + surface listing the last ~10 check-ins for the current date context: each row = checked-in circle · name · mono time · "by Gijs" 11px text-3 · right-aligned **Undo** ghost xs button (only with `checkin.undo`). Row click opens that attendee. Footer hint line with mono kbd chips: `↑↓` navigate · `↵` open · `↵` check in.

**Selected attendee — pinned zone (top, never scrolls):**

1. **Context bar:** ✕ close (returns to overview) · right: "3 of 142" position + ‹ › prev/next icon buttons (step through the current filtered list).
2. **Header:** name (20px semibold, read-only — editing lives in attendee management) · display-ID badge (mono, bordered, on card bg) · **lifecycle badge** per §1a's table · **guestlist chip** (tinted with the guestlist's hex via the §3 recipe — the prominent guestlist identifier the door needs) · second line: email + copy icon button. Far right: `⋯` menu ("Open in Attendees", "View full activity" — each only with its permission per §2).
3. **Warning band** (conditional, full-width inline alert): Pending attendee → yellow: "Pending approval — approve before check-in" + inline **Approve** / **Decline** small buttons (only with the §2 permissions). Declined → red: "Declined — not eligible for check-in", no actions. Archived event → neutral: "This event is archived — check-in is read-only."
4. **Check-in CTA block** — the hero. States:
   - **Eligible, date selected:** full-width primary brand button, 36px: "✓ Check in · Sat 13" with a trailing mono `↵` kbd chip.
   - **Eligible, "All dates":** button reads "✓ Check in" with a quiet 12px text-3 line beneath: "No event date selected — recorded for the event" (line appears only when the event has 2+ dates).
   - **Busy:** disabled + spinner.
   - **Checked-in:** button replaced by a **brand-soft panel** (soft fill, brand 40% border, 8px radius): checked-in circle + "Checked in **14:32** · by Gijs · Sat 13" (mono time; the date segment shows the *recorded* date and is omitted when none was recorded) + right-aligned **Undo** outline small button (`checkin.undo` only; otherwise facts only). This panel renders regardless of the page's current date selection.
   - **Pending / Declined attendee:** muted disabled button; the warning band above carries the explanation (no duplicated copy on the button).
   - **No `checkin.perform`:** no button at all; quiet 12px text-3 line "View only — you don't have check-in permission."
   - **Conflict resolution** (someone else just checked them in): the panel simply shows the real actor/time + a toast "Already checked in — by Sarah at 14:28". Never a raw error.

**Scrolling zone, in order:**

5. **Details** — section header "Details" + bordered surface of label/value rows (140px label column, 13px values, 36px min row height, hairline dividers). **Order: core fields first, then ALL sticky custom fields — always visible.** Remaining fields sit behind a full-width ghost toggle row: "Show 4 more fields" with a chevron that rotates; expanding animates open (~160ms ease). Default collapsed. This must look exactly like the existing attendee detail page's details card. Read-only here.
6. **Items** — see §8.
7. **Related attendees** — header + surface; rows: name (medium) · relation + display ID (11px text-3) · right: their lifecycle circle + short state text ("Checked in 13:02" mono / "Pending" / "Declined") · chevron. Row click swaps the pane to that attendee. Section hidden when none (or without `attendee.related.view`).
8. **Latest activity** — compact 3-row activity feed ("Checked in by Gijs · 14:32", "2× Meal voucher issued · 14:33") + "View full activity" link. Hidden without `attendee.activity.view`.

## 8. Items section (the workhorse — design this carefully)

**Section header:** "Items" + count badge; right-aligned actions: **"Issue all remaining (4)"** xs outline button (hidden when 0 remaining or without `item.issue`) and **"+ Add item"** xs outline button (only with `item.assign`).

**Date scoping line** (only when a specific page date is selected): quiet 12px line under the header — "Showing items for Sat 13 · **Show all dates**" (brand link). Default = only items valid for the selected date (date-scoped allocations matching it + all non-date-specific items). Toggled to all dates, out-of-scope groups render at ~60% opacity with a small "Not valid for Sat 13" meta chip and disabled actions. When the page is on "All dates": no line, everything shown.

**Grouped item row anatomy:** 30px square glyph (item color tint + Lucide icon) · name 13px medium + category 11px text-3 below · allocation date chips (`2× Sat 13` mini-pills; pending allocations get a yellow-soft tint) · **issued progress** "2 of 3 issued" (12px tabular; 0 = text-3, partial = text-1, complete = green + tiny check) · right side: a quick action button + `⋯` menu.

- **Quick action:** "Issue" (one remaining) or "Issue remaining (3)" (several). Hidden when fully issued.
- **`⋯` menu:** Issue one · Issue quantity… · ─ · Undo issued… (red/destructive).
- **Issue quantity:** an inline recessed band expanding below the row (slightly darker fill, inner bordered inset): a **quantity stepper** (− 2 +, min 1, max remaining), per-date breakdown when the group spans dates, Cancel + "Issue 2" primary. Esc cancels.
- **Undo issued (revoke):** a destructive **confirm dialog**: title "Undo issued items?", body "This marks them as not issued. Nothing is deleted and the action is logged.", a stepper (1…issued count), red confirm "Undo 2 issued". Always confirmed.
- **Pending item group** (item-level pending per §1c): yellow outline "Pending" badge on the row + disabled actions with tooltip "Item must be approved before issuing". This is local to the row — it must not read as the attendee's status.
- "Issue all remaining" gives a result toast: "Issued 4 items" or "Issued 3, skipped 1 (pending)".
- Without `item.issue`: progress + chips fully visible, every action absent (per §2).
- Empty: surface row "No items assigned" + "+ Add item" (with `item.assign`).

**Add item (extra assignment during check-in):** opens a **modal dialog on desktop, bottom sheet on mobile**: searchable item picker (rows = glyph, name, category, remaining quantity if limited; items not available to this attendee's guestlist are absent), an event-date select for date-scoped items (**preselected to the page's selected date**), a quantity stepper. Primary button: **"Assign & issue 2"** when the viewer holds `item.issue` (one combined action, single toast "Assigned and issued 2× Meal voucher"), else "Assign 2".

## 9. Interactions & keyboard (annotate in mockups where visible)

- Check-in is **optimistic**: CTA flips to the checked-in panel instantly; the list row's circle turns indigo + time appears; counts tick up; the recent list gains an entry. The panel's **Undo** is the quick-undo (no confirm dialog — it's the designed mistake-recovery path; item revoke keeps its dialog).
- Keyboard path (Linear-style): search autofocus → `↓`/`↑` move a highlight through rows → `↵` opens the attendee **and focuses the CTA** (show the focused CTA ring clearly — the second press must never be blind) → second `↵` checks in → `Esc` returns to search with the query selected. `/` refocuses search anywhere. Show mono kbd chips only on the search field, the CTA, and the overview hint line.
- Errors surface as toasts (bottom right desktop / above the footer mobile).

## 10. Mobile (390×844)

Single pane that **swaps in place** (list ⇄ detail; the detail is a full screen with a back affordance, **not a bottom sheet**). No body scroll — inner areas scroll, header/footer fixed.

- **List screen:** topbar (☰ + "Nova Festival › Check-in") → condensed context strip: date selector collapses to one dropdown chip ("Sat 13 ▾") + compact count `142/320` (tap expands a one-line breakdown) → full-width search with filter funnel beside it → chips row → rows (guestlist collapses to dot-only, max 1 item chip, ID may drop at the tightest widths but keep the check-in time) → no footer.
- **Detail screen:** compact context bar (back pill "Check-in" · "3 of 142" · ‹ ›) → scrollable body (header, warning band, checked-in facts panel when applicable, Details, Items, Related, Activity) → **sticky bottom action bar** (top hairline, card bg, 10px padding + iOS home-indicator safe area):
  - Eligible: full-width primary "Check in · Sat 13" + `⋯` icon button.
  - Checked-in: "Checked in 14:32" mono fact + flex-1 **Undo** outline button (`checkin.undo` only) + `⋯`.
  - Pending attendee (viewer can approve): **Approve** primary flex-1 + **Decline** outline.
  - View-only / archived: bar hidden.
- Add item opens as a **bottom sheet**. Tap targets ≥44px in the action bar; quantity steppers get larger touch buttons.

## 11. Copy & terminology (use exactly)

"Check in" (verb/button) · "Checked in" (state) · "Undo" / "Undo check-in" · "Issue", "Issue remaining (N)", "Issue all remaining (N)", "Issue quantity", "Undo issued" · "Items", "item" · "Guestlist" · "Event date" (chips show real names: "Sat 13", "Show 1", "Crew day") · "All dates" · statuses "Pending / Approved / Declined" · lifecycle "Issued / Checked-in". Never invent statuses; never put status words inside name labels. Numbers in counts/times are tabular mono.

## 12. Required screens — with priority order

Light **and** dark for each. **If constrained, deliver in this exact order:** D1 → D2 → D3 → M1 → M2 → D5 → D6 → remaining edge states (D4, D7, M3, M4).

1. **D1 Desktop — Door overview:** no selection; right pane = counts + recent check-ins; list shows a healthy mix (checked-in rows with times, pending, declined, plain approved); SAT 13 date chip selected; one active filter chip visible.
2. **D2 Desktop — Selected, eligible:** approved attendee, sticky fields + "Show 4 more fields" collapsed, items with mixed progress (one fully issued, one "2 of 3", one pending-disabled), CTA with `↵` hint; row selected in the list.
3. **D3 Desktop — Selected, checked-in:** checked-in panel with time/by/recorded date + Undo; lifecycle badge "Checked in"; all items issued (header shows no "Issue all remaining").
4. **D4 Desktop — Selected, pending attendee (blocked):** yellow warning band with Approve/Decline, muted CTA, issuing actions disabled.
5. **D5 Desktop — Items interactions:** quantity stepper band open on one group; `⋯` menu open on another; "Show all dates" engaged with one dimmed "Not valid for Sat 13" group.
6. **D6 Desktop — Overlays:** the Add-item dialog ("Assign & issue 2" variant) and the destructive "Undo issued items?" confirm dialog (separate frames or side by side).
7. **D7 Desktop — Edge states (one frame, split):** "No matches + Reset filters" and the "Everyone's in — 320 of 320" state.
8. **M1 Mobile — List** (as §10).
9. **M2 Mobile — Detail, eligible** with sticky "Check in · Sat 13" bar.
10. **M3 Mobile — Detail, checked-in** with Undo in the bar + checked-in facts panel in the body.
11. **M4 Mobile — Add-item bottom sheet** (optional).

## 13. Sample data (use this verbatim for realism)

- Event: **Nova Sound Festival 2026** — dates: **Fri Jun 12** (Show 1), **Sat Jun 13** (Show 2, selected), **Sun Jun 14** (Show 3), **Thu Jun 11** ("Crew day", not a show day). Counts: 142/320 checked in for Sat 13 (event total 156/320) · 12 pending · 3 declined.
- Guestlists (color · prefix): **Crew** `#F2994A` CRW · **Artists** `#BB6BD9` ART · **VIP** `#4F5BC4` VIP · **Press** `#00B86C` PRS · **Guests** `#95A2B3` GST.
- Items (color · scope): **Backstage wristband** red, all dates · **Parking pass P2** blue `#3B82F6`, date-scoped per day · **Meal voucher** green, date-scoped, 3 per day · **VIP lanyard** indigo, all dates · **Radio** orange, Crew day only.
- Featured attendee: **Anna Berg** — `CRW-42`, anna.berg@stagecrew.nl, Crew, Approved. Sticky fields: Company "StageCrew B.V.", Role "Rigger", License plate "NL-XK-291-P", Call time "07:30". Collapsed extras: Dietary "Vegetarian", Radio channel "Ch 4", Shirt size "M", Arrival "Thu". Items: 1× Backstage wristband (issued 14:31), 3× Meal voucher Sat 13 (2 of 3 issued), 1× Parking pass P2 Sat 13 (not issued), 1× Radio (pending item). Related: **Tom Berg** (`CRW-43`, Assistant, checked in 13:02), **Lisa Vox** (`ART-7`, Artist contact, Pending).
- Checked-in example: **Jordan Lee** `VIP-3`, checked in 14:32 by Gijs, recorded for Sat 13. Pending example: **Sam Carter** `GST-291`. Declined: **Alex Moor** `GST-104`.

## 14. Guardrails — the design must not invent

Do **not** introduce any of the following, even as "nice touches":

- QR / barcode scanning, camera affordances
- Attendee creation or editing of attendee fields
- Bulk / multi-select check-in
- Payments, orders, pricing
- New statuses or extra lifecycle stages (the five §1a stages are the complete set)
- Marketing-style dashboard cards, KPI tiles, decorative analytics or charts
- Shadows, gradients, glassmorphism
- Photo avatars (seeded initials only)
- Stations/entrances, offline indicators, approval workflows beyond the inline Approve/Decline buttons
- Page H1 titles (the breadcrumb is the title) or status-colored item chips (item chips tint by *item* color only)

Stick to the dense, Linear-like operational UI defined above.

## 15. Post-generation audit checklist

Check every delivered frame against this list; fix before finalizing:

- [ ] Desktop shows the workspace sidebar (~240px) with "Check-in" active under Operations
- [ ] Right pane is present on desktop even with no attendee selected (Door overview)
- [ ] List rows are dense 40px rows (ID · circle · avatar · name · guestlist dot · item chips · time)
- [ ] Search is the primary control and is autofocused (with the `/` hint)
- [ ] Filters sit behind the funnel menu with an active-chips row beneath
- [ ] A date selector exists (per the 1 / 2–5 / >5 tiering) and visibly affects counts, item scoping, and the CTA suffix
- [ ] Checked-in and issued read as independent signals (indigo circle vs green progress) — never merged
- [ ] Pending and declined attendees are visible in the list with their §1a treatments — never hidden or dimmed away
- [ ] Sticky fields are prominent; extra fields sit in a "Show N more fields" collapse matching the attendee detail card
- [ ] Item quantity issue (inline stepper) and undo-issued (destructive confirm with stepper) flows are both represented
- [ ] No action is visible that the §2 matrix says the viewer can't perform; read-only variants keep the facts
- [ ] Mobile uses the list ⇄ detail in-place swap with a sticky action bar — the detail is not a bottom sheet
- [ ] Add item is a modal dialog on desktop and a bottom sheet on mobile
- [ ] Every required frame exists in both light and dark with the §4 token values
