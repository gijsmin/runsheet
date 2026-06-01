import { eq } from "drizzle-orm";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { createDbProvider, type DbProvider } from "./client";
import { users } from "./schema";
import {
  getTestDatabaseUrl,
  runTestMigrations,
  truncateAll,
} from "./test/helpers/db";

const url = getTestDatabaseUrl();
const SKIP = !url;

describe.skipIf(SKIP)("DbProvider.transaction scoping", () => {
  let provider: DbProvider;

  beforeEach(async () => {
    if (!url) return;
    await runTestMigrations(url);
    provider = createDbProvider(url);
    await truncateAll(provider.getDb());
  });

  afterAll(async () => {
    if (provider) await provider.closeDb();
  });

  it("rolls back writes when the transaction callback throws", async () => {
    await expect(
      provider.transaction(async ({ repos }) => {
        await repos.users.create({
          email: "tx-rollback@dev.runsheet.events",
          firstName: "Tx",
          lastName: "Rollback",
        });
        throw new Error("rollback");
      }),
    ).rejects.toThrow("rollback");

    const rows = await provider
      .getDb()
      .select()
      .from(users)
      .where(eq(users.email, "tx-rollback@dev.runsheet.events"));
    expect(rows).toHaveLength(0);
  });

  it("commits writes from transaction-scoped repos on success", async () => {
    await provider.transaction(async ({ repos }) => {
      await repos.users.create({
        email: "tx-commit@dev.runsheet.events",
        firstName: "Tx",
        lastName: "Commit",
      });
    });

    const rows = await provider
      .getDb()
      .select()
      .from(users)
      .where(eq(users.email, "tx-commit@dev.runsheet.events"));
    expect(rows).toHaveLength(1);
  });
});
