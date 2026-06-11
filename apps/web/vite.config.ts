import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";
import { resolveSiteConfig } from "./src/config/site-env";

export default defineConfig(({ mode }) => {
  // Only PUBLIC_* is exposed to the marketing bundle; the same values drive the
  // build-time sitemap host. See src/config/site-env.ts for the resolution rules.
  const env = loadEnv(mode, process.cwd(), "PUBLIC_");
  const site = resolveSiteConfig(env);

  // hreflang alternates for the two localized pages, emitted into sitemap.xml.
  const alternateRefs = [
    { hreflang: "en", href: `${site.url}/` },
    { hreflang: "nl", href: `${site.url}/nl` },
    { hreflang: "x-default", href: `${site.url}/` },
  ];
  const privacyAlternateRefs = [
    { hreflang: "en", href: `${site.url}/privacy` },
    { hreflang: "nl", href: `${site.url}/nl/privacy` },
    { hreflang: "x-default", href: `${site.url}/privacy` },
  ];

  return {
    envPrefix: ["VITE_", "PUBLIC_"],
    resolve: {
      alias: {
        "@": fileURLToPath(new URL("./src", import.meta.url)),
      },
      dedupe: ["react", "react-dom"],
    },
    server: {
      port: 3400,
    },
    plugins: [
      // Static prerender: emit real HTML for every route (no runtime server). The
      // static dist/client deploys to Cloudflare Pages via wrangler direct upload.
      tanstackStart({
        prerender: {
          enabled: true,
          crawlLinks: true,
          autoSubfolderIndex: true,
          failOnError: true,
        },
        sitemap: {
          enabled: true,
          host: site.url,
        },
        pages: [
          { path: "/", sitemap: { alternateRefs } },
          { path: "/nl", sitemap: { alternateRefs } },
          {
            path: "/privacy",
            sitemap: { alternateRefs: privacyAlternateRefs },
          },
          {
            path: "/nl/privacy",
            sitemap: { alternateRefs: privacyAlternateRefs },
          },
          // Write the 404 straight to dist/client/404.html for the static fallback.
          {
            path: "/404",
            prerender: { enabled: true, outputPath: "404.html" },
            sitemap: { exclude: true },
          },
        ],
      }),
      viteReact(),
      tailwindcss(),
    ],
  };
});
