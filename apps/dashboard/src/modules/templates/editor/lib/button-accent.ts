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
