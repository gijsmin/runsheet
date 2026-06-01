import type { SQL } from "drizzle-orm";
import { PgDialect } from "drizzle-orm/pg-core";
import { describe, expect, it } from "vitest";
import type { DbClient } from "../types";
import { createEventsRepository } from "./events.repo";

describe("createEventsRepository", () => {
  it("does not reference the DATE sort alias inside the window order clause", async () => {
    const dialect = new PgDialect();
    let capturedSql = "";
    const db = {
      execute: (query: SQL) => {
        capturedSql = dialect.sqlToQuery(query).sql;
        return Promise.resolve([
          { id: null, sortValue: null, totalCount: 0, hasNextPage: false },
        ]);
      },
    } as unknown as DbClient;

    await createEventsRepository(db).listConnectionForWorkspace({
      workspaceId: "workspace-id",
      viewerId: "viewer-id",
      filter: {},
      sort: { field: "DATE", direction: "DESC" },
      first: 25,
      after: null,
      now: new Date("2026-06-01T00:00:00.000Z"),
    });

    expect(capturedSql).toContain("ROW_NUMBER() OVER");
    expect(capturedSql).not.toContain(
      "ROW_NUMBER() OVER (ORDER BY (min_starts_at IS NULL) ASC, sort_value",
    );
  });
});
