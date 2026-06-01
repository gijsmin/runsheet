import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";
import { normalizeDashboardApiUrl } from "./src/lib/api-url";
import {
  createDashboardTailwindPlugin,
  dashboardViteResolve,
} from "./vite.shared";

const assertBuildApiUrl = (value: string | undefined, mode: string): void => {
  normalizeDashboardApiUrl(value, { mode });
};

export default defineConfig(({ command, mode }) => {
  if (command === "build") {
    const env = loadEnv(mode, process.cwd(), "");
    assertBuildApiUrl(env.VITE_API_URL, mode);
  }

  return {
    plugins: [
      tanstackRouter({
        target: "react",
        autoCodeSplitting: true,
      }),
      react(),
      createDashboardTailwindPlugin(),
    ],
    ...dashboardViteResolve,
    server: {
      port: 3300,
    },
  };
});
