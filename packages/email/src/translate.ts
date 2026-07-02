import { type Locale, translate } from "@runsheet/i18n";

type TranslateKey = Parameters<typeof translate>[0];
type TranslateValues = Parameters<typeof translate>[1];

export const createTranslator =
  (locale: Locale) =>
  (key: TranslateKey, values?: TranslateValues): string =>
    translate(key, values, locale);
