/**
 * The exact "Powered by Runsheet" wordmark, shared by every external surface.
 * Text-only on purpose: each caller owns the wrapping element and its
 * color/spacing — the template renderer themes it via `--tpl-muted` and clamps it
 * to the content width; the external state pages render it muted on the page
 * background. Centralizing the string keeps it exactly "Powered by Runsheet".
 */
export const PoweredByRunsheet = () => <span>Powered by Runsheet</span>;
