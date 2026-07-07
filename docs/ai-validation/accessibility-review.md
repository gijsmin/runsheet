# Runsheet — Accessibility Review (basic)

Keyboard, focus, labels, ARIA, and obvious contrast checks from the 2026-07-07
validation (Playwright/Chromium accessibility tree + computed styles). This is a
**basic** pass, not a full WCAG audit. Finding IDs link to [`findings.md`](./findings.md).

## Keyboard navigation — good
- Tab order follows the visual/sidebar order (workspace switcher → Events → Partners → Activity → …). No keyboard traps encountered.
- Keyboard shortcuts exist and are discoverable via on-screen badges: `/` (focus search — verified on Check-in), `C` (create event), `I` (invite member), plus per-group quick-add.
- Row/actions are real buttons/links with roles, so they're reachable.

## Focus management — good
- `:focus-visible` matches on tabbed elements and renders a **clearly visible ring** (box-shadow based; `outline` is `none` but the ring is present and high-contrast). Evidence: `screenshots/22-keyboard-focus.png` (ring on the "Activity" link).
- **Dialog focus is handled well:** the template "Preview as attendee" modal traps focus and, on Escape, **returns focus to the trigger button** ("Preview as"). This is the correct pattern.

## Labels & accessible names — mostly good, some noise
- Buttons and links have sensible accessible names ("Create event", "Invite member I", "Open CRW-6, Karla Kreiger", "Actions for BrightLine Security").
- Form fields are labelled (Name, Email, Workspace name, etc.).
- **Issues:**
  - **Combobox raw-value leak (AI-VAL-013):** base-ui comboboxes expose an adjacent textbox containing the raw value (a UUID, or an uppercase enum like `AGENCY`). A screen reader can read "98b3a706-07f6-…" instead of the human label. Systemic across create-attendee, invite, create-partner.
  - **Glued heading counts (AI-VAL-015):** "Assigned items3", "Related attendees1" are announced as one token; inconsistent with the spaced "Remarks 1".
  - **Triple email (AI-VAL-020):** pending-invite rows repeat the email 3× in the accessible name (avatar alt + name + sub-label).

## ARIA & validation association — needs work
- **`aria-invalid` / `aria-describedby` not set on invalid fields (AI-VAL-014):** on failed submit the error text is visible but the input keeps `aria-invalid="false"` and no `aria-describedby` links the message. Screen-reader users may not get the error tied to the field. Seen on Partner name and Invite email.
- **Destructive confirm uses `role="dialog"` not `role="alertdialog"` (AI-VAL-032):** the "Deactivate workspace?" type-to-confirm should announce assertively.
- Menus, tablists, switches, radios expose correct roles (`menu`, `menuitemradio`, `tablist/tab`, `switch`, `combobox`, `listbox/option`) — the component library is doing the right thing structurally.

## Contrast — no obvious failures spotted
- Text and controls appeared to meet contrast at a glance in light mode (the only theme exercised). Status badges (Upcoming/Past/Draft/Approved/Pending/Declined) use color + text, not color alone — good.
- **Not rigorously measured**; dark mode was not exercised. A dedicated contrast audit (both themes) is recommended before launch. (Prior project notes mention axe false-positives during framer-motion animations — verify at rest.)

## Screen-reader-name concerns (summary)
| Concern | Finding |
| --- | --- |
| Combobox announces UUID/enum, not label | AI-VAL-013 |
| Error text not associated with field | AI-VAL-014 |
| Count glued to heading name | AI-VAL-015 |
| Email announced 3× on invite rows | AI-VAL-020 |
| Destructive confirm not `alertdialog` | AI-VAL-032 |

## Not covered
- Full WCAG 2.1 AA audit, dark-mode contrast, real screen-reader (VoiceOver/NVDA) pass, reduced-motion, zoom/reflow at 200–400%, form error-summary navigation. Recommend a focused a11y pass on the combobox pattern and validation-error association since both are systemic.
