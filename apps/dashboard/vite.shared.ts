import { fileURLToPath } from "node:url";
import type { UserConfig } from "vite";

export const dashboardViteResolve = {
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
    dedupe: ["react", "react-dom"],
  },
} satisfies Pick<UserConfig, "resolve">;
