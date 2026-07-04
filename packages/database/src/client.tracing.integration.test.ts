import { SpanKind, trace } from "@opentelemetry/api";
import {
  BasicTracerProvider,
  InMemorySpanExporter,
  SimpleSpanProcessor,
} from "@opentelemetry/sdk-trace-base";
import { sql } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createDbProvider, type DbProvider } from "./client";
import { getTestDatabaseUrl } from "./test/helpers/db";

const url = getTestDatabaseUrl();
const SKIP = !url;

// Let the span-ending `.then` callback and the synchronous exporter flush run.
const flush = (): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, 0);
  });

const dbQuerySpans = (exporter: InMemorySpanExporter) =>
  exporter.getFinishedSpans().filter((span) => span.name === "db.query");

describe.skipIf(SKIP)("createDbProvider tracing", () => {
  const exporter = new InMemorySpanExporter();
  let provider: DbProvider;

  beforeAll(() => {
    // The wrapper resolves the tracer from the global provider at query time.
    trace.setGlobalTracerProvider(
      new BasicTracerProvider({
        spanProcessors: [new SimpleSpanProcessor(exporter)],
      }),
    );
    provider = createDbProvider(url ?? undefined, {}, { tracing: true });
  });

  beforeEach(() => {
    exporter.reset();
  });

  afterAll(async () => {
    if (provider) await provider.closeDb();
  });

  it("returns rows and emits a db.query CLIENT span for a root query", async () => {
    const rows = await provider.getDb().execute(sql`select 1 as value`);
    expect(rows[0]).toMatchObject({ value: 1 });

    await flush();
    const spans = dbQuerySpans(exporter);
    expect(spans.length).toBeGreaterThan(0);
    const [span] = spans;
    expect(span?.kind).toBe(SpanKind.CLIENT);
    expect(span?.attributes["db.system"]).toBe("postgresql");
    expect(String(span?.attributes["db.statement"]).toLowerCase()).toContain(
      "select",
    );
  });

  it("emits a span for a query executed inside a transaction", async () => {
    await provider.transaction(async ({ db }) => {
      const rows = await db.execute(sql`select 42 as answer`);
      expect(rows[0]).toMatchObject({ answer: 42 });
    });

    await flush();
    // Proves the begin-scoped client is re-instrumented (drizzle runs tx queries
    // on the scoped client, not the root one).
    const traced = dbQuerySpans(exporter).some((span) =>
      String(span.attributes["db.statement"])
        .toLowerCase()
        .includes("select 42 as answer"),
    );
    expect(traced).toBe(true);
  });
});
