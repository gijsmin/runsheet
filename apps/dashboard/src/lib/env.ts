// Centralised dashboard environment configuration.
//
// The dashboard talks to one API origin at a time. `VITE_API_URL` is the
// **base** origin (no path) — the GraphQL endpoint and the REST refresh route
// are derived from it. Picking a mode at build/dev time selects which file
// Vite loads:
//
//   pnpm dev                          → .env (local fallback to localhost:3000)
//   pnpm --filter @runsheet/dashboard build           → .env.production
//   pnpm --filter @runsheet/dashboard build:staging   → .env.staging
//
// Any committed `VITE_API_URL` becomes a public asset of the built bundle.
// Never put secrets behind a `VITE_` prefix — Vite inlines them at build.

import { DEFAULT_API_URL, normalizeDashboardApiUrl } from "@/lib/api-url";

/** Base API origin (no trailing slash, no path). */
export const apiUrl = normalizeDashboardApiUrl(
  import.meta.env.VITE_API_URL ?? DEFAULT_API_URL,
  { allowLocalhost: import.meta.env.DEV || import.meta.env.MODE === "test" },
);

/** Full GraphQL endpoint URL. */
export const graphqlUrl = `${apiUrl}/graphql`;

/** Full REST CSRF bootstrap endpoint URL. */
export const csrfBootstrapUrl = `${apiUrl}/auth/csrf`;

/** Full REST refresh endpoint URL — invoked by `@urql/exchange-auth`. */
export const refreshUrl = `${apiUrl}/auth/refresh`;
