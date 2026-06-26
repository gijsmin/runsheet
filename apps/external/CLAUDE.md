# CLAUDE.md — apps/external

The public, **non-credentialed** runtime app for attendee personal-link surfaces,
served at `external.runsheet.events`. It starts with the attendee **briefing**
(`/b/:accessKey`); `/a` (attendee), `/f` (forms), `/o` (orders) are reserved.

Read the shared guidance first: [`docs/ai/ENTRYPOINTS.md`](../../docs/ai/ENTRYPOINTS.md)
and the [operating manual](../../docs/dev/operating-manual.md). Spec:
[0037](../../docs/specs/0037-external-briefing-page.md).

## Stack

Vite + React 19 + **TanStack Router** (file-based; generated `routeTree.gen.ts`) +
**TanStack Query**. No urql, no auth/session, no cookies. Design tokens come from
`@runsheet/ui/styles.css` (the shared design-system seam); the `Spinner` primitive
is the only `@runsheet/ui` *component* used — the template renderer is app-local.

## Folder structure — flat, no feature folders

```
src/
  app/         query-client.ts · providers.tsx · router.tsx
  lib/         env.ts · cn.ts · api/{client,types}.ts · queries/briefing.ts
  pages/       briefing-page.tsx · briefing-states.ts
  components/  external-state-page.tsx · powered-by-runsheet.tsx · template-renderer/
  routes/      __root.tsx · index.tsx · b.$accessKey.tsx
  main.tsx · styles.css
```

Do **not** reintroduce `modules/<feature>/` feature folders. Add a surface as flat
files alongside the existing ones.

## Generic vs surface-specific naming

The reserved `/a` `/f` `/o` surfaces will reuse the same infrastructure, so name
cross-surface code **generically** and keep surface code named for its surface:

- **Generic (reuse as-is):** `app/*`, `lib/{env,cn}.ts`,
  `lib/api/{client,types}.ts` (no surface types here),
  `components/external-state-page.tsx`, `components/powered-by-runsheet.tsx`.
- **Briefing-specific:** `lib/queries/briefing.ts`, `pages/briefing-page.tsx` +
  `pages/briefing-states.ts`, `routes/b.$accessKey.tsx`, `components/template-renderer/`.
- A second surface adds `lib/queries/<surface>.ts`, `pages/<surface>-page.tsx`,
  `routes/<x>.$accessKey.tsx` — no renames. Promote the renderer's page shell to a
  generic `external-page-shell` only when a second surface actually needs it.

## TanStack Query

- One app-level `QueryClient` ([`app/query-client.ts`](src/app/query-client.ts)),
  wrapped by `QueryClientProvider` in [`app/providers.tsx`](src/app/providers.tsx).
- Defaults are tuned for a **request lifecycle, not a long-lived personalized
  cache**: `staleTime: 0`, `gcTime: 5m`, `retry: false`, no refetch on
  focus/reconnect/mount. The cache is **never persisted**.
- Data access goes through **query-option factories** under `lib/queries/`
  (e.g. `briefingQueryOptions(key)`), consumed with `useQuery`.
- **Never put a secret (the access key) in a query key.** Use a generic key
  (`["briefing","resolve"]`) and pass the key to the queryFn via closure; `enabled`
  guards the no-key case.

## Security (personal links)

- The access key is sent to the API **only in the POST body** (`postJson`), never
  in the API path/query. It **does** stay in the browser URL (`/b/:accessKey`): the
  key is **not** scrubbed or redirected away, for valid and invalid keys alike.
- `index.html` sets `<meta name="referrer" content="no-referrer">` + `noindex,
  nofollow`, so the key-bearing URL is not sent as a Referer on outbound requests
  nor indexed. The accepted cost (spec 0037 §Logging) is the URL appearing in
  browser history / edge / low-level access logs.
- All requests are non-credentialed: `credentials: "omit"`, no cookies. **Never**
  write the key to `localStorage`/`sessionStorage` — it lives only in the URL and
  in-memory query state.
- Failure copy gives **no enumeration signal** (a bad key, a gated attendee, and a
  missing event all read as "unavailable"); 429 → "too many requests".

## Template renderer (app-local)

Lives in [`components/template-renderer/`](src/components/template-renderer/) — it
was un-shared from `@runsheet/ui/briefing` (external is its only consumer) and is
generic (orders render the same resolved-document model; briefing is the first
consumer). **Do not import `@runsheet/ui/briefing`; it no longer exists.** It renders
the resolved `TemplateRenderModel` as typed nodes only — no `dangerouslySetInnerHTML`,
unknown node
kinds skipped defensively (`default: return null`), no QR, no inferred CTA.
Dependency-light: React + a few lucide icons + the local `cn` ([`lib/cn.ts`](src/lib/cn.ts)).

## Tests

Node-env Vitest only (`vitest.config.ts`: `environment: "node"`, `*.test.ts`). **No
jsdom, no React Testing Library, no `.test.tsx`.** Keep testable logic in pure,
dependency-injected helpers (inject `fetch` / `History` / storage) and co-locate the
test as `*.test.ts`. Component rendering is verified by build / manual QA, not unit
tests.

## Commands

- `pnpm --filter @runsheet/external dev` (port 3401) · `build` · `typecheck` · `test` · `lint`
- After adding/removing a route file: `pnpm --filter @runsheet/external routes:generate`
  (or `pnpm codegen`). Never hand-edit `src/routeTree.gen.ts`.
