import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import type { PluginOption, UserConfig } from "vite";

export const dashboardViteResolve = {
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
    dedupe: ["react", "react-dom"],
  },
} satisfies Pick<UserConfig, "resolve">;

export const createDashboardTailwindPlugin = (): PluginOption => tailwindcss();
