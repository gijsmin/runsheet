import { en } from "./locales/en";
import type { InterpolationValues, Locale, TranslationKey } from "./types";
import { DEFAULT_LOCALE } from "./types";

const PLACEHOLDER = /\{(\w+)\}/g;

/** Locale dictionaries. Only `en` is populated today; the type forces parity once more locales are added. */
const dictionaries: Record<Locale, typeof en> = {
  en,
};

/**
 * Translate a key path against the dictionary for `locale`. Falls back to
 * `DEFAULT_LOCALE` ("en") when the key is missing in the target locale, and
 * to the literal key when the fallback is also missing.
 * @param key Dot-delimited translation key from the English dictionary.
 * @param values Placeholder values used to interpolate `{name}` tokens.
 * @param locale Preferred locale for lookup before falling back to English.
 * @returns The resolved and interpolated message, or the key when missing.
 */
export function translate(
  key: TranslationKey,
  values?: InterpolationValues,
  locale: Locale = DEFAULT_LOCALE,
): string {
  const dict = dictionaries[locale] ?? dictionaries[DEFAULT_LOCALE];
  const template = resolveFrom(dict, key);
  if (template !== undefined) return interpolate(template, values);
  if (locale !== DEFAULT_LOCALE) {
    const fallback = resolveFrom(dictionaries[DEFAULT_LOCALE], key);
    if (fallback !== undefined) return interpolate(fallback, values);
  }
  return key;
}

function resolveFrom(
  source: Record<string, unknown>,
  key: string,
): string | undefined {
  let current: unknown = source;
  for (const part of key.split(".")) {
    if (
      current !== null &&
      typeof current === "object" &&
      part in (current as Record<string, unknown>)
    ) {
      current = (current as Record<string, unknown>)[part];
    } else {
      return undefined;
    }
  }
  return typeof current === "string" ? current : undefined;
}

function interpolate(template: string, values?: InterpolationValues): string {
  if (!values) return template;
  return template.replace(PLACEHOLDER, (match, name: string) => {
    const value = values[name];
    return value === undefined ? match : String(value);
  });
}
