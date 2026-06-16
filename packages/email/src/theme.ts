/**
 * Design tokens for Runsheet transactional emails.
 *
 * Source of truth: docs/designs/emails/*.html|*.png.
 * Tokens are exported as plain JS so the React Email components — which
 * style everything via inline `style={}` objects — and tests can consume
 * them from one place. Mobile overrides live in styles/mobile.ts and are
 * injected once via `<Head><style>` in BaseLayout.
 */

export const colors = {
  appBg: "#F4F4F5",
  cardBg: "#FFFFFF",
  subtleBg: "#fcfcfd",
  textPrimary: "#18181B",
  textSecondary: "#5A5A60",
  textMuted: "#8A8A90",
  accent: "#5E6AD2",
  accentSoft: "#ECEDFB",
  accentText: "#FFFFFF",
  success: "#15824B",
  successBg: "#E5F5EC",
  successText: "#0E5A35",
  warning: "#d4b497",
  warningBg: "#FAEFDE",
  warningText: "#6E3B0B",
  danger: "#C8362D",
  dangerText: "#FFFFFF",
  border: "rgba(0,0,0,0.09)",
  borderSolid: "#E8E8EA",
  secondaryBorder: "rgba(0,0,0,0.14)",
  secondaryBorderSolid: "#DBDBDD",
} as const;

export const radii = {
  card: "12px",
  button: "8px",
  callout: "8px",
  metadata: "10px",
  logo: "6px",
} as const;

export const sizing = {
  cardMaxWidth: "560px",
  logoSquare: "22px",
} as const;

export const fontFamily =
  '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
export const typography = {
  title: {
    fontSize: "22px",
    lineHeight: "1.25",
    fontWeight: 600,
    letterSpacing: "-0.018em",
  },
  subtitle: {
    fontSize: "14px",
    lineHeight: "1.55",
    fontWeight: 400,
  },
  body: {
    fontSize: "14px",
    lineHeight: "1.6",
    fontWeight: 400,
  },
  eyebrow: {
    fontSize: "11px",
    lineHeight: "1",
    fontWeight: 600,
    letterSpacing: "0.06em",
    textTransform: "uppercase" as const,
  },
  caption: {
    fontSize: "12px",
    lineHeight: "1.55",
    fontWeight: 400,
  },
  code: {
    fontSize: "24px",
    lineHeight: "1",
    fontWeight: 600,
    letterSpacing: "0.22em",
  },
  buttonLabel: {
    fontSize: "14px",
    lineHeight: "1",
    fontWeight: 500,
  },
} as const;
