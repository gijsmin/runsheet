/** Raised when a database operation runs before a `DATABASE_URL` is configured. */
export class DatabaseNotConfiguredError extends Error {
  constructor() {
    super("Database not configured");
    this.name = "DatabaseNotConfiguredError";
  }
}

/**
 * Throws for impossible repository write results.
 * @param repository Repository name used in the error prefix.
 * @param method Repository method that observed the invariant failure.
 * @param detail Short invariant detail.
 */
export const throwRepoInvariant = (
  repository: string,
  method: string,
  detail: string,
): never => {
  throw new Error(`${repository}.${method}: ${detail}`);
};
