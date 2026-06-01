// Pure helpers for deriving per-worker test database URLs. Kept dependency-free
// so the Vitest setup file can import it without pulling in the ORM.

/** Returns `databaseUrl` with the database name suffixed by the worker id. */
export const workerDatabaseUrl = (
  databaseUrl: string,
  workerId: string | number,
): string => {
  const url = new URL(databaseUrl);
  url.pathname = `${url.pathname.replace(/\/+$/, "")}_${workerId}`;
  return url.toString();
};

/** Returns the database name (path segment) of a connection URL. */
export const databaseName = (databaseUrl: string): string =>
  new URL(databaseUrl).pathname.replace(/^\//, "");

/** Returns `databaseUrl` pointed at the `postgres` maintenance database, used to
 * CREATE/DROP the per-worker databases (you cannot drop a DB you're connected to). */
export const maintenanceDatabaseUrl = (databaseUrl: string): string => {
  const url = new URL(databaseUrl);
  url.pathname = "/postgres";
  return url.toString();
};
