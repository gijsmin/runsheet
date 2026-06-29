/**
 * A human label for a variable key, used by the section editor's pill + static
 * preview. Splits camelCase / dotted keys to sentence case (e.g. `firstName` →
 * "First name"). Catalog-resolved labels are a later refinement.
 */
export const humanizeVariableKey = (key: string): string =>
  key
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[._]/g, " ")
    .trim()
    .toLowerCase()
    .replace(/^\w/, (char) => char.toUpperCase());
