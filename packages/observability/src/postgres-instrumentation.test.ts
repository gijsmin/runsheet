import { SpanKind, SpanStatusCode, trace } from "@opentelemetry/api";
import {
  BasicTracerProvider,
  InMemorySpanExporter,
  SimpleSpanProcessor,
} from "@opentelemetry/sdk-trace-base";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import {
  describeStatement,
  instrumentPostgresClient,
} from "./postgres-instrumentation";

const exporter = new InMemorySpanExporter();
const provider = new BasicTracerProvider({
  spanProcessors: [new SimpleSpanProcessor(exporter)],
});
trace.setGlobalTracerProvider(provider);

/** Stand-in for a postgres.js query: a `Promise` subclass that keeps `.values()`. */
class FakeQuery extends Promise<unknown> {
  values(): this {
    return this;
  }
}

/** A callable view of a postgres.js client, mirroring the methods we instrument. */
type TestClient = {
  unsafe: (statement: string, params?: unknown[]) => FakeQuery;
  begin: (fn: (scoped: TestClient) => unknown) => unknown;
  savepoint: (fn: (scoped: TestClient) => unknown) => unknown;
};

const rows = [{ n: 1 }];

const createFakeClient = (
  onExecute?: (statement: string) => void,
): TestClient => ({
  unsafe: (statement) => {
    onExecute?.(statement);
    return new FakeQuery((resolve) => {
      resolve(rows);
    });
  },
  begin: (fn) => fn(createFakeClient(onExecute)),
  savepoint: (fn) => fn(createFakeClient(onExecute)),
});

// Drain microtasks so the span-ending `.then` callback and the synchronous
// SimpleSpanProcessor export have run.
const flush = (): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, 0);
  });

describe("instrumentPostgresClient", () => {
  beforeEach(() => {
    exporter.reset();
  });

  afterAll(async () => {
    await provider.shutdown();
  });

  it("emits a db.query CLIENT span and preserves the query interface", async () => {
    const client = createFakeClient();
    instrumentPostgresClient(client);

    const query = client.unsafe("select 1 from users");
    // The wrapper must return the same Query object, not a plain Promise.
    expect(typeof query.values).toBe("function");

    const result = await query.values();
    expect(result).toEqual(rows);

    await flush();
    const span = exporter
      .getFinishedSpans()
      .find((candidate) => candidate.name.startsWith("db.query"));
    expect(span).toBeDefined();
    expect(span?.name).toBe("db.query users");
    expect(span?.kind).toBe(SpanKind.CLIENT);
    expect(span?.attributes["db.system"]).toBe("postgresql");
    expect(span?.attributes["db.operation"]).toBe("SELECT");
    expect(span?.attributes["db.collection.name"]).toBe("users");
    expect(span?.attributes["db.statement"]).toBe("select 1 from users");
    expect(span?.status.code).not.toBe(SpanStatusCode.ERROR);
  });

  it("never records bound parameters on the span", async () => {
    const client = createFakeClient();
    instrumentPostgresClient(client);

    // Drizzle passes params as a separate argument; they must never reach the span.
    client.unsafe("select * from users where email = $1", [
      "secret@example.com",
    ]);

    await flush();
    const span = exporter
      .getFinishedSpans()
      .find((candidate) => candidate.name.startsWith("db.query"));
    expect(JSON.stringify(span?.attributes)).not.toContain(
      "secret@example.com",
    );
  });

  it("marks the span errored when the query rejects", async () => {
    const client: { unsafe: (statement: string) => FakeQuery } = {
      unsafe: () =>
        new FakeQuery((_resolve, reject) => {
          reject(new Error("boom"));
        }),
    };
    instrumentPostgresClient(client);

    await expect(client.unsafe("select bad")).rejects.toThrow("boom");

    await flush();
    const span = exporter
      .getFinishedSpans()
      .find((candidate) => candidate.name.startsWith("db.query"));
    expect(span?.status.code).toBe(SpanStatusCode.ERROR);
    expect(span?.status.message).toBe("boom");
  });

  it("instruments queries inside transactions and savepoints", async () => {
    const client = createFakeClient();
    instrumentPostgresClient(client);

    await client.begin(async (tx) => {
      await tx.unsafe("select 2").values();
      await tx.savepoint(async (sp) => {
        await sp.unsafe("select 3").values();
      });
    });

    await flush();
    const statements = exporter
      .getFinishedSpans()
      .filter((candidate) => candidate.name.startsWith("db.query"))
      .map((candidate) => candidate.attributes["db.statement"]);
    expect(statements).toContain("select 2");
    expect(statements).toContain("select 3");
  });
});

describe("describeStatement", () => {
  it("extracts operation + table for each verb", () => {
    expect(describeStatement("select id from attendee where id = $1")).toEqual({
      operation: "SELECT",
      table: "attendee",
    });
    expect(
      describeStatement('insert into "billing_action_outbox" (a) values ($1)'),
    ).toEqual({ operation: "INSERT", table: "billing_action_outbox" });
    expect(
      describeStatement("update users set name = $1 where id = $2"),
    ).toEqual({ operation: "UPDATE", table: "users" });
    expect(describeStatement("delete from sessions where id = $1")).toEqual({
      operation: "DELETE",
      table: "sessions",
    });
  });

  it("strips schema prefix and quotes from the table", () => {
    expect(describeStatement('select 1 from "public"."attendee"')).toEqual({
      operation: "SELECT",
      table: "attendee",
    });
  });

  it("returns operation only when no table is found", () => {
    expect(describeStatement("select 1")).toEqual({ operation: "SELECT" });
  });

  it("returns empty for unrecognized statements", () => {
    expect(describeStatement("BEGIN")).toEqual({});
  });
});
