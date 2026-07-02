import tailwindcss from "@tailwindcss/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";
import { normalizeDashboardApiUrl } from "./src/lib/api-url";
import { dashboardViteResolve } from "./vite.shared";

const dashboardManualChunks = (id: string): string | undefined => {
  if (!id.includes("/node_modules/")) return undefined;
  if (
    id.includes("/react/") ||
    id.includes("/react-dom/") ||
    id.includes("/scheduler/")
  ) {
    return "vendor-react";
  }
  if (id.includes("/@tanstack/")) return "vendor-router";
  if (id.includes("/@runsheet/ui/")) return "vendor-ui-kit";
  if (id.includes("/@runsheet/i18n/")) return "vendor-i18n";
  if (id.includes("/@runsheet/validation/") || id.includes("/zod/")) {
    return "vendor-validation";
  }
  if (id.includes("/lucide-react/")) return "vendor-icons";
  if (
    id.includes("/react-hook-form/") ||
    id.includes("/@hookform/") ||
    id.includes("/sonner/")
  ) {
    return "vendor-forms";
  }
  if (id.includes("/@dnd-kit/")) return "vendor-dnd";
  if (id.includes("/@tiptap/") || id.includes("/prosemirror-")) {
    return "vendor-editor";
  }
  if (id.includes("/@floating-ui/") || id.includes("/@base-ui-components/")) {
    return "vendor-ui";
  }
  if (
    id.includes("/urql/") ||
    id.includes("/@urql/") ||
    id.includes("/graphql/") ||
    id.includes("/wonka/")
  ) {
    return "vendor-graphql";
  }
  return "vendor";
};

const dashboardManualChunks = (id: string): string | undefined => {
  if (!id.includes("/node_modules/")) return undefined;
  if (
    id.includes("/react/") ||
    id.includes("/react-dom/") ||
    id.includes("/scheduler/")
  ) {
    return "vendor-react";
  }
  if (id.includes("/@tanstack/")) return "vendor-router";
  if (id.includes("/@runsheet/ui/")) return "vendor-ui-kit";
  if (id.includes("/@runsheet/i18n/")) return "vendor-i18n";
  if (id.includes("/@runsheet/validation/") || id.includes("/zod/")) {
    return "vendor-validation";
  }
  if (id.includes("/lucide-react/")) return "vendor-icons";
  if (
    id.includes("/react-hook-form/") ||
    id.includes("/@hookform/") ||
    id.includes("/sonner/")
  ) {
    return "vendor-forms";
  }
  if (id.includes("/@dnd-kit/")) return "vendor-dnd";
  if (id.includes("/@tiptap/") || id.includes("/prosemirror-")) {
    return "vendor-editor";
  }
  if (id.includes("/@floating-ui/") || id.includes("/@base-ui-components/")) {
    return "vendor-ui";
  }
  if (
    id.includes("/urql/") ||
    id.includes("/@urql/") ||
    id.includes("/graphql/") ||
    id.includes("/wonka/")
  ) {
    return "vendor-graphql";
  }
  return "vendor";
};

export default defineConfig(({ command, mode }) => {
  if (command === "build") {
    const env = loadEnv(mode, process.cwd(), "");
    normalizeDashboardApiUrl(env.VITE_API_URL, { mode });
  }

  return {
    plugins: [
      tanstackRouter({
        target: "react",
        autoCodeSplitting: true,
      }),
      react(),
      tailwindcss(),
    ],
    ...dashboardViteResolve,
    build: {
      rollupOptions: {
        output: {
          manualChunks: dashboardManualChunks,
        },
      },
    },
    server: {
      port: 3300,
    },
  };
});
