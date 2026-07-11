import type { ThemeScheme } from "./tokens";

export type ThemePreference = "system" | "light" | "dark";

export const THEME_PREFERENCES: readonly ThemePreference[] = [
  "system",
  "light",
  "dark",
];

export const parseThemePreference = (value: string | null): ThemePreference =>
  value === "light" || value === "dark" ? value : "system";

/** Pure resolution: explicit preference wins; System follows the device scheme. */
export const resolveScheme = (
  preference: ThemePreference,
  systemScheme: ThemeScheme | null | undefined,
): ThemeScheme =>
  preference === "system" ? (systemScheme ?? "light") : preference;
