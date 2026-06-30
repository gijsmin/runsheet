/**
 * The effective accent colour of an action button: an explicit per-button
 * override (`accentColor`) when set, otherwise the template's accent colour.
 *
 * This mirrors the email renderer (`apps/api` `email-output.ts`:
 * `block.accentColor ?? style.accentColor`) so the editor card preview and the
 * settings panel show the exact colour the sent email will use — the preview
 * never lies about the rendered result.
 */
export const resolveButtonAccent = (
  accentColor: string | undefined,
  templateAccent: string,
): string => accentColor ?? templateAccent;

/**
 * Inline style for a button rendered in `variant` with `accent`. Shared by the
 * card preview and the variant-picker preview tiles so the two never drift (soft
 * uses a fixed neutral fill, mirroring the renderer).
 */
export const buttonVariantStyle = (
  variant: "solid" | "soft" | "outline",
  accent: string,
): { backgroundColor?: string; color: string; border?: string } =>
  variant === "outline"
    ? { color: accent, border: `1px solid ${accent}` }
    : variant === "soft"
      ? { backgroundColor: "#eff1f6", color: accent }
      : { backgroundColor: accent, color: "#fff" };
