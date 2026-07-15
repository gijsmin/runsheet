/**
 * Semantic design tokens ported from the dashboard design system
 * (packages/ui/src/styles.css — light `:root` and `.dark` blocks). Values are
 * the brand palette's intent, not browser CSS. All colors flow through these
 * tokens; components never hardcode hex values.
 */

export type ThemeScheme = "light" | "dark";

export type ColorTokens = {
  background: string;
  surface: string;
  elevatedSurface: string;
  subtleSurface: string;
  text: string;
  secondaryText: string;
  mutedText: string;
  border: string;
  strongBorder: string;
  /** Brand fill used behind high-contrast button text. */
  accent: string;
  /** Brand color used for links, icons, and text on neutral surfaces. */
  accentText: string;
  accentPressed: string;
  accentSubtle: string;
  onAccent: string;
  destructive: string;
  destructiveBackground: string;
  success: string;
  warning: string;
  inputBackground: string;
  selectedRow: string;
  pressedRow: string;
  pendingSync: string;
  conflict: string;
  offline: string;
  /** Overlay tint composited over blur/glass so chrome text keeps contrast. */
  surfaceGlass: string;
  surfaceGlassStrong: string;
};

export const lightColors: ColorTokens = {
  background: "#fcfcfd",
  surface: "#ffffff",
  elevatedSurface: "#ffffff",
  subtleSurface: "#f7f7f8",
  text: "#1c1c1d",
  secondaryText: "#5e5e5e",
  mutedText: "#6f6f6f",
  border: "rgba(0,0,0,0.09)",
  strongBorder: "rgba(0,0,0,0.14)",
  accent: "#4f5bc4",
  accentText: "#4f5bc4",
  accentPressed: "#4348a8",
  accentSubtle: "#ebecfb",
  onAccent: "#ffffff",
  destructive: "#c2362f",
  destructiveBackground: "#c2362f",
  success: "#00b86c",
  warning: "#f2c94c",
  inputBackground: "#ffffff",
  selectedRow: "#ebecfb",
  pressedRow: "rgba(0,0,0,0.04)",
  pendingSync: "#f2994a",
  conflict: "#eb5757",
  offline: "#95a2b3",
  surfaceGlass: "rgba(252,252,253,0.9)",
  surfaceGlassStrong: "rgba(252,252,253,0.95)",
};

export const darkColors: ColorTokens = {
  background: "#0f0f10",
  surface: "#16181f",
  elevatedSurface: "#16181f",
  subtleSurface: "#08090c",
  text: "#f7f8f8",
  secondaryText: "#d0d6e0",
  mutedText: "#8a8f98",
  border: "#23252a",
  strongBorder: "#2d2f34",
  accent: "#5662c7",
  accentText: "#9da5ff",
  accentPressed: "#4348a8",
  accentSubtle: "rgba(94,106,210,0.18)",
  onAccent: "#ffffff",
  destructive: "#eb5757",
  destructiveBackground: "#c2362f",
  success: "#00b86c",
  warning: "#f2c94c",
  inputBackground: "#16181f",
  selectedRow: "rgba(94,106,210,0.18)",
  pressedRow: "rgba(255,255,255,0.06)",
  pendingSync: "#f2994a",
  conflict: "#eb5757",
  offline: "#62666d",
  surfaceGlass: "rgba(15,15,16,0.72)",
  surfaceGlassStrong: "rgba(15,15,16,0.88)",
};

/**
 * Guestlist identity colors for lists with no server-set color. Data encoding,
 * not decoration: a stable hash picks one, so a guestlist keeps its color
 * across devices. Per-scheme so each hue clears ≥3:1 against its surface
 * (darker on light, lighter on dark) — contrast-test enforced.
 */
export const guestlistPalette: Record<ThemeScheme, readonly string[]> = {
  light: [
    "#4f5bc4",
    "#0e7490",
    "#15803d",
    "#b45309",
    "#be123c",
    "#7c3aed",
    "#2563eb",
    "#475569",
  ],
  dark: [
    "#9da5ff",
    "#5eead4",
    "#86efac",
    "#fcd34d",
    "#fda4af",
    "#d8b4fe",
    "#93c5fd",
    "#cbd5e1",
  ],
};

/** Scheme-independent dimensions. Sizes scale with the OS font settings. */
const dimensions = {
  spacing: { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 },
  radius: { sm: 6, md: 8, lg: 12, xl: 16 },
  fontSize: { small: 12, caption: 13, body: 15, heading: 17, title: 22 },
  controlHeight: { sm: 36, md: 44 },
  listRowMinHeight: 56,
  /** Compact operational rows (attendee list) — denser than settings rows. */
  listRowMinHeightCompact: 52,
  iconSize: { sm: 16, md: 20, lg: 24 },
  /** Minimum practical touch target for operational actions. */
  touchTarget: 44,
  /**
   * One shared layout grid so screens don't each pick their own padding.
   * Toolbar and list rows share `screenInsetH`; forms align labels/controls to
   * the same content edge; action bars align with content.
   */
  layout: {
    screenInsetH: 16,
    sectionGap: 24,
    fieldGap: 16,
    toolbarGap: 8,
    rowInsetH: 16,
    rowInsetV: 8,
    footerSpacing: 12,
    tabBarClearance: 16,
  },
  /** Opacity applied to disabled controls (single source for the value). */
  disabledOpacity: 0.5,
} as const;

/**
 * Named typography roles. OS font scaling stays ON everywhere; content roles
 * honour the full 200% (WCAG 1.4.4) while dense list/chrome roles cap at
 * 1.4–1.6 so operational rows grow (via minHeight) without clipping.
 */
export type TypographyRole =
  | "screenTitle"
  | "navTitle"
  | "sectionTitle"
  | "body"
  | "bodyEmphasis"
  | "secondaryBody"
  | "caption"
  | "button"
  | "input"
  | "listPrimary"
  | "listSecondary"
  | "status";

type TypographyStyle = {
  fontSize: number;
  fontWeight: "400" | "500" | "600" | "700";
  maxFontSizeMultiplier: number;
};

export const typography: Record<TypographyRole, TypographyStyle> = {
  screenTitle: { fontSize: 22, fontWeight: "700", maxFontSizeMultiplier: 1.6 },
  navTitle: { fontSize: 17, fontWeight: "600", maxFontSizeMultiplier: 1.4 },
  sectionTitle: { fontSize: 12, fontWeight: "600", maxFontSizeMultiplier: 1.6 },
  body: { fontSize: 15, fontWeight: "400", maxFontSizeMultiplier: 2.0 },
  bodyEmphasis: { fontSize: 15, fontWeight: "600", maxFontSizeMultiplier: 2.0 },
  secondaryBody: {
    fontSize: 15,
    fontWeight: "400",
    maxFontSizeMultiplier: 2.0,
  },
  caption: { fontSize: 13, fontWeight: "400", maxFontSizeMultiplier: 1.8 },
  button: { fontSize: 15, fontWeight: "600", maxFontSizeMultiplier: 1.6 },
  input: { fontSize: 15, fontWeight: "400", maxFontSizeMultiplier: 2.0 },
  listPrimary: { fontSize: 15, fontWeight: "500", maxFontSizeMultiplier: 1.6 },
  listSecondary: {
    fontSize: 13,
    fontWeight: "400",
    maxFontSizeMultiplier: 1.6,
  },
  status: { fontSize: 13, fontWeight: "400", maxFontSizeMultiplier: 1.6 },
};

export type ThemeTokens = {
  scheme: ThemeScheme;
  colors: ColorTokens;
} & typeof dimensions;

export const themeForScheme = (scheme: ThemeScheme): ThemeTokens => ({
  scheme,
  colors: scheme === "dark" ? darkColors : lightColors,
  ...dimensions,
});
