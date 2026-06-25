import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// Non-credentialed public SPA (external.runsheet.events). No SSR/prerender —
// the `/b/:accessKey` document is personalized and served `no-store`, so it is
// a pure client-routed shell. Caching + SPA fallback live in `public/_headers`
// and `public/_redirects`.
export default defineConfig({
  plugins: [
    tanstackRouter({ target: "react", autoCodeSplitting: true }),
    react(),
    tailwindcss(),
  ],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
    dedupe: ["react", "react-dom"],
  },
  server: {
    port: 3401,
  },
});
