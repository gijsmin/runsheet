export class DatabaseNotConfiguredError extends Error {
  constructor() {
    super("Database not configured");
    this.name = "DatabaseNotConfiguredError";
  }
}

/** Throws for impossible repository write results. */
export const throwRepoInvariant = (
  repository: string,
  method: string,
  detail: string,
): never => {
  throw new Error(`${repository}.${method}: ${detail}`);
};
