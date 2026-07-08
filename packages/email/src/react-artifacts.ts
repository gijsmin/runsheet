/**
 * React's streaming server renderer (used by `@react-email/render` ≥2) leaves
 * hydration artifacts in the HTML: `<!-- -->` separators between adjacent text
 * nodes, `<!--$-->`/`<!--/$-->` Suspense boundary markers, and
 * `<!--html-->`/`<!--head-->`/`<!--body-->` singleton placeholders. Emails are
 * never hydrated, so they are dead weight — and the text separators break the
 * visible copy apart in the markup ("Hello <!-- -->Ada"). Strips exactly those
 * artifacts; MSO conditional comments (`<!--[if mso]>…`) are untouched.
 */
export const stripReactRenderArtifacts = (html: string): string =>
  html.replace(/<!--(?: |\$|\/\$|html|head|body)-->/g, "");
