import { type Span, SpanKind, SpanStatusCode, trace } from "@opentelemetry/api";

const TRACER_NAME = "@runsheet/observability/postgres";

// Cap db.statement so a pathologically large generated statement can't bloat the
// span. Drizzle emits placeholders ($1, $2, …), never inlined values, so real
// statements are bounded — this only guards the outliers.
const MAX_STATEMENT_LENGTH = 4096;

/** A postgres.js query — a `Promise` subclass, so `.then`/awaiting still work. */
type PendingQuery = PromiseLike<unknown>;

// `(...args: never[]) => T` is the universal function supertype, so postgres.js's
// precisely-typed `unsafe` slots in and its bound params/options flow through
// untouched (we deliberately never read them onto the span).
type UnsafeMethod = (...args: never[]) => PendingQuery;

/** Opens a (nested) transaction, handing its callback a fresh scoped client. */
type ScopeMethod = (
  callback: (scoped: InstrumentablePgClient) => unknown,
) => unknown;

/**
 * Minimal structural view of a postgres.js client. `unsafe` runs a query and
 * returns a `Query` (a `Promise` subclass with `.values()`/`.execute()` — never a
 * plain Promise); `begin`/`savepoint` open (nested) transactions and hand their
 * callback a fresh scoped client that must be re-instrumented.
 */
export interface InstrumentablePgClient {
  unsafe: UnsafeMethod;
  begin?: ScopeMethod | undefined;
  savepoint?: ScopeMethod | undefined;
}

/**
 * Wraps a postgres.js client in place so every executed query emits a `db.query`
 * CLIENT span (db.system=postgresql, sanitized db.statement with no bound params),
 * parented under the active resolver/request span. Recurses through
 * `begin`/`savepoint` so transaction-scoped queries are covered too.
 *
 * Only call this when telemetry is enabled — it is a no-op otherwise because the
 * wrapping is simply never installed (see `createDbProvider`).
 */
export const instrumentPostgresClient = (
  client: InstrumentablePgClient,
): void => {
  client.unsafe = wrapUnsafe(client.unsafe);
  if (typeof client.begin === "function") {
    client.begin = wrapScope(client.begin);
  }
  if (typeof client.savepoint === "function") {
    client.savepoint = wrapScope(client.savepoint);
  }
};

const wrapUnsafe =
  (original: UnsafeMethod): UnsafeMethod =>
  (...args) => {
    const query = original(...args);
    const span = trace.getTracer(TRACER_NAME).startSpan("db.query", {
      kind: SpanKind.CLIENT,
      attributes: {
        "db.system": "postgresql",
        // First arg is the SQL text ($1/$2 placeholders); params ride in later
        // args and are intentionally left off the span.
        "db.statement": sanitizeStatement(args[0]),
      },
    });
    // postgres.js defers the actual send by a microtask (`Query.handle` awaits
    // before calling its handler), so subscribing here does NOT trigger the query
    // before drizzle's synchronous `.values()` sets the row mode. We return the
    // SAME Query object — never a wrapped Promise — so `.values()`/`.execute()`
    // still work. The error branch records but does not rethrow, so it never
    // creates an unhandled rejection or swallows drizzle's own awaited rejection.
    query.then(
      () => span.end(),
      (error: unknown) => {
        recordError(span, error);
        span.end();
      },
    );
    return query;
  };

const wrapScope =
  (original: ScopeMethod): ScopeMethod =>
  (callback) =>
    original((scoped) => {
      // Re-instrument the fresh scoped client so tx/savepoint queries get spans.
      instrumentPostgresClient(scoped);
      return callback(scoped);
    });

const sanitizeStatement = (statement: unknown): string => {
  const text = typeof statement === "string" ? statement : String(statement);
  return text.length > MAX_STATEMENT_LENGTH
    ? `${text.slice(0, MAX_STATEMENT_LENGTH)}…`
    : text;
};

const recordError = (span: Span, error: unknown): void => {
  span.recordException(error instanceof Error ? error : String(error));
  span.setStatus({
    code: SpanStatusCode.ERROR,
    message: error instanceof Error ? error.message : String(error),
  });
};
