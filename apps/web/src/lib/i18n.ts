/**
 * apps/web locale adapter. Translations live in `@runsheet/i18n2` (Paraglide); this
 * file holds NO translation strings — only route-locale resolution and locale metadata.
 *
 * Message functions resolve their locale ambiently (URL on the client, AsyncLocalStorage
 * on the server — see `src/server.ts`), so components call `m.x()` without a locale arg.
 * `getLocale()` is re-exported for the few spots that need the locale *value* (form
 * payload, etc.).
 */

import type { Locale } from "@runsheet/i18n2/runtime";
import { baseLocale, getLocale, locales } from "@runsheet/i18n2/runtime";

export type { Locale };
export { baseLocale, getLocale, locales };
export const defaultLocale: Locale = baseLocale;

/** Root-relative path for a locale's home (`en` -> `/`, `nl` -> `/nl`). */
export function localeHref(locale: Locale): string {
  return locale === baseLocale ? "/" : `/${locale}`;
}

/** Active locale for a pathname — `/nl` or `/nl/...` is Dutch, everything else English. */
export function localeFromPathname(pathname: string): Locale {
  return pathname === "/nl" || pathname.startsWith("/nl/") ? "nl" : "en";
}

/** Open Graph locale codes (locale metadata, not translated content). */
export const ogLocale: Record<Locale, string> = {
  en: "en_US",
  nl: "nl_NL",
};
