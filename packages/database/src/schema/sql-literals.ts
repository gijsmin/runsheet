/**
 * Formats string enum values for raw SQL check constraints.
 *
 * Drizzle parameter placeholders cannot be used inside `sql.raw(...)` check
 * definitions, so callers must pass trusted compile-time enum arrays and this
 * helper handles SQL string-literal escaping in one place.
 */
export const sqlStringList = (values: readonly string[]): string =>
  values.map((value) => `'${value.replaceAll("'", "''")}'`).join(", ");
