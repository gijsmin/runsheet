import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createAppContext } from "@/app/app-context";
import { buildApp } from "@/app/build-app";

describe("GraphQL transport", () => {
  let app: Awaited<ReturnType<typeof buildApp>>;
  let closeDb: () => Promise<void>;

  beforeAll(async () => {
    const appContext = createAppContext();
    closeDb = appContext.db.closeDb;
    app = await buildApp(appContext);
  });

  afterAll(async () => {
    await app.close();
    await closeDb();
  });

  it("me query throws UNAUTHENTICATED when anonymous", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/graphql",
      headers: { "content-type": "application/json" },
      payload: JSON.stringify({ query: "{ me { id } }" }),
    });
    expect(res.statusCode).toBe(200);
    const body = res.json() as {
      data?: { me: unknown } | null;
      errors?: Array<{ extensions?: { code?: string } }>;
    };
    expect(body.errors?.[0]?.extensions?.code).toBe("UNAUTHENTICATED");
    expect(res.headers["cache-control"]).toBe("no-store, private");
    expect(res.headers.vary).toBe("Cookie, Origin");
  });

  it("does not allow GraphQL queries over GET", async () => {
    const res = await app.inject({
      method: "GET",
      url: "/graphql?query={__typename}",
    });

    expect(res.statusCode).toBe(404);
  });
});
