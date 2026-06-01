const DARK_CLASS = "dark";
const QUERY = "(prefers-color-scheme: dark)";

/**
 * Initializes system-preference dark mode by toggling `dark` on `<html>`.
 * Returns a teardown function. SSR-safe — does nothing without `window`.
 */
export const initSystemTheme = (): (() => void) => {
  if (typeof window === "undefined") return () => {};

  const root = document.documentElement;
  const apply = (matches: boolean): void => {
    root.classList.toggle(DARK_CLASS, matches);
  };

  const mql = window.matchMedia(QUERY);
  apply(mql.matches);

  const handler = (event: MediaQueryListEvent): void => apply(event.matches);
  mql.addEventListener("change", handler);
  return () => mql.removeEventListener("change", handler);
};
