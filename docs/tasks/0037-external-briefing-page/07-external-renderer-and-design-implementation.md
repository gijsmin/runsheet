# 07. External renderer and design implementation

> **Update (`2026-06-26`):** the renderer was **un-shared** after this task — it now lives app-local in
> `apps/external/src/components/template-renderer/`, not a shared `@runsheet/ui` module. This supersedes
> "decision I (shared typed-node renderer)" below; external is the only consumer (the dashboard never
> imported it). See the [spec Approval Record](../../specs/0037-external-briefing-page.md). The render
> behavior, model wire contract, and node kinds described here are unchanged.
>
> **Update (`2026-07-06`):** the renderer is re-shared as
> `@runsheet/template-renderer/react` so the external briefing page and dashboard
> preview dialog use the same switch-based React renderer. API email output keeps
> its separate email-safe HTML/text serializer and shares pure presentation
> helpers from `@runsheet/template-renderer`.

## Objective

Implement the **shared typed-node renderer** that turns the resolved render model (task 04) into the
attendee briefing page, matching the external briefing design across desktop and mobile: a centered
**white content box (max-width 720px)** on a configurable outer background, an optional banner image,
the full supported block set, the two smart blocks, and a "Powered by Runsheet" footer — with no
dashboard/profile styling, no raw HTML, and no invented CTAs.

## Source files & docs

- **Design — match these (open the HTML in a browser; it is a compiled SPA bundle, not readable CSS):**
  [`docs/designs/external/briefing/briefing.html`](../../designs/external/briefing/briefing.html),
  [`briefing.png`](../../designs/external/briefing/briefing.png) (desktop),
  [`briefing.mobile.png`](../../designs/external/briefing/briefing.mobile.png) (mobile).
- [`packages/ui`](../../../packages/ui) — `@runsheet/ui` primitives + `styles.css` tokens.
- Render model + block models: task 04 (`apps/api/src/modules/briefing/render/`) and task 05.
- Template style config: `style_configuration` (page/content surfaces, accent/text/border colors,
  content width, radius, padding) from 0031 — used for the configurable outer background, content
  width, and border color.
- App shell: `apps/external` from task 06 (the renderer mounts here).
- Spec §"Rendering Behavior" (no raw HTML; typed nodes), §"UI Notes" (external page).

## Scope

1. **Shared typed-node renderer** (`2026-07-06` — see the top note). The React
   renderer lives in `@runsheet/template-renderer/react` and is consumed by
   `apps/external` plus the dashboard preview dialog. It takes the resolved
   model and emits typed nodes only (**no `dangerouslySetInnerHTML`**).
   **`apps/external` must not import dashboard chrome/auth/session code**.
2. **Page frame (match the design):**
   - Centered **white content container**, **max-width 720px** on desktop; the content box is
     **always white** regardless of theme.
   - **Outer page background is configurable** from the template's `style_configuration` page surface
     (the design bootstrap uses a warm off-white `#efece6`; honor the configured value, neutral
     default otherwise).
   - **Mobile-first single column** (per `briefing.mobile.png`); content fills width with comfortable
     padding at ~320–414px, expanding to the 720px box on desktop.
   - **Optional top event/banner image block** when present (the lavender banner area in the mock);
     omit cleanly when absent.
   - **"Powered by Runsheet" footer** beneath the content box.
3. **Supported blocks (render from the template content model):** text, heading, callout
   (info + warning variants, matching the lavender info / amber warning treatments), button, divider,
   link, email button, image, file-download (bordered row: file icon + name + download affordance).
   The heading-with-accent-colored-name treatment ("Guest list confirmation **Gijs Min**") uses the
   accent color from `style_configuration`.
4. **Smart blocks (visual implementation of task 05's models):** Attendee details (description list:
   desktop label+value same row, mobile stacked, subtle `borderColor` separators, normal text color
   only) and Assigned items (date-grouped, "Event" bucket, fixed-width quantity alignment,
   group separators only, notes below name in smaller normal text). Empty blocks render nothing.
5. **Accessibility:** semantic heading levels; description-list semantics (`<dl>`/`<dt>`/`<dd>`); real
   `<a>` links and `<button>`/link buttons; file downloads as real links with discernible names;
   sufficient color contrast (verify at rest — animation contrast false positives per the a11y memo).

## Out of scope

- **No QR code.**
- **No invented global CTA / ticket button.** A ticket-download button renders **only** if the template
  contains an explicit button or file-download block. The renderer must **not** infer a download from
  assigned items or attendee state.
- **No** dashboard chrome, navigation, sidebar, profile/avatar, partner/order UI, edit/manage controls,
  generic multi-column layout, or generic description-list block.
- Resolution logic (task 04) and access transport (task 03).

## Implementation notes

- The renderer is a **pure function of the resolved model** — no data fetching, no resolution. It maps
  each typed node kind to a presentational component. Unknown/unsupported node kinds are skipped
  (defensive), never rendered as raw HTML.
- **Configurable surfaces:** read background, content width (cap/honor 720px per the design), accent,
  text, and **border** colors from `style_configuration`. The content box stays white even if a page
  background is set. Row separators and dividers use the configured `borderColor` with a neutral
  fallback (no new muted-color setting).
- **File-download block:** render the bordered row exactly as in the design (icon + filename +
  download icon) using the minted `{ url, expiresAt }` from task 04; never expose storage keys; the
  link points at the time-bounded URL.
- **Callouts:** support at least the info (lavender) and warning (amber) tones seen in the design,
  driven by the block's tone attribute — not by inference.
- Verify against both PNGs: desktop card shape/width/spacing/footer, and mobile single-column behavior.
  Note any intentional divergence (e.g. normal-text-color-only smart blocks because the renderer has no
  muted color).

## Acceptance criteria

- [ ] The typed-node renderer lives in `@runsheet/template-renderer/react`;
      `apps/external` imports no dashboard chrome/auth/session code; no
      `dangerouslySetInnerHTML`.
- [ ] Desktop: centered **white** content box, **max-width 720px**, configurable outer background,
      optional banner image, "Powered by Runsheet" footer — matching `briefing.png`.
- [ ] Mobile: single-column, mobile-first layout matching `briefing.mobile.png`.
- [ ] All supported blocks render from the content model: text, heading, callout (info+warning),
      button, divider, link, email button, image, file-download; accent-colored heading name.
- [ ] Attendee details + assigned items render per task 05's visual constraints (description list /
      date-grouped, normal text color only, `borderColor` separators, empty → nothing).
- [ ] **No QR; no inferred/global ticket CTA** — downloads come only from explicit template blocks.
- [ ] Accessibility: semantic headings, `<dl>`/`<dt>`/`<dd>`, real links/buttons, file-download
      semantics, adequate contrast at rest.

## Tests

- **Frontend logic-only (`*.test.ts`):** typed-node → component mapping (kind coverage, unknown-kind
  skip, file block uses minted URL, callout tone mapping, accent/background/border from style config).
- **Visual QA:** compare desktop + mobile against `briefing.png` / `briefing.mobile.png` (and the live
  `briefing.html` in a browser). If Storybook stories are added for the renderer, run story tests; else
  document a manual visual checklist (task 10).
- **A11y:** axe/manual pass at rest (no animation sampling); `<dl>` semantics and link/button roles
  verified.

## Dependencies & order

- **Depends on:** 05 (block models), 06 (shell to mount in). **Blocks:** 08 (reuses the shared
  renderer), 10 (visual QA). Land after 05 + 06.
