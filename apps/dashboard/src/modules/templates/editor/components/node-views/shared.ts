/**
 * Coerce an unknown ProseMirror node attribute to a string (empty when absent or
 * non-string). Shared by the template node-views, which read loosely-typed attrs.
 *
 * These node views consume the `--tpl-*` CSS variables published by the editor
 * canvas root (see `getTemplateStyleVars`), so they reflect the live template
 * style configuration. The variables always cascade from the canvas; no brand
 * hex is hardcoded. Copy arrives through the editor context.
 */
export const str = (value: unknown): string =>
  typeof value === "string" ? value : "";
