# 06. External app shell (`apps/external`)

## Objective

Scaffold the new **`apps/external`** runtime app — the home for public / personal-link surfaces,
starting with attendee briefings — and implement the `/b/:code` landing that scrubs the code from the
URL, holds it in memory, and calls `GET /api/briefing` with the `x-briefing-code` header, rendering
loading / unavailable / not-published / rate-limited states. No dashboard chrome, auth, or session.

## Source files & docs

- [`apps/web`](../../../apps/web) — **model the package/tsconfig/Vite/TanStack Router setup on this
  app** (non-credentialed, no urql/cookies). Copy its build/dev scaffolding shape, not its content.
- [`apps/dashboard`](../../../apps/dashboard) — reference **only** for TanStack Router patterns; do
  **not** import its chrome/auth/session/urql.
- [`packages/ui`](../../../packages/ui) — `@runsheet/ui` components + `@runsheet/ui/styles.css`
  (design tokens) for reuse.
- Workspace wiring: root `package.json` / `pnpm-workspace.yaml` / `turbo`/`tsconfig` references (mirror
  how `apps/web` is registered).
- Task 03 (`GET /api/briefing` contract: `x-briefing-code` → `ok|unavailable|no_template|429`).
- Design (states + framing): [`briefing.png`](../../designs/external/briefing/briefing.png),
  [`briefing.mobile.png`](../../designs/external/briefing/briefing.mobile.png),
  [`briefing.html`](../../designs/external/briefing/briefing.html).
- Spec §"Access Model" (leakage controls), §"API or Handler Changes" ("Public transport"),
  §"UI Notes" (external page).

## Scope

1. **Scaffold `apps/external`:** Vite + React + TanStack Router, modeled on `apps/web`’s
   package/tsconfig/build. **Non-credentialed:** no urql, no cookies, no auth middleware, no dashboard
   layout. Add dev/build scripts and register it in the workspace + turbo pipeline.
2. **Route `/b/:code`** (OQ-C path token): on mount, the **landing** —
   - reads `:code`, copies it into in-memory state,
   - immediately `history.replaceState`s the URL to a code-free path (e.g. `/b`),
   - sets `Referrer-Policy: no-referrer` behavior for outbound requests (the landing should be a
     no-subresource shell so the code never leaks via a referrer or a third-party request),
   - calls `GET /api/briefing` with the in-memory code in the `x-briefing-code` header.
   Document the fragment `/b#<code>` alternative in a comment as the lower-log-risk variant if chosen
   in task 01.
3. **States:** loading; `ok` → render (renderer is task 07); `unavailable` → generic unavailable
   message; `no_template` → "Briefing isn't published yet"; `429` → rate-limited message. All states
   are mobile-first and free of dashboard chrome.
4. **Styling base:** consume `@runsheet/ui` + `styles.css`; outer page background and the white content
   container framing land in task 07 but the shell sets up the centered single-column layout.
5. **Env/origin config:** the app's origin is added to the **briefing own-origin carve-out**
   (task 03's `EXTERNAL_ORIGIN`), **not** `DASHBOARD_ORIGIN`. Configure the API base URL via env.
6. **Future-proofing (structure only, no features):** lay out routing/folders so partner order portals
   and public forms can be added later (e.g. a route segment per surface) — but ship **only** briefings.

## Out of scope

- The typed-node renderer + full visual design (task 07).
- Internal preview / dashboard actions (task 08).
- Any authenticated/session behavior, profile/avatar, navigation/sidebar, partner/order UI, forms,
  login/account UI.

## Implementation notes

- **Leak controls (mirror 0033):** the code must never enter the API request **path** or query; only
  the `x-briefing-code` header. Scrub the URL before the first network call resolves. Keep the code in
  memory (component/router state), never in `localStorage`/`sessionStorage`.
- Keep the app dependency-light: it must not transitively pull in dashboard-only packages. The shared
  renderer (task 07) is the only briefing-specific UI dependency.
- Mobile-first: the shell targets ~320–414px first (per `briefing.mobile.png`), expanding to the
  720px desktop container in task 07.
- Treat all four states as first-class (no blank screens); the unavailable copy is generic and gives
  no enumeration signal.

## Acceptance criteria

- [ ] `apps/external` exists (Vite + React + TanStack Router), is registered in the workspace + turbo,
      has dev/build scripts, and builds independently of dashboard auth/chrome.
- [ ] `/b/:code` scrubs the code from the URL (`history.replaceState`), keeps it in memory only, and
      calls `GET /api/briefing` with `x-briefing-code`; the code never appears in the request path/query
      or in storage.
- [ ] Loading / `ok` / `unavailable` / `no_template` / `429` states all render, mobile-first, with no
      dashboard chrome, nav, sidebar, profile, or partner/order UI.
- [ ] The app consumes `@runsheet/ui` + `styles.css`; its origin uses the external carve-out, not
      `DASHBOARD_ORIGIN`.
- [ ] Folder/routing structure leaves room for later portals/forms without shipping them.

## Tests

- **Frontend logic-only (`*.test.ts`):** the landing reducer/state machine — code captured → URL
  scrubbed → header set; state transitions for `ok`/`unavailable`/`no_template`/`429`. **No JSX render
  tests** (visual verification is task 07 / manual QA).
- **Build:** `apps/external` typechecks and builds; it imports no dashboard auth/session/urql modules
  (assert via a dependency/lint check if available).

## Dependencies & order

- **Depends on:** 03 (the endpoint it calls). **Blocks:** 07 (renderer mounts in this shell), 08
  (preview parity). Land after 03.
