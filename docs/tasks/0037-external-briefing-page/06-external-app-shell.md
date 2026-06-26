# 06. External app shell (`apps/external`)

## Objective

Scaffold the new **`apps/external`** runtime app (served at `external.runsheet.events`) — the home for
public / personal-link surfaces, starting with attendee briefings — and implement the `/b/:accessKey`
landing that scrubs the access key from the URL, holds it in memory, and calls
`POST /external/briefing/resolve` with body `{ key }`, rendering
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
- Task 03 (`POST /external/briefing/resolve` contract: body `{ key }` → `ok|unavailable|no_template|429`).
- Design (states + framing): [`briefing.png`](../../designs/external/briefing/briefing.png),
  [`briefing.mobile.png`](../../designs/external/briefing/briefing.mobile.png),
  [`briefing.html`](../../designs/external/briefing/briefing.html).
- Spec §"Access Model" (leakage controls), §"API or Handler Changes" ("Public transport"),
  §"UI Notes" (external page).

## Scope

1. **Scaffold `apps/external`:** Vite + React + TanStack Router, modeled on `apps/web`’s
   package/tsconfig/build. **Non-credentialed:** no urql, no cookies, no auth middleware, no dashboard
   layout. Add dev/build scripts and register it in the workspace + turbo pipeline.
2. **Route `/b/:accessKey`** (OQ-C clean URL): on mount, the **landing** —
   - reads `:accessKey`, copies it into in-memory state,
   - immediately `history.replaceState`s the URL to a key-free path (e.g. `/b`),
   - sets `Referrer-Policy: no-referrer` behavior for outbound requests (the landing should be a
     no-subresource shell so the key never leaks via a referrer or a third-party request),
   - calls `POST /external/briefing/resolve` with the in-memory key in the JSON body `{ key }`.
   Document the fragment `/b#<accessKey>` alternative in a comment as the lower-log-risk variant if
   chosen in task 01.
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

- **Leak controls (mirror 0033):** the access key must never enter the API request **path** or query; it
  travels only in the `POST /external/briefing/resolve` JSON body. Scrub the URL before the first network
  call resolves. Keep the key in memory (component/router state), never in
  `localStorage`/`sessionStorage`.
- **Caching (per spec §Logging and Caching Stance):** serve **static assets** (hashed bundles/fonts/images)
  with `Cache-Control: public, max-age=31536000, immutable`; serve the **`/b/:accessKey` route document**
  with `Cache-Control: no-store`. The personalized model comes from the `no-store` API and is never cached.
- Keep the app dependency-light: it must not transitively pull in dashboard-only packages. The app-local
  briefing renderer (task 07; relocated into `apps/external` on `2026-06-26`) is the only briefing-specific
  UI dependency.
- Mobile-first: the shell targets ~320–414px first (per `briefing.mobile.png`), expanding to the
  720px desktop container in task 07.
- Treat all four states as first-class (no blank screens); the unavailable copy is generic and gives
  no enumeration signal.

## Acceptance criteria

- [ ] `apps/external` exists (Vite + React + TanStack Router), is registered in the workspace + turbo,
      has dev/build scripts, and builds independently of dashboard auth/chrome.
- [ ] `/b/:accessKey` scrubs the key from the URL (`history.replaceState`), keeps it in memory only, and
      calls `POST /external/briefing/resolve` with body `{ key }`; the key never appears in the request
      path/query or in storage.
- [ ] Loading / `ok` / `unavailable` / `no_template` / `429` states all render, mobile-first, with no
      dashboard chrome, nav, sidebar, profile, or partner/order UI.
- [ ] The app consumes `@runsheet/ui` + `styles.css`; its origin uses the external carve-out, not
      `DASHBOARD_ORIGIN`.
- [ ] Static assets are served `public, max-age=31536000, immutable`; the `/b/:accessKey` route document is
      `no-store` (the personalized briefing model is never HTTP-cached).
- [ ] Folder/routing structure leaves room for later portals/forms without shipping them.

## Tests

- **Frontend logic-only (`*.test.ts`):** the landing reducer/state machine — key captured → URL
  scrubbed → POST body set; state transitions for `ok`/`unavailable`/`no_template`/`429`. **No JSX render
  tests** (visual verification is task 07 / manual QA).
- **Build:** `apps/external` typechecks and builds; it imports no dashboard auth/session/urql modules
  (assert via a dependency/lint check if available).

## Dependencies & order

- **Depends on:** 03 (the endpoint it calls). **Blocks:** 07 (renderer mounts in this shell), 08
  (preview parity). Land after 03.
