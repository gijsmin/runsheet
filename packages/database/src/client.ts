import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { DatabaseNotConfiguredError } from "./errors";
import { createRepositories, type Repositories } from "./repositories";
import * as schema from "./schema";
import type { Db, DbClient, Tx } from "./types";

/** Connection-pool tuning passed in by each process's config entrypoint. */
export type DbPoolOptions = {
  max?: number | undefined;
  idleTimeoutSeconds?: number | undefined;
  connectTimeoutSeconds?: number | undefined;
  statementTimeoutMs?: number | undefined;
};

/**
 * Inputs passed to a `DbProvider.transaction(...)` callback.
 *
 * `repos` is the transaction-scoped repository bundle; always prefer it over
 * `db`. `db` is the raw transaction client kept as an escape hatch for
 * one-off SQL that no repository method covers — if you reach for it
 * frequently, add a repository method instead.
 */
export type TransactionContext = {
  repos: Repositories;
  db: Tx;
};

export interface DbProvider {
  /** Lazily-opened root Drizzle client. Reserved for migrations, health/readiness probes, seed scripts, and test harnesses. Application/resolver code should not call this. */
  getDb: () => Db;
  /** Lazily-built, memoized root-scoped repositories. Reserved for `AppContext` construction and tests. Application/resolver code should use `ctx.repos`. */
  getRepos: () => Repositories;
  /** Runs `fn` inside a Drizzle transaction; the callback receives transaction-scoped `repos`. */
  transaction: <T>(fn: (ctx: TransactionContext) => Promise<T>) => Promise<T>;
  /** Runs `SELECT 1` to confirm the pool can reach Postgres (readiness probes). */
  ping: () => Promise<void>;
  /** Closes the underlying pool. Called once at shutdown. */
  closeDb: () => Promise<void>;
  /** True when `DATABASE_URL` was provided at boot. */
  isConfigured: boolean;
}

/** Narrow view of `DbProvider` for code paths that only need transactional scoping (e.g. GraphQL resolvers). */
export type TransactionRunner = Pick<DbProvider, "transaction">;

/**
 * Creates a lazily-opened database provider for one process.
 * @param databaseUrl Postgres connection string; absent keeps the provider unconfigured.
 * @param poolOptions Optional postgres.js pool and timeout settings.
 */
export const createDbProvider = (
  databaseUrl: string | undefined,
  poolOptions: DbPoolOptions = {},
): DbProvider => {
  let pg: ReturnType<typeof postgres> | null = null;
  let db: Db | null = null;
  let repos: Repositories | null = null;

  const getDb = (): Db => {
    if (!databaseUrl) {
      throw new DatabaseNotConfiguredError();
    }
    if (!db) {
      pg = postgres(databaseUrl, {
        ...(poolOptions.max !== undefined ? { max: poolOptions.max } : {}),
        ...(poolOptions.idleTimeoutSeconds !== undefined
          ? { idle_timeout: poolOptions.idleTimeoutSeconds }
          : {}),
        ...(poolOptions.connectTimeoutSeconds !== undefined
          ? { connect_timeout: poolOptions.connectTimeoutSeconds }
          : {}),
        ...(poolOptions.statementTimeoutMs !== undefined
          ? {
              connection: { statement_timeout: poolOptions.statementTimeoutMs },
            }
          : {}),
      });
      db = drizzle(pg, { schema });
    }
    return db;
  };

  const ping = async (): Promise<void> => {
    await getDb().execute(sql`select 1`);
  };

  const lazyDb = createLazyDbClient(getDb);

  const getRepos = (): Repositories => {
    if (!repos) repos = createRepositories(lazyDb);
    return repos;
  };

  const transaction = <T>(
    fn: (ctx: TransactionContext) => Promise<T>,
  ): Promise<T> =>
    getDb().transaction(async (tx) =>
      fn({ repos: createRepositories(tx), db: tx }),
    );

  const closeDb = async (): Promise<void> => {
    if (pg) {
      // postgres.end({ timeout }) is in seconds, not milliseconds.
      await pg.end({ timeout: 5 });
      pg = null;
      db = null;
      repos = null;
    }
  };

  return {
    getDb,
    getRepos,
    transaction,
    ping,
    closeDb,
    isConfigured: !!databaseUrl,
  };
};

/**
 * Defers opening the Postgres pool until a repository method touches the client.
 * @param getDb Lazily initializes and returns the live Drizzle root client.
 */
function createLazyDbClient(getDb: () => Db): DbClient {
  return new Proxy({} as DbClient, {
    get(_target, prop) {
      const live = getDb() as unknown as Record<PropertyKey, unknown>;
      const value = live[prop];
      return typeof value === "function" ? value.bind(live) : value;
    },
  });
}
