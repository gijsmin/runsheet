import { useEffect } from "react";

/** Applies an external-surface page background while the caller is mounted. */
export const useExternalPageBackground = (
  background: string | null | undefined,
) => {
  useEffect(() => {
    if (!background || typeof document === "undefined") return;
    const root = document.documentElement;
    const previous = root.style.getPropertyValue("--external-page-bg");
    root.style.setProperty("--external-page-bg", background);
    return () => {
      if (previous) {
        root.style.setProperty("--external-page-bg", previous);
      } else {
        root.style.removeProperty("--external-page-bg");
      }
    };
  }, [background]);
};
