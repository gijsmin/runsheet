// Emits environment-specific Cloudflare Pages assets into the static build output after
// `vite build`. Runs in plain Node (post-build), so it reads PUBLIC_* from process.env.
//
// The 404 page and sitemap.xml are produced by the TanStack Start prerender/sitemap (see
// vite.config.ts), so this script only writes robots.txt, _headers, and _redirects.

import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

const outDir = process.env.WEB_OUTPUT_DIR ?? "dist/client";
const siteUrl = (process.env.PUBLIC_SITE_URL ?? "https://runsheet.events").replace(
  /\/+$/,
  "",
);

const robotsTxt = `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl}/sitemap.xml\n`;

const headerLines = [
  "/*",
  "  X-Frame-Options: DENY",
  "  X-Content-Type-Options: nosniff",
  "  Referrer-Policy: strict-origin-when-cross-origin",
  "  Permissions-Policy: camera=(), microphone=(), geolocation=()",
];
headerLines.push(
  "",
  "/assets/*",
  "  Cache-Control: public, max-age=31536000, immutable",
  "",
);

// Canonical-language redirects. English lives at the apex, so /en is an alias for /;
// normalize the Dutch trailing slash to the canonical /nl. Server-side, not client.
const redirects = [
  "/en          /      301",
  "/en/*        /      301",
  "/nl/         /nl    301",
  "",
].join("\n");

await mkdir(outDir, { recursive: true });
await Promise.all([
  writeFile(join(outDir, "robots.txt"), robotsTxt),
  writeFile(join(outDir, "_headers"), `${headerLines.join("\n")}\n`),
  writeFile(join(outDir, "_redirects"), redirects),
]);

console.info(
  `[web] wrote robots.txt + _headers + _redirects to ${outDir}`,
);
