import type { EnDictionary } from "./locales/en";

type Join<K extends string, P extends string> = `${K}.${P}`;

export type Paths<T> =
  T extends Record<string, unknown>
    ? {
        [K in keyof T & string]: T[K] extends string
          ? K
          : T[K] extends Record<string, unknown>
            ? Join<K, Paths<T[K]>>
            : never;
      }[keyof T & string]
    : never;

export type TranslationKey = Paths<EnDictionary>;

export type InterpolationValues = Record<string, string | number>;

/**
 * Supported locales. English is the only fully-translated locale today.
 * New locales register here and add a matching dictionary under `locales/`.
 */
export const locales = ["en"] as const;
export type Locale = (typeof locales)[number];

export const DEFAULT_LOCALE: Locale = "en";

/**
 * Checks whether a runtime value is one of the registered locale codes.
 * @param value Runtime locale candidate from routing, storage, or user input.
 */
export function isLocale(value: unknown): value is Locale {
  return (
    typeof value === "string" && (locales as readonly string[]).includes(value)
  );
}
