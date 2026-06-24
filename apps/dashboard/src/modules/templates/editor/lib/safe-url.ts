import { isSafeHref } from "@runsheet/validation";

/**
 * Normalizes a typed link target: returns it as-is when already safe, upgrades a
 * bare domain (`example.com`, `www.foo.com/x`) to `https://`, otherwise `null`.
 * Safety is the canonical `isSafeHref` check from `@runsheet/validation` (the
 * same gate the persisted document schema enforces); this only adds the
 * editor-input convenience of upgrading a bare domain.
 */
export const normalizeLinkHref = (raw: string): string | null => {
  const value = raw.trim();
  if (!value) return null;
  if (isSafeHref(value)) return value;
  if (/^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(value)) {
    const candidate = `https://${value}`;
    if (isSafeHref(candidate)) return candidate;
  }
  return null;
};
