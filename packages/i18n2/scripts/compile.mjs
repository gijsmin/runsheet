// Compiles the inlang project with the URL locale strategy. The CLI exposes
// `--strategy` but not `--urlPatterns`, and the default patterns prefix the base
// locale (`/en/...`); we want English at the root and Dutch under `/nl`, so we drive
// the programmatic compiler instead.
//
//   strategy: url -> cookie -> baseLocale
//     - server: locale comes from the request URL (set into AsyncLocalStorage by the
//       paraglideMiddleware in apps/web/src/server.ts) — concurrency-safe under prerender.
//     - client: locale comes from window.location, so getLocale() matches the
//       prerendered page during hydration with no per-call { locale } argument.

import { compile } from "@inlang/paraglide-js";

await compile({
  project: "./project.inlang",
  outdir: "./src/paraglide",
  strategy: ["url", "cookie", "baseLocale"],
  urlPatterns: [
    {
      pattern: "/:path(.*)?",
      localized: [
        // Order matters — first match wins. Dutch is prefixed; English is the
        // unprefixed catch-all (so `/`, `/404`, and any other path resolve to en).
        ["nl", "/nl/:path(.*)?"],
        ["en", "/:path(.*)?"],
      ],
    },
  ],
});

console.info("[i18n2] compiled inlang project (strategy: url, cookie, baseLocale)");
