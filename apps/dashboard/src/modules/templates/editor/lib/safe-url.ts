const SAFE_SCHEMES = new Set(["http:", "https:", "mailto:", "tel:"]);

/**
 * Whether a hyperlink target is safe to set or open from the editor. Allows
 * `http(s)`, `mailto:`, `tel:`, and relative app links (`/…`, `#…`); rejects
 * `javascript:`, `data:`, `vbscript:`, and anything else. The persisted schema
 * stays permissive for backward compatibility — this gates editor *input*.
 */
export const isSafeUrl = (raw: string): boolean => {
  const value = raw.trim();
  if (!value) return false;
  if (value.startsWith("/") || value.startsWith("#")) return true;
  try {
    return SAFE_SCHEMES.has(new URL(value).protocol);
  } catch {
    return false;
  }
};

/**
 * Normalizes a typed link target: returns it as-is when already safe, upgrades a
 * bare domain (`example.com`, `www.foo.com/x`) to `https://`, otherwise `null`.
 */
export const normalizeLinkHref = (raw: string): string | null => {
  const value = raw.trim();
  if (!value) return null;
  if (isSafeUrl(value)) return value;
  if (/^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(value)) {
    const candidate = `https://${value}`;
    if (isSafeUrl(candidate)) return candidate;
  }
  return null;
};
