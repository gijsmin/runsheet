import { translate } from "./translate";

/** Returns the package translator for component code. */
export function useTranslation(): typeof translate {
  return translate;
}
