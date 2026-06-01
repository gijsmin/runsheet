import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { afterAll, beforeAll, beforeEach, describe } from "vitest";
import { createRepositories, type Repositories } from "../../repositories";
import * as schema from "../../schema";
import type { Db } from "../../types";
import { getTestDatabaseUrl, runTestMigrations, truncateAll } from "./db";
import { seedMinimalSystemRoles } from "./system-roles";

export type RepositoryTestContext = { db: Db; repos: Repositories };

const SKIP = !getTestDatabaseUrl();

const buildDescribe =
  (seedSystem: boolean) =>
  (name: string, fn: (ctx: RepositoryTestContext) => void): void => {
    const ctx: RepositoryTestContext = {
      db: undefined as unknown as Db,
      repos: undefined as unknown as Repositories,
    };

    describe.skipIf(SKIP)(name, () => {
      let pg: ReturnType<typeof postgres>;

      beforeAll(async () => {
        const url = getTestDatabaseUrl();
        if (!url) return;
        await runTestMigrations(url);
        pg = postgres(url, { max: 1 });
        ctx.db = drizzle(pg, { schema });
        ctx.repos = createRepositories(ctx.db);
      });

      afterAll(async () => {
        if (pg) await pg.end({ timeout: 5 });
      });

      beforeEach(async () => {
        await truncateAll(ctx.db);
        if (seedSystem) await seedMinimalSystemRoles(ctx.db);
      });

      fn(ctx);
    });
  };

export const describeRepository = buildDescribe(false);
export const describeSeededRepository = buildDescribe(true);
