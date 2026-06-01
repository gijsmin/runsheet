import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "@/app/App";
import { installPreloadErrorHandler } from "@/lib/preload-error";
import { initSystemTheme } from "@/lib/theme";
import "@/styles.css";

initSystemTheme();
installPreloadErrorHandler();

const rootElement = document.getElementById("root");
if (!rootElement) {
  throw new Error("#root element not found");
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
