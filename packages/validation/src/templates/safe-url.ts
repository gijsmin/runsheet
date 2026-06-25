const SAFE_SCHEMES = new Set(["http", "https", "mailto", "tel"]);

/**
 * Whether a hyperlink target is safe to persist and (later) render. Allows
 * `http(s)`, `mailto:`, `tel:`, and relative app links (`/…`, `#…`); rejects
 * `javascript:`, `data:`, `vbscript:`, and any other scheme. This is the
 * canonical gate for every href stored in a `TemplateDocument` — the persisted
 * schema enforces it (`document.ts`) and the dashboard editor imports it for
 * input gating, so client and server share one allowlist (no client-only
 * enforcement of a safety constraint).
 *
 * The scheme is parsed with a regex (RFC 3986 `scheme = ALPHA *( ALPHA / DIGIT /
 * "+" / "-" / "." )`) rather than the `URL` global so this stays usable in any
 * lib/runtime (the shared package targets neither DOM nor Node types).
 */
export const isSafeHref = (raw: string): boolean => {
  const value = raw.trim();
  if (!value) return false;
  if (value.startsWith("/") || value.startsWith("#")) return true;
  const scheme = value.match(/^([a-zA-Z][a-zA-Z0-9+.-]*):/)?.[1];
  return scheme !== undefined && SAFE_SCHEMES.has(scheme.toLowerCase());
};
