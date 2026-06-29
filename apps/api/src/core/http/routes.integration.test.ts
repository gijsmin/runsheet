import { createDbProvider } from "@runsheet/database";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createAppContext } from "@/app/app-context";
import { buildApp } from "@/app/build-app";

describe("HTTP routes", () => {
  let app: Awaited<ReturnType<typeof buildApp>>;
  let closeDb: () => Promise<void>;

  beforeAll(async () => {
    // The shared test setup mirrors TEST_DATABASE_URL → DATABASE_URL so the
    // env-derived config reports a configured DB. The readiness assertion below
    // specifically exercises the "no DB" branch, so inject an unconfigured
    // provider for this suite rather than mutating env (config is parsed once
    // at module load and would not observe an env change here).
    const appContext = createAppContext({ db: createDbProvider(undefined) });
    closeDb = appContext.db.closeDb;
    app = await buildApp(appContext);
  });

  afterAll(async () => {
    await app.close();
    await closeDb();
  });

  it("GET / returns 200 with public API info", async () => {
    const res = await app.inject({ method: "GET", url: "/" });
    expect(res.statusCode).toBe(200);
    // `environment` is the parsed config's NODE_ENV (the test setup sets "test").
    // APP_VERSION is unset in tests, so `version` is omitted from the response.
    expect(res.json()).toEqual({
      name: "Runsheet API",
      status: "ok",
      environment: "test",
      health: "/health",
    });
  });

  it("GET /health returns 200", async () => {
    const res = await app.inject({ method: "GET", url: "/health" });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ status: "ok" });
  });

  it("GET /readiness returns 200 with db skipped", async () => {
    const res = await app.inject({ method: "GET", url: "/readiness" });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({
      status: "ok",
      checks: { db: "skipped" },
    });
  });

  it("GET /unknown returns 404", async () => {
    const res = await app.inject({ method: "GET", url: "/unknown" });
    expect(res.statusCode).toBe(404);
  });
});
