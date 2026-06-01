/**
 * Locale runtime helpers, re-exported from the generated Paraglide runtime. apps/web
 * passes an explicit `{ locale }` to every message call (SSR-safe under concurrent
 * prerender), so the ambient `getLocale`/`setLocale` are exposed for completeness but
 * are not required for rendering.
 */
export type { Locale } from "./paraglide/runtime.js";
export {
  assertIsLocale,
  baseLocale,
  getLocale,
  isLocale,
  locales,
  setLocale,
} from "./paraglide/runtime.js";
