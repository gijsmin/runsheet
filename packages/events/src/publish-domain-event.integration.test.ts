import { existsSync } from "node:fs";
import path from "node:path";
import * as schema from "@runsheet/database";
import { createDbProvider, domainEvents, workspaces } from "@runsheet/database";
import { eq, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { DomainEventKind } from "./constants";
import { publishDomainEvent } from "./publish-domain-event";

const getTestDatabaseUrl = (): string | null =>
  process.env.TEST_DATABASE_URL || null;

const MIGRATIONS_FOLDER = path.resolve(__dirname, "../../database/migrations");

let migrationsApplied = false;

const runTestMigrations = async (url: string): Promise<void> => {
  if (migrationsApplied) return;
  if (!existsSync(path.join(MIGRATIONS_FOLDER, "meta", "_journal.json"))) {
    migrationsApplied = true;
    return;
  }
  const client = postgres(url, { max: 1 });
  try {
    const db = drizzle(client, { schema });
    await migrate(db, { migrationsFolder: MIGRATIONS_FOLDER });
    migrationsApplied = true;
  } finally {
    await client.end({ timeout: 5 });
  }
};

const url = getTestDatabaseUrl();
const SKIP = !url;

describe.skipIf(SKIP)("publishDomainEvent integration", () => {
  const provider = createDbProvider(url ?? undefined);

  beforeAll(async () => {
    if (!url) return;
    await runTestMigrations(url);
  });

  afterAll(async () => {
    await provider.closeDb();
  });

  beforeEach(async () => {
    await provider.getDb().execute(sql`TRUNCATE TABLE
      domain_events,
      workspaces
    RESTART IDENTITY CASCADE`);
  });

  it("persists the event when the transaction commits", async () => {
    const workspace = await provider
      .getDb()
      .insert(workspaces)
      .values({ name: "Events", slug: "events" })
      .returning()
      .then(([row]) => row);
    if (!workspace) throw new Error("workspace insert returned no rows");

    const id = await provider.transaction(({ db }) =>
      publishDomainEvent(db, {
        workspaceId: workspace.id,
        kind: DomainEventKind.SystemTest,
        payload: { message: "committed" },
      }),
    );

    const [row] = await provider
      .getDb()
      .select()
      .from(domainEvents)
      .where(eq(domainEvents.id, id));

    expect(row).toMatchObject({
      id,
      workspaceId: workspace.id,
      kind: DomainEventKind.SystemTest,
      payload: { message: "committed" },
      attempts: 0,
      lastError: null,
    });
  });

  it("does not persist the event when the transaction rolls back", async () => {
    const workspace = await provider
      .getDb()
      .insert(workspaces)
      .values({ name: "Events", slug: "events" })
      .returning()
      .then(([row]) => row);
    if (!workspace) throw new Error("workspace insert returned no rows");

    await expect(
      provider.transaction(async ({ db }) => {
        await publishDomainEvent(db, {
          workspaceId: workspace.id,
          kind: DomainEventKind.SystemTest,
          payload: { message: "rolled back" },
        });
        throw new Error("rollback");
      }),
    ).rejects.toThrow("rollback");

    const rows = await provider.getDb().select().from(domainEvents);
    expect(rows).toHaveLength(0);
  });
});
