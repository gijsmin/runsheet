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
  /** Amber text for awaiting-approval states (attendees, item units). */
  pendingApproval: string;
  /** Fill behind the "Needs review" decision banner. */
  pendingApprovalSubtle: string;
  inputBackground: string;
  /** Track behind segmented controls — darker than subtleSurface so the
      white selected segment reads on the grouped background. */
  controlTrack: string;
  selectedRow: string;
  pressedRow: string;
  pendingSync: string;
  conflict: string;
  /** Fill behind the inline changed-elsewhere conflict banner. */
  conflictSubtle: string;
  offline: string;
  /** Dim layer behind bottom sheets. */
  backdrop: string;
};

export const lightColors: ColorTokens = {
  background: "#f3f3f4",
  surface: "#ffffff",
  elevatedSurface: "#ffffff",
  subtleSurface: "#f6f6f8",
  text: "#1c1c1d",
  secondaryText: "#5e5e5e",
  mutedText: "#8f8f97",
  border: "#e8e8ec",
  strongBorder: "#d9d9df",
  accent: "#616acb",
  // Slightly darker than the fill so link text clears WCAG AA on the grouped
  // background (#f3f3f4), not just on white cards.
  accentText: "#5a62c5",
  accentPressed: "#4f57ad",
  accentSubtle: "#ececf8",
  onAccent: "#ffffff",
  destructive: "#b74a35",
  destructiveBackground: "#b74a35",
  success: "#438856",
  warning: "#f2c94c",
  pendingApproval: "#846425",
  pendingApprovalSubtle: "#faf4e6",
  inputBackground: "#ffffff",
  controlTrack: "#eaeaee",
  selectedRow: "#efeff1",
  pressedRow: "rgba(0,0,0,0.04)",
  pendingSync: "#c47c34",
  conflict: "#b74a35",
  conflictSubtle: "#f7e9e5",
  offline: "#95a2b3",
  backdrop: "rgba(0,0,0,0.35)",
};

export const darkColors: ColorTokens = {
  background: "#0f0f10",
  surface: "#16181f",
  elevatedSurface: "#16181f",
  subtleSurface: "#1d1f26",
  text: "#f7f8f8",
  secondaryText: "#d0d6e0",
  mutedText: "#8a8f98",
  border: "#23252a",
  strongBorder: "#2d2f34",
  accent: "#5560c0",
  accentText: "#9da5ff",
  accentPressed: "#4f57ad",
  accentSubtle: "rgba(97,106,203,0.24)",
  onAccent: "#ffffff",
  destructive: "#e08972",
  destructiveBackground: "#b74a35",
  success: "#6fbc87",
  warning: "#f2c94c",
  pendingApproval: "#d6b567",
  pendingApprovalSubtle: "rgba(212,180,106,0.14)",
  inputBackground: "#16181f",
  controlTrack: "#23252c",
  selectedRow: "rgba(255,255,255,0.07)",
  pressedRow: "rgba(255,255,255,0.06)",
  pendingSync: "#d99a55",
  conflict: "#e08972",
  conflictSubtle: "rgba(224,137,114,0.14)",
  offline: "#62666d",
  backdrop: "rgba(0,0,0,0.5)",
};

/**
 * Guestlist identity colors for lists with no server-set color. Data encoding,
 * not decoration: a stable hash picks one, so a guestlist keeps its color
 * across devices. Per-scheme so each hue clears ≥3:1 against its surface
 * (darker on light, lighter on dark) — contrast-test enforced.
 */
export const guestlistPalette: Record<ThemeScheme, readonly string[]> = {
  light: [
    "#4673d7",
    "#4c9c87",
    "#775ed4",
    "#c3609a",
    "#b8862f",
    "#15803d",
    "#be123c",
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
  radius: { sm: 6, md: 8, lg: 12, xl: 16, sheet: 24, pill: 999 },
  fontSize: { small: 12, caption: 13, body: 15, heading: 17, title: 22 },
  controlHeight: { sm: 36, md: 44 },
  /** Floating "add" action — 56pt square, radius.xl corners. */
  fabSize: 56,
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
    sheetInsetH: 16,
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
  | "largeTitle"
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
  largeTitle: { fontSize: 28, fontWeight: "700", maxFontSizeMultiplier: 1.4 },
  screenTitle: { fontSize: 22, fontWeight: "700", maxFontSizeMultiplier: 1.6 },
  navTitle: { fontSize: 17, fontWeight: "600", maxFontSizeMultiplier: 1.4 },
  sectionTitle: { fontSize: 15, fontWeight: "400", maxFontSizeMultiplier: 1.6 },
  body: { fontSize: 17, fontWeight: "400", maxFontSizeMultiplier: 2.0 },
  bodyEmphasis: { fontSize: 17, fontWeight: "600", maxFontSizeMultiplier: 2.0 },
  secondaryBody: {
    fontSize: 15,
    fontWeight: "400",
    maxFontSizeMultiplier: 2.0,
  },
  caption: { fontSize: 13, fontWeight: "400", maxFontSizeMultiplier: 1.8 },
  button: { fontSize: 17, fontWeight: "600", maxFontSizeMultiplier: 1.6 },
  input: { fontSize: 17, fontWeight: "400", maxFontSizeMultiplier: 2.0 },
  listPrimary: { fontSize: 17, fontWeight: "600", maxFontSizeMultiplier: 1.6 },
  listSecondary: {
    fontSize: 15,
    fontWeight: "400",
    maxFontSizeMultiplier: 1.6,
  },
  status: { fontSize: 15, fontWeight: "400", maxFontSizeMultiplier: 1.6 },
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
